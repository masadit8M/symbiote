-- Add platform fee and revenue tracking fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN platform_fee_percentage INTEGER DEFAULT 5,
ADD COLUMN enable_dynamic_pricing BOOLEAN DEFAULT false,
ADD COLUMN premium_features BOOLEAN DEFAULT false,
ADD COLUMN total_earnings INTEGER DEFAULT 0,
ADD COLUMN total_platform_fees INTEGER DEFAULT 0,
ADD COLUMN net_earnings INTEGER DEFAULT 0,
ADD COLUMN total_transactions INTEGER DEFAULT 0,
ADD COLUMN monthly_earnings INTEGER DEFAULT 0,
ADD COLUMN auto_withdraw BOOLEAN DEFAULT false,
ADD COLUMN withdraw_threshold INTEGER DEFAULT 100000,
ADD COLUMN tax_deduction BOOLEAN DEFAULT true,
ADD COLUMN invoice_generation BOOLEAN DEFAULT false;

-- Add comments for documentation
COMMENT ON COLUMN public.profiles.platform_fee_percentage IS 'Platform fee percentage (default 5%)';
COMMENT ON COLUMN public.profiles.enable_dynamic_pricing IS 'Enable dynamic pricing based on demand';
COMMENT ON COLUMN public.profiles.premium_features IS 'Enable premium features for reduced fees';
COMMENT ON COLUMN public.profiles.total_earnings IS 'Total earnings from all transactions';
COMMENT ON COLUMN public.profiles.total_platform_fees IS 'Total platform fees paid';
COMMENT ON COLUMN public.profiles.net_earnings IS 'Net earnings after platform fees';
COMMENT ON COLUMN public.profiles.total_transactions IS 'Total number of transactions';
COMMENT ON COLUMN public.profiles.monthly_earnings IS 'Earnings for current month';
COMMENT ON COLUMN public.profiles.auto_withdraw IS 'Auto-withdraw when threshold is reached';
COMMENT ON COLUMN public.profiles.withdraw_threshold IS 'Minimum amount for auto-withdrawal';
COMMENT ON COLUMN public.profiles.tax_deduction IS 'Enable automatic tax deduction';
COMMENT ON COLUMN public.profiles.invoice_generation IS 'Generate invoices automatically';

-- Create index for better performance on revenue queries
CREATE INDEX idx_profiles_earnings ON public.profiles(total_earnings DESC);
CREATE INDEX idx_profiles_monthly_earnings ON public.profiles(monthly_earnings DESC); 