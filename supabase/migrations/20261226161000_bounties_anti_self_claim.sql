-- Migration: Phase 05 - Prevent bounty creator self-claim and self-dethrone; normalize notification hrefs

CREATE OR REPLACE FUNCTION public.settle_matching_bounties(
  p_game_id uuid,
  p_winner_id uuid,
  p_score bigint
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prev_other_top_score bigint;
  v_has_other_players boolean := false;
  v_bounty record;
  v_contrib record;
  v_winner_ap bigint;
  v_burn_ap bigint;
  v_tx_group uuid;
  v_winner_bal public.user_point_balances;
  v_new_winner_bal bigint;
  v_settled_count integer := 0;
  v_game_title text;
  v_winner_name text;
BEGIN
  SELECT MAX(score), COUNT(*) > 0
  INTO v_prev_other_top_score, v_has_other_players
  FROM public.high_scores
  WHERE game_id = p_game_id AND user_id <> p_winner_id;

  SELECT title INTO v_game_title FROM public.games WHERE id = p_game_id;
  SELECT username INTO v_winner_name FROM public.profiles WHERE id = p_winner_id;

  FOR v_bounty IN
    SELECT *
    FROM public.bounties
    WHERE game_id = p_game_id
      AND status = 'active'
      AND expires_at > now()
      AND creator_id <> p_winner_id
      AND (
        (bounty_type = 'target_score' AND p_score >= COALESCE(target_score, 0))
        OR (
          bounty_type = 'dethrone_rank1'
          AND v_has_other_players
          AND p_score > COALESCE(v_prev_other_top_score, 0)
        )
      )
    FOR UPDATE
  LOOP
    v_winner_ap := floor(v_bounty.total_pot * 0.95)::bigint;
    v_burn_ap := v_bounty.total_pot - v_winner_ap;
    v_tx_group := gen_random_uuid();

    v_winner_bal := public._ensure_user_point_balance(p_winner_id);
    v_new_winner_bal := v_winner_bal.available_balance + v_winner_ap;

    INSERT INTO public.points_ledger (
      tx_group_id, account_type, account_id, entry_type, delta, balance_after, source_type, source_id, idempotency_key, metadata
    ) VALUES
      (v_tx_group, 'escrow_bounty', v_bounty.id, 'bounty_payout', -v_bounty.total_pot, NULL, 'bounty', v_bounty.id::text, 'bounty_settle:' || v_bounty.id::text || ':escrow', jsonb_build_object('winner_id', p_winner_id, 'score', p_score)),
      (v_tx_group, 'user', p_winner_id, 'bounty_payout', v_winner_ap, v_new_winner_bal, 'bounty', v_bounty.id::text, 'bounty_settle:' || v_bounty.id::text || ':winner', jsonb_build_object('burn_fee', v_burn_ap, 'score', p_score)),
      (v_tx_group, 'burn_bounty_fee', NULL, 'bounty_payout', v_burn_ap, NULL, 'bounty', v_bounty.id::text, 'bounty_settle:' || v_bounty.id::text || ':burn', jsonb_build_object('rate', 0.05));

    UPDATE public.user_point_balances
    SET available_balance = v_new_winner_bal,
        lifetime_earned = lifetime_earned + v_winner_ap,
        updated_at = now()
    WHERE user_id = p_winner_id;

    FOR v_contrib IN
      SELECT user_id, SUM(amount_ap)::bigint AS total_amt
      FROM public.bounty_contributions
      WHERE bounty_id = v_bounty.id
      GROUP BY user_id
    LOOP
      UPDATE public.user_point_balances
      SET escrow_locked = GREATEST(0, escrow_locked - v_contrib.total_amt),
          updated_at = now()
      WHERE user_id = v_contrib.user_id;
    END LOOP;

    UPDATE public.bounties
    SET status = 'settled', winner_id = p_winner_id, settled_at = now()
    WHERE id = v_bounty.id;

    INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
    VALUES (
      p_winner_id,
      'bounty_won',
      '¡Bounty cobrado en ' || COALESCE(v_game_title, 'Arcade') || '!',
      'Ganaste +' || v_winner_ap::text || ' AP (95% del pozo; 5% quemado).',
      '/profile?tab=points',
      v_winner_name,
      jsonb_build_object('bounty_id', v_bounty.id, 'winner_ap', v_winner_ap)
    );

    INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
    VALUES (
      v_bounty.creator_id,
      'bounty_settled',
      'Tu bounty en ' || COALESCE(v_game_title, 'Arcade') || ' fue cobrado',
      '@' || COALESCE(v_winner_name, 'player') || ' completó el objetivo.',
      '/bounties/',
      v_winner_name,
      jsonb_build_object('bounty_id', v_bounty.id)
    );

    v_settled_count := v_settled_count + 1;
  END LOOP;

  RETURN v_settled_count;
END;
$$;

REVOKE ALL ON FUNCTION public.settle_matching_bounties(uuid, uuid, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_matching_bounties(uuid, uuid, bigint) TO service_role;

NOTIFY pgrst, 'reload schema';
