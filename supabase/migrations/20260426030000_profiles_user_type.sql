-- Phase 4: Profiles — user_type & location
-- File: supabase/migrations/20260426030000_profiles_user_type.sql

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS user_type TEXT NOT NULL DEFAULT 'student'
    CHECK (user_type IN ('student', 'general')),
  ADD COLUMN IF NOT EXISTS location TEXT;

COMMENT ON COLUMN public.profiles.user_type IS
  'student = mahasiswa/pelajar, general = profesional/umum';
COMMENT ON COLUMN public.profiles.location IS
  'Kota/area user — berlaku untuk semua user_type';
COMMENT ON COLUMN public.profiles.university IS
  'Diisi jika user_type = student, NULL jika general';
