-- Phase 01: Revoke PUBLIC and anon EXECUTE on 8 legacy pre-expansion RPCs
-- (remove_follower + 7 netplay/room RPCs). They already enforce auth.uid() internally.
DO $$
DECLARE
  v_legacy_targets text[] := ARRAY[
    'remove_follower',
    'ban_room_player',
    'create_web_room',
    'join_room_by_code',
    'post_room_message',
    'touch_room_heartbeat',
    'update_room_netplay_settings',
    'update_room_slot'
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
      AND p.proname = ANY(v_legacy_targets)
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
