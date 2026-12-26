-- Phase 17: Schedule native pg_cron automation inside Supabase bd-android
-- Idempotent: unschedules prior jobs with the same name before re-scheduling.

DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid)
    FROM cron.job
    WHERE jobname IN (
      'balddog-gotw-rollover',
      'balddog-bounties-expiry',
      'balddog-clan-succession',
      'balddog-ledger-audit'
    );

    PERFORM cron.schedule('balddog-gotw-rollover', '1 0 * * 1', 'SELECT public.rollover_gotw_week();');
    PERFORM cron.schedule('balddog-bounties-expiry', '15 * * * *', 'SELECT public.expire_overdue_bounties();');
    PERFORM cron.schedule('balddog-clan-succession', '30 3 * * *', 'SELECT public.auto_succeed_inactive_leaders();');
    PERFORM cron.schedule('balddog-ledger-audit', '45 3 * * *', 'SELECT public.verify_ledger_invariants();');
  END IF;
END;
$do$;
