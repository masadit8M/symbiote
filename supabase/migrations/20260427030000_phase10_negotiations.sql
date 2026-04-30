-- Phase 10: Migrasi useMultiBidderNegotiation dari localStorage ke Supabase
-- File: supabase/migrations/20260427030000_phase10_negotiations.sql
--
-- Membuat 2 tabel baru:
--   negotiations  → menyimpan konteks negosiasi per postingan (PostNegotiation)
--   bid_offers    → menyimpan setiap bid dari bidder (MultiBidderBid)

-- ─── negotiations ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.negotiations (
  id                  UUID          DEFAULT gen_random_uuid() PRIMARY KEY,
  post_unique_code    TEXT          NOT NULL UNIQUE,
  subject             TEXT          NOT NULL DEFAULT '',
  description         TEXT          DEFAULT '',
  location            TEXT          DEFAULT '',
  original_price      NUMERIC       NOT NULL DEFAULT 0,
  original_price_type TEXT          NOT NULL DEFAULT 'hour',
  owner_id            UUID          NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status              TEXT          NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'negotiating', 'deal_made', 'completed')),
  selected_bidder_id  UUID          REFERENCES public.profiles(user_id),
  deal_amount         NUMERIC,
  deal_price_type     TEXT,
  source              TEXT          DEFAULT 'helper_requester',
  created_at          TIMESTAMPTZ   DEFAULT now(),
  updated_at          TIMESTAMPTZ   DEFAULT now()
);

-- ─── bid_offers ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bid_offers (
  id                  UUID          DEFAULT gen_random_uuid() PRIMARY KEY,
  negotiation_id      UUID          NOT NULL REFERENCES public.negotiations(id) ON DELETE CASCADE,
  post_unique_code    TEXT          NOT NULL,           -- denormalized untuk lookup cepat
  bidder_id           UUID          NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  bidder_name         TEXT          NOT NULL DEFAULT '',
  bidder_avatar_url   TEXT,
  amount              NUMERIC       NOT NULL,
  price_type          TEXT          NOT NULL,
  unique_code         TEXT,                             -- kode unik bid (untuk navigasi)
  status              TEXT          NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'countered')),
  message             TEXT,
  counter_amount      NUMERIC,
  counter_price_type  TEXT,
  counter_message     TEXT,
  created_at          TIMESTAMPTZ   DEFAULT now(),
  updated_at          TIMESTAMPTZ   DEFAULT now()
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_negotiations_owner    ON public.negotiations(owner_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_code     ON public.negotiations(post_unique_code);
CREATE INDEX IF NOT EXISTS idx_bid_offers_neg_id     ON public.bid_offers(negotiation_id);
CREATE INDEX IF NOT EXISTS idx_bid_offers_code       ON public.bid_offers(post_unique_code);
CREATE INDEX IF NOT EXISTS idx_bid_offers_bidder     ON public.bid_offers(bidder_id);

-- ─── updated_at trigger ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS negotiations_updated_at ON public.negotiations;
CREATE TRIGGER negotiations_updated_at
  BEFORE UPDATE ON public.negotiations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS bid_offers_updated_at ON public.bid_offers;
CREATE TRIGGER bid_offers_updated_at
  BEFORE UPDATE ON public.bid_offers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE public.negotiations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bid_offers   ENABLE ROW LEVEL SECURITY;

-- negotiations: owner bisa semua aksi; authenticated lain bisa SELECT
DROP POLICY IF EXISTS "negotiations_owner_all"         ON public.negotiations;
DROP POLICY IF EXISTS "negotiations_authenticated_read" ON public.negotiations;

CREATE POLICY "negotiations_owner_all" ON public.negotiations
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "negotiations_authenticated_read" ON public.negotiations
  FOR SELECT USING (auth.role() = 'authenticated');

-- bid_offers: bidder bisa INSERT & SELECT milik sendiri;
--             owner bisa SELECT & UPDATE semua bid di negosiasi miliknya
DROP POLICY IF EXISTS "bid_offers_bidder_insert"    ON public.bid_offers;
DROP POLICY IF EXISTS "bid_offers_bidder_read_own"  ON public.bid_offers;
DROP POLICY IF EXISTS "bid_offers_owner_read_all"   ON public.bid_offers;
DROP POLICY IF EXISTS "bid_offers_owner_update"     ON public.bid_offers;

CREATE POLICY "bid_offers_bidder_insert" ON public.bid_offers
  FOR INSERT WITH CHECK (auth.uid() = bidder_id);

CREATE POLICY "bid_offers_bidder_read_own" ON public.bid_offers
  FOR SELECT USING (auth.uid() = bidder_id);

CREATE POLICY "bid_offers_owner_read_all" ON public.bid_offers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.negotiations n
      WHERE n.id = negotiation_id AND n.owner_id = auth.uid()
    )
  );

CREATE POLICY "bid_offers_owner_update" ON public.bid_offers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.negotiations n
      WHERE n.id = negotiation_id AND n.owner_id = auth.uid()
    )
  );

-- ─── Realtime ─────────────────────────────────────────────────────────────────
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.negotiations;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bid_offers;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END;
$$;
