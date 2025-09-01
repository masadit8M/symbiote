-- Add indexes for price negotiation (columns already added in previous migration)
CREATE INDEX idx_study_sessions_price_type ON public.study_sessions(price_type);
CREATE INDEX idx_study_sessions_status ON public.study_sessions(status); 