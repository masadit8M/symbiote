-- Add pricing columns to study_sessions table
ALTER TABLE public.study_sessions 
ADD COLUMN price_type TEXT DEFAULT 'free' CHECK (price_type IN ('free', 'fixed', 'custom')),
ADD COLUMN price_amount INTEGER DEFAULT 0,
ADD COLUMN proposed_by UUID,
ADD COLUMN negotiation_log JSONB DEFAULT '[]'::jsonb;