-- Add pricing and negotiation fields to study_sessions
ALTER TABLE public.study_sessions
  ADD COLUMN price_type TEXT CHECK (price_type IN ('free', 'fixed', 'custom')) DEFAULT 'free',
  ADD COLUMN price_amount INTEGER,
  ADD COLUMN proposed_by UUID,
  ADD COLUMN status session_status DEFAULT 'pending',
  ADD COLUMN negotiation_log JSONB DEFAULT '[]';

-- Add index for price negotiation
CREATE INDEX idx_study_sessions_price_type ON public.study_sessions(price_type);
CREATE INDEX idx_study_sessions_status ON public.study_sessions(status); 