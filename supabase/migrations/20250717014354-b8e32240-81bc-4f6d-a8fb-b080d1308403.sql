-- Create payment transactions table for escrow system
CREATE TABLE public.payment_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.study_sessions(id) ON DELETE CASCADE,
  payer_id UUID NOT NULL,
  payee_id UUID NOT NULL,
  amount INTEGER NOT NULL, -- Amount in IDR (Indonesian Rupiah) in smallest unit
  platform_fee INTEGER NOT NULL DEFAULT 0, -- 5% platform fee
  total_amount INTEGER NOT NULL, -- Total amount including platform fee
  midtrans_order_id TEXT UNIQUE NOT NULL,
  midtrans_transaction_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'settlement', 'expired', 'cancelled', 'refunded')),
  payment_method TEXT,
  paid_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create escrow payments table to track money held
CREATE TABLE public.escrow_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id UUID NOT NULL REFERENCES public.payment_transactions(id) ON DELETE CASCADE,
  amount_held INTEGER NOT NULL,
  amount_released INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'holding' CHECK (status IN ('holding', 'released', 'refunded')),
  release_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on payment tables
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escrow_payments ENABLE ROW LEVEL SECURITY;

-- RLS policies for payment_transactions
CREATE POLICY "Users can view their own transactions" 
ON public.payment_transactions 
FOR SELECT 
USING (auth.uid() = payer_id OR auth.uid() = payee_id);

CREATE POLICY "Edge functions can manage transactions" 
ON public.payment_transactions 
FOR ALL 
USING (true);

-- RLS policies for escrow_payments
CREATE POLICY "Users can view their escrow payments" 
ON public.escrow_payments 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM payment_transactions pt 
  WHERE pt.id = escrow_payments.transaction_id 
  AND (pt.payer_id = auth.uid() OR pt.payee_id = auth.uid())
));

CREATE POLICY "Edge functions can manage escrow" 
ON public.escrow_payments 
FOR ALL 
USING (true);

-- Create indexes for better performance
CREATE INDEX idx_payment_transactions_session_id ON public.payment_transactions(session_id);
CREATE INDEX idx_payment_transactions_payer_id ON public.payment_transactions(payer_id);
CREATE INDEX idx_payment_transactions_payee_id ON public.payment_transactions(payee_id);
CREATE INDEX idx_payment_transactions_midtrans_order_id ON public.payment_transactions(midtrans_order_id);
CREATE INDEX idx_payment_transactions_status ON public.payment_transactions(payment_status);
CREATE INDEX idx_escrow_payments_transaction_id ON public.escrow_payments(transaction_id);

-- Add trigger for updated_at timestamps
CREATE TRIGGER update_payment_transactions_updated_at
BEFORE UPDATE ON public.payment_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_escrow_payments_updated_at
BEFORE UPDATE ON public.escrow_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();