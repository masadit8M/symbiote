-- Phase 3: Payment Sessions & Group Activities
-- File: supabase/migrations/20260426020000_phase3_payment_sessions.sql

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Tabel payment_sessions (menggantikan localStorage paymentSessions)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.payment_sessions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unique_code         TEXT NOT NULL,
  owner_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_name          TEXT NOT NULL,
  bidder_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bidder_name         TEXT NOT NULL,
  subject             TEXT NOT NULL,
  description         TEXT,
  amount              NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  platform_fee        NUMERIC(12, 2) NOT NULL DEFAULT 0,
  final_amount        NUMERIC(12, 2),
  transaction_type    TEXT NOT NULL DEFAULT 'helper_requester'
                        CHECK (transaction_type IN ('helper_requester', 'assignment_mentoring', 'group_activity')),
  status              TEXT NOT NULL DEFAULT 'awaiting_payment'
                        CHECK (status IN ('awaiting_payment', 'funded', 'delivered', 'released', 'disputed', 'cancelled')),
  -- Xendit fields
  xendit_invoice_id   TEXT,
  xendit_invoice_url  TEXT,
  -- Legacy Midtrans (untuk backward compat)
  midtrans_order_id   TEXT,
  payment_method      TEXT,
  -- Lifecycle timestamps
  funded_at           TIMESTAMPTZ,
  helper_confirmed_at TIMESTAMPTZ,
  payer_confirmed_at  TIMESTAMPTZ,
  released_at         TIMESTAMPTZ,
  -- Metadata
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_payment_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payment_sessions_updated_at ON public.payment_sessions;
CREATE TRIGGER trg_payment_sessions_updated_at
  BEFORE UPDATE ON public.payment_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_payment_sessions_updated_at();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payment_sessions_owner    ON public.payment_sessions(owner_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_bidder   ON public.payment_sessions(bidder_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_status   ON public.payment_sessions(status);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_code     ON public.payment_sessions(unique_code);

-- RLS
ALTER TABLE public.payment_sessions ENABLE ROW LEVEL SECURITY;

-- User bisa lihat session milik sendiri (sebagai owner ATAU bidder)
DROP POLICY IF EXISTS "payment_sessions_select_own" ON public.payment_sessions;
CREATE POLICY "payment_sessions_select_own" ON public.payment_sessions
  FOR SELECT USING (
    auth.uid() = owner_id OR auth.uid() = bidder_id
  );

-- Hanya bidder yang bisa membuat session
DROP POLICY IF EXISTS "payment_sessions_insert_bidder" ON public.payment_sessions;
CREATE POLICY "payment_sessions_insert_bidder" ON public.payment_sessions
  FOR INSERT WITH CHECK (auth.uid() = bidder_id);

-- Owner atau bidder bisa update status tertentu
DROP POLICY IF EXISTS "payment_sessions_update_participant" ON public.payment_sessions;
CREATE POLICY "payment_sessions_update_participant" ON public.payment_sessions
  FOR UPDATE USING (
    auth.uid() = owner_id OR auth.uid() = bidder_id
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Tabel transaction_history (menggantikan localStorage transactionHistory)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.transaction_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID REFERENCES public.payment_sessions(id) ON DELETE SET NULL,
  unique_code     TEXT NOT NULL,
  payer_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payer_name      TEXT NOT NULL,
  payee_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payee_name      TEXT NOT NULL,
  subject         TEXT,
  original_amount NUMERIC(12, 2) NOT NULL,
  platform_fee    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  final_amount    NUMERIC(12, 2) NOT NULL,
  status          TEXT NOT NULL DEFAULT 'completed'
                    CHECK (status IN ('completed', 'refunded', 'disputed')),
  type            TEXT NOT NULL DEFAULT 'escrow_release',
  completed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.transaction_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "transaction_history_select_own" ON public.transaction_history;
CREATE POLICY "transaction_history_select_own" ON public.transaction_history
  FOR SELECT USING (
    auth.uid() = payer_id OR auth.uid() = payee_id
  );

DROP POLICY IF EXISTS "transaction_history_insert_system" ON public.transaction_history;
CREATE POLICY "transaction_history_insert_system" ON public.transaction_history
  FOR INSERT WITH CHECK (
    auth.uid() = payer_id OR auth.uid() = payee_id
  );

CREATE INDEX IF NOT EXISTS idx_txn_history_payer  ON public.transaction_history(payer_id);
CREATE INDEX IF NOT EXISTS idx_txn_history_payee  ON public.transaction_history(payee_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Tabel group_activities (dibutuhkan oleh useGroupActivities hook)
--    Dibuat di sini karena Phase 1 belum membuatnya secara eksplisit
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.group_activities (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title                TEXT NOT NULL,
  description          TEXT,
  category             TEXT NOT NULL DEFAULT 'social'
                         CHECK (category IN ('recreation', 'study', 'sports', 'travel', 'social')),
  activity_date        TIMESTAMPTZ NOT NULL,
  join_deadline        TIMESTAMPTZ NOT NULL,
  location             TEXT,
  max_participants     INTEGER NOT NULL DEFAULT 10 CHECK (max_participants >= 2),
  current_participants INTEGER NOT NULL DEFAULT 0 CHECK (current_participants >= 0),
  fee                  NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  is_paid              BOOLEAN NOT NULL DEFAULT FALSE,
  status               TEXT NOT NULL DEFAULT 'open'
                         CHECK (status IN ('open', 'full', 'closed', 'completed')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-increment current_participants via trigger on group_activity_participants
CREATE OR REPLACE FUNCTION public.sync_activity_participant_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'joined' THEN
    UPDATE public.group_activities
    SET current_participants = current_participants + 1,
        status = CASE WHEN current_participants + 1 >= max_participants THEN 'full' ELSE status END
    WHERE id = NEW.activity_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
      UPDATE public.group_activities
      SET current_participants = GREATEST(current_participants - 1, 0),
          status = CASE WHEN status = 'full' THEN 'open' ELSE status END
      WHERE id = NEW.activity_id;
    ELSIF OLD.status = 'cancelled' AND NEW.status = 'joined' THEN
      UPDATE public.group_activities
      SET current_participants = current_participants + 1,
          status = CASE WHEN current_participants + 1 >= max_participants THEN 'full' ELSE status END
      WHERE id = NEW.activity_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_sync_participant_count ON public.group_activity_participants;
CREATE TRIGGER trg_sync_participant_count
  AFTER INSERT OR UPDATE ON public.group_activity_participants
  FOR EACH ROW EXECUTE FUNCTION public.sync_activity_participant_count();

ALTER TABLE public.group_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "group_activities_select_all" ON public.group_activities;
CREATE POLICY "group_activities_select_all" ON public.group_activities
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "group_activities_insert_auth" ON public.group_activities;
CREATE POLICY "group_activities_insert_auth" ON public.group_activities
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "group_activities_update_owner" ON public.group_activities;
CREATE POLICY "group_activities_update_owner" ON public.group_activities
  FOR UPDATE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_group_activities_user   ON public.group_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_group_activities_status ON public.group_activities(status);
CREATE INDEX IF NOT EXISTS idx_group_activities_date   ON public.group_activities(activity_date);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. group_activity_participants (pastikan constraint unique ada)
-- ─────────────────────────────────────────────────────────────────────────────

-- Tambah constraint unique jika belum ada (dibutuhkan oleh upsert di hook)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'group_activity_participants_activity_user_unique'
  ) THEN
    ALTER TABLE public.group_activity_participants
      ADD CONSTRAINT group_activity_participants_activity_user_unique
      UNIQUE (activity_id, user_id);
  END IF;
END $$;
