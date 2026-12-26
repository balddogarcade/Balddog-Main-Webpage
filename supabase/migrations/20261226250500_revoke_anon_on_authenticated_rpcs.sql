-- Phase 02: Defense-in-depth ACL hardening for authenticated-only expansion RPCs.
-- Public read RPCs (get_arcade_pulse, get_gotw_history, get_public_web_profile,
-- get_public_profile_extras, get_game_1cc_difficulty, etc.) are intentionally untouched.
DO $$
DECLARE
  v_targets text[] := ARRAY[
    'create_bounty',
    'fund_bounty',
    'create_clan',
    'join_or_request_clan',
    'leave_clan',
    'review_clan_request',
    'kick_clan_member',
    'set_clan_member_role',
    'transfer_clan_leadership',
    'rename_clan_or_tag',
    'update_clan_settings',
    'update_clan_mecha',
    'get_my_clan_power',
    'claim_mission_reward',
    'record_mission_event',
    'get_my_mission_progress',
    'purchase_streak_freeze',
    'cast_gotw_vote',
    'unlock_cosmetic',
    'equip_cosmetic',
    'unequip_cosmetic',
    'upsert_game_review',
    'delete_my_game_review',
    'toggle_game_review_helpful',
    'report_content',
    'create_extra_collection',
    'update_my_collection',
    'delete_my_collection',
    'ledger_get_my_history',
    'ledger_trace_lifecycle',
    'get_my_global_points',
    'claim_my_referral'
  ];
  v_rec record;
BEGIN
  FOR v_rec IN
    SELECT
      p.oid,
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.proname = ANY(v_targets)
  LOOP
    EXECUTE format(
      'REVOKE ALL ON FUNCTION public.%I(%s) FROM PUBLIC, anon;',
      v_rec.proname,
      v_rec.args
    );
    EXECUTE format(
      'GRANT EXECUTE ON FUNCTION public.%I(%s) TO authenticated, service_role;',
      v_rec.proname,
      v_rec.args
    );
  END LOOP;
END $$;
