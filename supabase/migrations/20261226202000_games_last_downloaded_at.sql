-- Phase 12: Track last_downloaded_at on public.games via trigger on download_count

ALTER TABLE public.games
  ADD COLUMN IF NOT EXISTS last_downloaded_at timestamptz;

UPDATE public.games
SET last_downloaded_at = created_at
WHERE COALESCE(download_count, 0) > 0
  AND last_downloaded_at IS NULL;

CREATE OR REPLACE FUNCTION public.trg_games_set_last_downloaded_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF COALESCE(NEW.download_count, 0) > COALESCE(OLD.download_count, 0) THEN
    NEW.last_downloaded_at := now();
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_games_last_downloaded_at ON public.games;
CREATE TRIGGER trg_games_last_downloaded_at
  BEFORE UPDATE OF download_count ON public.games
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_games_set_last_downloaded_at();
