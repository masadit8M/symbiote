-- Enhance profiles table with additional payment and revenue fields
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS total_earnings INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_sessions_completed INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS average_session_earning INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS monthly_earnings INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_account_type TEXT,
ADD COLUMN IF NOT EXISTS payment_account_number TEXT,
ADD COLUMN IF NOT EXISTS payment_account_name TEXT,
ADD COLUMN IF NOT EXISTS auto_accept_payments BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS require_verification BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS dynamic_pricing BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS min_amount INTEGER DEFAULT 10000,
ADD COLUMN IF NOT EXISTS max_amount INTEGER DEFAULT 1000000,
ADD COLUMN IF NOT EXISTS user_tier TEXT DEFAULT 'standard' CHECK (user_tier IN ('standard', 'high-volume', 'premium')),
ADD COLUMN IF NOT EXISTS tier_qualification_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS revenue_goal INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS preferred_payment_methods TEXT[] DEFAULT ARRAY['bank_transfer', 'gopay', 'ovo', 'dana']::TEXT[];

-- Add comments for new columns
COMMENT ON COLUMN public.profiles.total_earnings IS 'Total earnings after platform fees';
COMMENT ON COLUMN public.profiles.total_sessions_completed IS 'Total number of completed sessions';
COMMENT ON COLUMN public.profiles.average_session_earning IS 'Average earnings per session';
COMMENT ON COLUMN public.profiles.monthly_earnings IS 'Current month earnings';
COMMENT ON COLUMN public.profiles.payment_account_type IS 'Type of payment account (bank_transfer, gopay, ovo, dana, shopeepay)';
COMMENT ON COLUMN public.profiles.payment_account_number IS 'Payment account number or phone number';
COMMENT ON COLUMN public.profiles.payment_account_name IS 'Name on payment account';
COMMENT ON COLUMN public.profiles.auto_accept_payments IS 'Automatically accept payments without manual confirmation';
COMMENT ON COLUMN public.profiles.require_verification IS 'Require payment verification before releasing escrow';
COMMENT ON COLUMN public.profiles.dynamic_pricing IS 'Enable dynamic pricing based on demand';
COMMENT ON COLUMN public.profiles.min_amount IS 'Minimum acceptable payment amount';
COMMENT ON COLUMN public.profiles.max_amount IS 'Maximum acceptable payment amount';
COMMENT ON COLUMN public.profiles.user_tier IS 'User tier for platform fee calculation';
COMMENT ON COLUMN public.profiles.tier_qualification_date IS 'Date when user qualified for current tier';
COMMENT ON COLUMN public.profiles.revenue_goal IS 'Monthly revenue goal set by user';
COMMENT ON COLUMN public.profiles.preferred_payment_methods IS 'Array of preferred payment methods';

-- Enhance payment_transactions table with additional fields
ALTER TABLE public.payment_transactions 
ADD COLUMN IF NOT EXISTS service_type TEXT CHECK (service_type IN ('tutoring', 'assignment', 'group_activity', 'consultation', 'premium')),
ADD COLUMN IF NOT EXISTS session_duration INTEGER, -- in minutes
ADD COLUMN IF NOT EXISTS user_tier_at_time TEXT,
ADD COLUMN IF NOT EXISTS actual_platform_fee INTEGER,
ADD COLUMN IF NOT EXISTS user_rating INTEGER CHECK (user_rating >= 1 AND user_rating <= 5),
ADD COLUMN IF NOT EXISTS user_feedback TEXT,
ADD COLUMN IF NOT EXISTS payment_method_used TEXT,
ADD COLUMN IF NOT EXISTS transaction_category TEXT DEFAULT 'education',
ADD COLUMN IF NOT EXISTS is_bulk_discount BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS discount_percentage INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS original_amount INTEGER,
ADD COLUMN IF NOT EXISTS refund_reason TEXT,
ADD COLUMN IF NOT EXISTS processed_by TEXT;

-- Add comments for new payment_transactions columns
COMMENT ON COLUMN public.payment_transactions.service_type IS 'Type of service provided';
COMMENT ON COLUMN public.payment_transactions.session_duration IS 'Duration of session in minutes';
COMMENT ON COLUMN public.payment_transactions.user_tier_at_time IS 'User tier when transaction was made';
COMMENT ON COLUMN public.payment_transactions.actual_platform_fee IS 'Actual platform fee charged';
COMMENT ON COLUMN public.payment_transactions.user_rating IS 'User rating for the service (1-5)';
COMMENT ON COLUMN public.payment_transactions.user_feedback IS 'User feedback text';
COMMENT ON COLUMN public.payment_transactions.payment_method_used IS 'Payment method used for transaction';
COMMENT ON COLUMN public.payment_transactions.transaction_category IS 'Category of transaction';
COMMENT ON COLUMN public.payment_transactions.is_bulk_discount IS 'Whether bulk discount was applied';
COMMENT ON COLUMN public.payment_transactions.discount_percentage IS 'Discount percentage applied';
COMMENT ON COLUMN public.payment_transactions.original_amount IS 'Original amount before discount';
COMMENT ON COLUMN public.payment_transactions.refund_reason IS 'Reason for refund if applicable';
COMMENT ON COLUMN public.payment_transactions.processed_by IS 'User or system that processed the transaction';

-- Create platform revenue tracking table
CREATE TABLE IF NOT EXISTS public.platform_revenue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  total_revenue INTEGER NOT NULL DEFAULT 0,
  total_transactions INTEGER NOT NULL DEFAULT 0,
  average_transaction INTEGER NOT NULL DEFAULT 0,
  revenue_by_category JSONB DEFAULT '{}',
  revenue_by_tier JSONB DEFAULT '{}',
  platform_fees_collected INTEGER NOT NULL DEFAULT 0,
  refunds_processed INTEGER NOT NULL DEFAULT 0,
  net_revenue INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(date)
);

-- Enable RLS on platform_revenue
ALTER TABLE public.platform_revenue ENABLE ROW LEVEL SECURITY;

-- RLS policies for platform_revenue (admin only)
CREATE POLICY "Admin can view platform revenue" 
ON public.platform_revenue 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Create user earnings history table
CREATE TABLE IF NOT EXISTS public.user_earnings_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_earnings INTEGER NOT NULL DEFAULT 0,
  sessions_completed INTEGER NOT NULL DEFAULT 0,
  average_earning INTEGER NOT NULL DEFAULT 0,
  platform_fees_paid INTEGER NOT NULL DEFAULT 0,
  net_earnings INTEGER NOT NULL DEFAULT 0,
  tier_at_time TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable RLS on user_earnings_history
ALTER TABLE public.user_earnings_history ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_earnings_history
CREATE POLICY "Users can view their own earnings history" 
ON public.user_earnings_history 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Edge functions can manage earnings history" 
ON public.user_earnings_history 
FOR ALL 
USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_tier ON public.profiles(user_tier);
CREATE INDEX IF NOT EXISTS idx_profiles_total_earnings ON public.profiles(total_earnings);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_service_type ON public.payment_transactions(service_type);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_tier_at_time ON public.payment_transactions(user_tier_at_time);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_date ON public.payment_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_platform_revenue_date ON public.platform_revenue(date);
CREATE INDEX IF NOT EXISTS idx_user_earnings_history_user_date ON public.user_earnings_history(user_id, date);

-- Add triggers for updated_at timestamps
CREATE TRIGGER update_platform_revenue_updated_at
BEFORE UPDATE ON public.platform_revenue
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_earnings_history_updated_at
BEFORE UPDATE ON public.user_earnings_history
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update user tier based on transaction count
CREATE OR REPLACE FUNCTION update_user_tier()
RETURNS TRIGGER AS $$
BEGIN
  -- Update user tier based on total transactions
  UPDATE profiles 
  SET 
    user_tier = CASE 
      WHEN total_transactions >= 50 THEN 'high-volume'
      ELSE 'standard'
    END,
    tier_qualification_date = CASE 
      WHEN total_transactions >= 50 AND user_tier != 'high-volume' THEN NOW()
      ELSE tier_qualification_date
    END
  WHERE user_id = NEW.payee_id 
    AND payment_status = 'paid'
    AND NEW.payment_status = 'paid';
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update user tier
CREATE TRIGGER trigger_update_user_tier
AFTER UPDATE ON payment_transactions
FOR EACH ROW
WHEN (OLD.payment_status != 'paid' AND NEW.payment_status = 'paid')
EXECUTE FUNCTION update_user_tier();

-- Function to calculate and update platform fees
CREATE OR REPLACE FUNCTION calculate_platform_fee()
RETURNS TRIGGER AS $$
DECLARE
  user_tier_fee INTEGER;
BEGIN
  -- Get user tier and corresponding fee
  SELECT 
    CASE 
      WHEN p.user_tier = 'premium' THEN 3
      WHEN p.user_tier = 'high-volume' THEN 2
      ELSE 5
    END
  INTO user_tier_fee
  FROM profiles p 
  WHERE p.user_id = NEW.payee_id;
  
  -- Set platform fee and user tier at time of transaction
  NEW.platform_fee := (NEW.amount * user_tier_fee) / 100;
  NEW.user_tier_at_time := (
    SELECT user_tier FROM profiles WHERE user_id = NEW.payee_id
  );
  NEW.total_amount := NEW.amount + NEW.platform_fee;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically calculate platform fees
CREATE TRIGGER trigger_calculate_platform_fee
BEFORE INSERT ON payment_transactions
FOR EACH ROW
EXECUTE FUNCTION calculate_platform_fee(); 