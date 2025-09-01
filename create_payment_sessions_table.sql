-- Create payment_sessions table with all necessary components
-- Run this script in Supabase SQL Editor

-- Create the payment_sessions table
CREATE TABLE IF NOT EXISTS public.payment_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  helper_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  helper_rate INTEGER NOT NULL,
  requester_rate INTEGER NOT NULL,
  final_amount INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'disputed', 'refunded', 'cancelled')),
  helper_completed BOOLEAN NOT NULL DEFAULT false,
  requester_completed BOOLEAN NOT NULL DEFAULT false,
  helper_completed_at TIMESTAMPTZ,
  requester_completed_at TIMESTAMPTZ,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'released', 'refunded')),
  session_title TEXT NOT NULL,
  session_description TEXT,
  session_date TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  platform_fee INTEGER DEFAULT 0,
  escrow_amount INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Ensure helper and requester are different users
  CONSTRAINT different_users CHECK (helper_id != requester_id),
  -- Ensure rates are positive
  CONSTRAINT positive_rates CHECK (helper_rate > 0 AND requester_rate > 0)
);

-- Enable RLS on payment_sessions
ALTER TABLE public.payment_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies for payment_sessions
CREATE POLICY "Users can view their own sessions" 
ON public.payment_sessions 
FOR SELECT 
USING (auth.uid() = helper_id OR auth.uid() = requester_id);

CREATE POLICY "Users can create sessions" 
ON public.payment_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = helper_id OR auth.uid() = requester_id);

CREATE POLICY "Users can update their own sessions" 
ON public.payment_sessions 
FOR UPDATE 
USING (auth.uid() = helper_id OR auth.uid() = requester_id);

CREATE POLICY "Edge functions can manage sessions" 
ON public.payment_sessions 
FOR ALL 
USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_payment_sessions_helper_id ON public.payment_sessions(helper_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_requester_id ON public.payment_sessions(requester_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_status ON public.payment_sessions(status);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_payment_status ON public.payment_sessions(payment_status);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_created_at ON public.payment_sessions(created_at);

-- Add trigger for updated_at timestamps
CREATE TRIGGER update_payment_sessions_updated_at
BEFORE UPDATE ON public.payment_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE public.payment_sessions IS 'Payment sessions for helper/requester transactions with escrow protection';
COMMENT ON COLUMN public.payment_sessions.helper_rate IS 'Rate set by the helper for their service';
COMMENT ON COLUMN public.payment_sessions.requester_rate IS 'Rate set by the requester for the service';
COMMENT ON COLUMN public.payment_sessions.final_amount IS 'Final agreed amount after both parties complete';
COMMENT ON COLUMN public.payment_sessions.helper_completed IS 'Whether helper has marked session as complete';
COMMENT ON COLUMN public.payment_sessions.requester_completed IS 'Whether requester has confirmed session completion';
COMMENT ON COLUMN public.payment_sessions.payment_status IS 'Status of payment processing';
COMMENT ON COLUMN public.payment_sessions.escrow_amount IS 'Amount held in escrow (final_amount + platform_fee)';

-- Insert a test session (optional - remove this if you don't want test data)
-- INSERT INTO public.payment_sessions (
--   helper_id,
--   requester_id,
--   helper_rate,
--   requester_rate,
--   session_title,
--   session_description,
--   session_date,
--   duration_minutes
-- ) VALUES (
--   (SELECT user_id FROM public.profiles LIMIT 1),
--   (SELECT user_id FROM public.profiles LIMIT 1 OFFSET 1),
--   75000,
--   60000,
--   'Test Math Tutoring Session',
--   'Help with calculus homework',
--   NOW() + INTERVAL '1 day',
--   60
-- );

-- Success message
SELECT 'Payment sessions table created successfully!' as result; 