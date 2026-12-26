-- Phase 01: Anti-score-stepping & daily cap for 1CC Arcade Points and Clan Power rewards
-- - At most 1 mint_1cc reward per (user_id, game_id, UTC day)
-- - Global daily cap of 200 AP / UTC day across mint_1cc entries
-- - Clan power only increases when AP was actually minted (not on duplicate/capped runs)
-- - Preserves leader_last_active_at, record_weekly_activity, settle_matching_bounties and rank_overtaken notifications

CREATE OR REPLACE FUNCTION public.handle_high_score_rewards_and_notifications()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rank integer;
  v_ap bigint;
  v_today date := (now() AT TIME ZONE 'UTC')::date;
  v_minted_today bigint := 0;
  v_allowed_ap bigint := 0;
  v_mint_res jsonb;
  v_game_title text;
  v_game_slug text;
  v_actor_name text;
  v_overtaken record;
BEGIN
  -- Keep clan leadership active when the leader records a high score
  UPDATE public.clans
  SET leader_last_active_at = now()
  WHERE leader_id = NEW.user_id;

  SELECT COUNT(*)::integer + 1 INTO v_rank
  FROM public.high_scores
  WHERE game_id = NEW.game_id AND score > NEW.score;

  v_ap := CASE
    WHEN v_rank = 1 THEN 100
    WHEN v_rank BETWEEN 2 AND 3 THEN 65
    WHEN v_rank BETWEEN 4 AND 10 THEN 40
    ELSE 25
  END;

  -- Enforce 200 AP / UTC day global cap on mint_1cc
  SELECT COALESCE(SUM(delta), 0)::bigint INTO v_minted_today
  FROM public.points_ledger
  WHERE account_type = 'user'
    AND account_id = NEW.user_id
    AND entry_type = 'mint_1cc'
    AND delta > 0
    AND (created_at AT TIME ZONE 'UTC')::date = v_today;

  v_allowed_ap := LEAST(v_ap, GREATEST(0, 200 - v_minted_today));

  IF v_allowed_ap > 0 THEN
    BEGIN
      -- Daily per-game idempotency key prevents score-stepping farming
      v_mint_res := public.ledger_mint_points(
        NEW.user_id,
        v_allowed_ap,
        'mint_1cc',
        'high_score',
        NEW.id::text || ':' || v_today::text,
        '1cc:' || NEW.user_id::text || ':' || NEW.game_id::text || ':' || v_today::text,
        jsonb_build_object('game_id', NEW.game_id, 'rank', v_rank, 'score', NEW.score, 'day', v_today)
      );

      IF COALESCE((v_mint_res->>'duplicate')::boolean, false) = false
         AND COALESCE((v_mint_res->>'already_processed')::boolean, false) = false THEN
        UPDATE public.clan_members
        SET contributed_power = contributed_power + v_allowed_ap
        WHERE user_id = NEW.user_id;

        UPDATE public.clans c
        SET accumulated_power = accumulated_power + v_allowed_ap
        FROM public.clan_members m
        WHERE m.clan_id = c.id AND m.user_id = NEW.user_id;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;

  BEGIN
    PERFORM public.record_weekly_activity(NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  -- Auto-settle any eligible active community bounties for this game & score
  BEGIN
    PERFORM public.settle_matching_bounties(NEW.game_id, NEW.user_id, NEW.score);
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  IF v_rank <= 10 THEN
    SELECT title, slug INTO v_game_title, v_game_slug FROM public.games WHERE id = NEW.game_id;
    SELECT username INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

    FOR v_overtaken IN
      SELECT user_id, score
      FROM public.high_scores
      WHERE game_id = NEW.game_id
        AND user_id <> NEW.user_id
        AND score < NEW.score
      ORDER BY score DESC
      LIMIT 3
    LOOP
      INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
      VALUES (
        v_overtaken.user_id,
        'rank_overtaken',
        '¡Te quitaron el puesto en ' || COALESCE(v_game_title, 'Arcade') || '!',
        '@' || COALESCE(v_actor_name, 'rival') || ' acaba de superar tu marca. ¡Recupera tu puesto!',
        '/games/' || COALESCE(v_game_slug, '') || '/',
        v_actor_name,
        jsonb_build_object('game_id', NEW.game_id, 'new_rank', v_rank, 'new_score', NEW.score)
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$function$;
