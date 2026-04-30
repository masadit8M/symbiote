-- Phase 1: Schema v2 — Tabel baru untuk bids, group activity participants,
-- payout accounts, group chats, admin audit log, dan kolom tambahan.
-- File: supabase/migrations/20260426010000_phase1_schema_v2.sql

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Tambah kolom ke profiles
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS active_modes TEXT[] NOT NULL DEFAULT '{requester}',
  ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]';
-- Catatan: kolom 'role' sudah ditambahkan di migration 20260426000000

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Tambah kolom ke payment_sessions (jika tabel ada)
-- ─────────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_sessions' AND table_schema = 'public') THEN
    ALTER TABLE public.payment_sessions
      ADD COLUMN IF NOT EXISTS xendit_invoice_id TEXT,
      ADD COLUMN IF NOT EXISTS xendit_invoice_url TEXT,
      ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'xendit',
      ADD COLUMN IF NOT EXISTS disbursement_id TEXT;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Tabel baru: bids (menggantikan localStorage)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL,
  post_type TEXT NOT NULL CHECK (post_type IN ('assignment', 'timeline')),
  bidder_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  price_type TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bids_post_id_status ON public.bids(post_id, status);
CREATE INDEX IF NOT EXISTS bids_bidder_id ON public.bids(bidder_id);

ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;

-- Bidder bisa lihat bid sendiri; post owner bisa lihat semua bid di post-nya
DROP POLICY IF EXISTS "Bidder can view own bids" ON public.bids;
CREATE POLICY "Bidder can view own bids" ON public.bids
  FOR SELECT USING (auth.uid() = bidder_id);

DROP POLICY IF EXISTS "Post owner can view bids on their post" ON public.bids;
CREATE POLICY "Post owner can view bids on their post" ON public.bids
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.timeline_posts tp
      WHERE tp.id = post_id AND tp.user_id = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM public.assignment_posts ap
      WHERE ap.id = post_id AND ap.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users can create bids" ON public.bids;
CREATE POLICY "Authenticated users can create bids" ON public.bids
  FOR INSERT WITH CHECK (auth.uid() = bidder_id);

DROP POLICY IF EXISTS "Bidder can update own pending bids" ON public.bids;
CREATE POLICY "Bidder can update own pending bids" ON public.bids
  FOR UPDATE USING (auth.uid() = bidder_id AND status = 'pending');

DROP POLICY IF EXISTS "Post owner can update bid status" ON public.bids;
CREATE POLICY "Post owner can update bid status" ON public.bids
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.timeline_posts tp
      WHERE tp.id = post_id AND tp.user_id = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM public.assignment_posts ap
      WHERE ap.id = post_id AND ap.user_id = auth.uid()
    )
  );

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_bids_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS update_bids_updated_at ON public.bids;
CREATE TRIGGER update_bids_updated_at
  BEFORE UPDATE ON public.bids
  FOR EACH ROW EXECUTE FUNCTION public.update_bids_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Tabel baru: group_activity_participants
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.group_activity_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.group_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  payment_session_id UUID,  -- akan di-FK ke payment_sessions setelah konfirmasi skema
  status TEXT NOT NULL DEFAULT 'joined'
    CHECK (status IN ('joined', 'paid', 'cancelled')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(activity_id, user_id)
);

CREATE INDEX IF NOT EXISTS gap_activity_id ON public.group_activity_participants(activity_id);
CREATE INDEX IF NOT EXISTS gap_user_id ON public.group_activity_participants(user_id);

ALTER TABLE public.group_activity_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view participants" ON public.group_activity_participants;
CREATE POLICY "Anyone can view participants" ON public.group_activity_participants
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "User can join activity" ON public.group_activity_participants;
CREATE POLICY "User can join activity" ON public.group_activity_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can update own participation" ON public.group_activity_participants;
CREATE POLICY "User can update own participation" ON public.group_activity_participants
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can leave activity" ON public.group_activity_participants;
CREATE POLICY "User can leave activity" ON public.group_activity_participants
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger: update current_participants otomatis
CREATE OR REPLACE FUNCTION public.sync_activity_participant_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.group_activities
    SET current_participants = (
      SELECT COUNT(*) FROM public.group_activity_participants
      WHERE activity_id = NEW.activity_id AND status != 'cancelled'
    )
    WHERE id = NEW.activity_id;
  ELSIF TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
    UPDATE public.group_activities
    SET current_participants = (
      SELECT COUNT(*) FROM public.group_activity_participants
      WHERE activity_id = COALESCE(NEW.activity_id, OLD.activity_id) AND status != 'cancelled'
    )
    WHERE id = COALESCE(NEW.activity_id, OLD.activity_id);
  END IF;
  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS sync_participant_count ON public.group_activity_participants;
CREATE TRIGGER sync_participant_count
  AFTER INSERT OR UPDATE OR DELETE ON public.group_activity_participants
  FOR EACH ROW EXECUTE FUNCTION public.sync_activity_participant_count();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Tabel baru: payout_accounts
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.payout_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  channel_code TEXT NOT NULL,  -- BCA, MANDIRI, OVO, GOPAY, DANA, dll
  account_number TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, channel_code, account_number)
);

ALTER TABLE public.payout_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "User can view own payout accounts" ON public.payout_accounts;
CREATE POLICY "User can view own payout accounts" ON public.payout_accounts
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can add payout account" ON public.payout_accounts;
CREATE POLICY "User can add payout account" ON public.payout_accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can update own payout account" ON public.payout_accounts;
CREATE POLICY "User can update own payout account" ON public.payout_accounts
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can delete own payout account" ON public.payout_accounts;
CREATE POLICY "User can delete own payout account" ON public.payout_accounts
  FOR DELETE USING (auth.uid() = user_id);

-- Admin bisa baca semua (untuk verifikasi)
DROP POLICY IF EXISTS "Admin can view all payout accounts" ON public.payout_accounts;
CREATE POLICY "Admin can view all payout accounts" ON public.payout_accounts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Tabel baru: group_chats + group_chat_messages
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.group_chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL UNIQUE REFERENCES public.group_activities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view group chat" ON public.group_chats;
CREATE POLICY "Participants can view group chat" ON public.group_chats
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.group_activity_participants gap
      WHERE gap.activity_id = activity_id AND gap.user_id = auth.uid()
    )
  );

CREATE TABLE IF NOT EXISTS public.group_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(user_id),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gcm_chat_id_created ON public.group_chat_messages(chat_id, created_at DESC);

ALTER TABLE public.group_chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view messages" ON public.group_chat_messages;
CREATE POLICY "Participants can view messages" ON public.group_chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.group_chats gc
      JOIN public.group_activity_participants gap ON gap.activity_id = gc.activity_id
      WHERE gc.id = chat_id AND gap.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Participants can send messages" ON public.group_chat_messages;
CREATE POLICY "Participants can send messages" ON public.group_chat_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.group_chats gc
      JOIN public.group_activity_participants gap ON gap.activity_id = gc.activity_id
      WHERE gc.id = chat_id AND gap.user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Tabel baru: admin_audit_log
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(user_id),
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Hanya admin yang bisa lihat audit log
DROP POLICY IF EXISTS "Admin can view audit log" ON public.admin_audit_log;
CREATE POLICY "Admin can view audit log" ON public.admin_audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- Insert hanya via SECURITY DEFINER function (bukan langsung dari client)
DROP POLICY IF EXISTS "No direct insert to audit log" ON public.admin_audit_log;
CREATE POLICY "No direct insert to audit log" ON public.admin_audit_log
  FOR INSERT WITH CHECK (false);

-- Function untuk insert audit log secara aman
CREATE OR REPLACE FUNCTION public.log_admin_action(
  p_action TEXT,
  p_target_type TEXT DEFAULT NULL,
  p_target_id UUID DEFAULT NULL,
  p_payload JSONB DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role FROM profiles WHERE user_id = auth.uid();
  IF v_role NOT IN ('admin', 'moderator') THEN
    RAISE EXCEPTION 'Only admins and moderators can log admin actions';
  END IF;

  INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, payload)
  VALUES (auth.uid(), p_action, p_target_type, p_target_id, p_payload);
END; $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Backfill: set default active_modes untuk user yang sudah ada
-- ─────────────────────────────────────────────────────────────────────────────

UPDATE public.profiles
SET active_modes = '{requester,helper}'
WHERE active_modes = '{requester}' AND array_length(expertise_areas, 1) > 0;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. Tambah type enum baru ke Database types (catatan: update types.ts terpisah)
-- ─────────────────────────────────────────────────────────────────────────────

-- Selesai. Jalankan setup_database.sql terlebih dahulu jika belum ada tabel dasar.
