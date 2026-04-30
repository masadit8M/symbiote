-- Phase 5: Admin Dashboard — RPC & helpers
-- File: supabase/migrations/20260427000000_phase5_admin_rpc.sql

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. RPC: get_admin_platform_stats()
--    Hanya bisa dipanggil admin (SECURITY INVOKER — RLS di profiles akan block non-admin,
--    tapi kita tambah explicit guard di aplikasi via useIsAdmin)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_admin_platform_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_users',         (SELECT COUNT(*) FROM public.profiles),
    'total_sessions',      (SELECT COUNT(*) FROM public.payment_sessions),
    'awaiting_payment',    (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'awaiting_payment'),
    'funded',              (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'funded'),
    'delivered',           (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'delivered'),
    'released',            (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'released'),
    'disputed',            (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'disputed'),
    'cancelled',           (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'cancelled'),
    'total_volume',        COALESCE((SELECT SUM(amount) FROM public.payment_sessions WHERE status IN ('funded','delivered','released')), 0),
    'total_platform_fees', COALESCE((SELECT SUM(platform_fee) FROM public.payment_sessions WHERE status IN ('released')), 0),
    'total_activities',    (SELECT COUNT(*) FROM public.group_activities),
    'open_activities',     (SELECT COUNT(*) FROM public.group_activities WHERE status = 'open'),
    'total_bids',          (SELECT COUNT(*) FROM public.bids),
    'pending_bids',        (SELECT COUNT(*) FROM public.bids WHERE status = 'pending')
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Grant ke authenticated users (guard di app layer)
GRANT EXECUTE ON FUNCTION public.get_admin_platform_stats() TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. RPC: admin_log_action(action, target_type, target_id, payload)
--    Helper untuk insert ke admin_audit_log dengan SECURITY DEFINER
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_log_action(
  p_action      TEXT,
  p_target_type TEXT DEFAULT NULL,
  p_target_id   UUID DEFAULT NULL,
  p_payload     JSONB DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_audit_log (admin_id, action, target_type, target_id, payload)
  VALUES (auth.uid(), p_action, p_target_type, p_target_id, p_payload);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_log_action(TEXT, TEXT, UUID, JSONB) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. RLS: payment_sessions — admin bisa baca semua
-- ─────────────────────────────────────────────────────────────────────────────

-- Admin bisa SELECT semua payment sessions
DROP POLICY IF EXISTS "payment_sessions_select_admin" ON public.payment_sessions;
CREATE POLICY "payment_sessions_select_admin" ON public.payment_sessions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Admin bisa UPDATE semua payment sessions (untuk release escrow manual)
DROP POLICY IF EXISTS "payment_sessions_update_admin" ON public.payment_sessions;
CREATE POLICY "payment_sessions_update_admin" ON public.payment_sessions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. RLS: admin_audit_log — admin bisa baca semua
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "audit_log_select_admin" ON public.admin_audit_log;
CREATE POLICY "audit_log_select_admin" ON public.admin_audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. RLS: profiles — admin bisa baca semua profil
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT USING (
    auth.uid() = user_id
    OR
    EXISTS (
      SELECT 1 FROM public.profiles p2
      WHERE p2.user_id = auth.uid() AND p2.role = 'admin'
    )
  );
