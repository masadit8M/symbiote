-- Add helper and requester names and unique ID to payment_sessions table
ALTER TABLE public.payment_sessions 
ADD COLUMN IF NOT EXISTS helper_name TEXT,
ADD COLUMN IF NOT EXISTS requester_name TEXT,
ADD COLUMN IF NOT EXISTS timeline_unique_id TEXT;

-- Add comments for clarity
COMMENT ON COLUMN public.payment_sessions.helper_name IS 'Name of the helper from the timeline post';
COMMENT ON COLUMN public.payment_sessions.requester_name IS 'Name of the requester from the timeline post';
COMMENT ON COLUMN public.payment_sessions.timeline_unique_id IS 'Unique ID from the original timeline post'; 