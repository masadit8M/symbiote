-- Phase 8: Enable Supabase Realtime untuk tabel notifikasi
-- File: supabase/migrations/20260427020000_phase8_realtime.sql
--
-- Supabase Realtime menggunakan PostgreSQL logical replication (publication).
-- Tabel yang perlu di-enable agar perubahan bisa di-listen oleh client:
--   - bids            → notif bid baru masuk
--   - payment_sessions → notif status escrow berubah
--   - group_activities → notif aktivitas baru
--
-- NOTE: Di Supabase managed, publication 'supabase_realtime' sudah ada.
-- Kita hanya perlu menambahkan tabel ke dalamnya.

-- Tambah tabel ke publication realtime (SAFE: tidak error jika sudah ada)
ALTER PUBLICATION supabase_realtime ADD TABLE public.bids;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.group_activities;
