-- Phase 6: Public Platform Stats RPC
-- File: supabase/migrations/20260427010000_phase6_public_stats.sql
--
-- RPC ini bisa dipanggil oleh siapa saja (anon) karena halaman Index.tsx
-- adalah landing page publik. Data yang dikembalikan hanya angka agregat,
-- tidak ada PII.

CREATE OR REPLACE FUNCTION public.get_platform_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    -- Jumlah user terdaftar
    'total_users',
    (SELECT COUNT(*) FROM public.profiles),

    -- Jumlah transaksi yang sudah selesai (released)
    'completed_sessions',
    (SELECT COUNT(*) FROM public.payment_sessions WHERE status = 'released'),

    -- Jumlah aktivitas group yang pernah dibuat
    'total_activities',
    (SELECT COUNT(*) FROM public.group_activities),

    -- Volume total (IDR) dari transaksi yang sukses
    'total_volume',
    COALESCE(
      (SELECT SUM(amount) FROM public.payment_sessions WHERE status = 'released'),
      0
    ),

    -- Jumlah bid yang pernah diajukan
    'total_bids',
    (SELECT COUNT(*) FROM public.bids)
  );
END;
$$;

-- Izinkan anon (public) memanggil RPC ini
GRANT EXECUTE ON FUNCTION public.get_platform_stats() TO anon;
GRANT EXECUTE ON FUNCTION public.get_platform_stats() TO authenticated;
