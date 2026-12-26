-- Migration: Phase 02 - Use locale-neutral /profile?tab=points href in expire_overdue_bounties()

CREATE OR REPLACE FUNCTION public.expire_overdue_bounties()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bounty record;
  v_contrib record;
  v_tx_group uuid;
  v_bal public.user_point_balances;
  v_new_bal bigint;
  v_expired_count integer := 0;
BEGIN
  FOR v_bounty IN
    SELECT * FROM public.bounties WHERE status = 'active' AND expires_at <= now() FOR UPDATE
  LOOP
    FOR v_contrib IN
      SELECT user_id, SUM(amount_ap)::bigint AS total_amt
      FROM public.bounty_contributions
      WHERE bounty_id = v_bounty.id
      GROUP BY user_id
    LOOP
      v_tx_group := gen_random_uuid();
      v_bal := public._ensure_user_point_balance(v_contrib.user_id);
      v_new_bal := v_bal.available_balance + v_contrib.total_amt;

      INSERT INTO public.points_ledger (
        tx_group_id, account_type, account_id, entry_type, delta, balance_after, source_type, source_id, idempotency_key, metadata
      ) VALUES
        (v_tx_group, 'escrow_bounty', v_bounty.id, 'bounty_refund', -v_contrib.total_amt, NULL, 'bounty', v_bounty.id::text, 'bounty_refund:' || v_bounty.id::text || ':' || v_contrib.user_id::text || ':e', '{}'::jsonb),
        (v_tx_group, 'user', v_contrib.user_id, 'bounty_refund', v_contrib.total_amt, v_new_bal, 'bounty', v_bounty.id::text, 'bounty_refund:' || v_bounty.id::text || ':' || v_contrib.user_id::text || ':u', '{}'::jsonb);

      UPDATE public.user_point_balances
      SET available_balance = v_new_bal,
          escrow_locked = GREATEST(0, escrow_locked - v_contrib.total_amt),
          updated_at = now()
      WHERE user_id = v_contrib.user_id;

      INSERT INTO public.notifications (user_id, type, title, body, href)
      VALUES (
        v_contrib.user_id,
        'bounty_refund',
        'Bounty expirado — reembolso 100%',
        'Se devolvieron ' || v_contrib.total_amt::text || ' AP a tu saldo disponible.',
        '/profile?tab=points'
      );
    END LOOP;

    UPDATE public.bounties SET status = 'expired' WHERE id = v_bounty.id;
    v_expired_count := v_expired_count + 1;
  END LOOP;

  RETURN v_expired_count;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_overdue_bounties() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_overdue_bounties() TO service_role;

NOTIFY pgrst, 'reload schema';
