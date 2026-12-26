-- Phase 10: Enforce atomic 50-member clan cap via BEFORE INSERT trigger on public.clan_members

CREATE OR REPLACE FUNCTION public.trg_clan_members_enforce_max_50()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer;
BEGIN
  -- Serialize concurrent joins against the parent clan row
  PERFORM 1 FROM public.clans WHERE id = NEW.clan_id FOR UPDATE;

  SELECT COUNT(*)::integer INTO v_count
  FROM public.clan_members
  WHERE clan_id = NEW.clan_id;

  IF v_count >= 50 THEN
    RAISE EXCEPTION 'CLAN_FULL';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_clan_members_max_50 ON public.clan_members;
CREATE TRIGGER trg_clan_members_max_50
  BEFORE INSERT ON public.clan_members
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_clan_members_enforce_max_50();
