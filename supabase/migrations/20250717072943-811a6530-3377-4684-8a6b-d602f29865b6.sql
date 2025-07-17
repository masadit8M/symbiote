-- Add payment account fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN payment_account_type TEXT,
ADD COLUMN payment_account_number TEXT,
ADD COLUMN payment_account_name TEXT;