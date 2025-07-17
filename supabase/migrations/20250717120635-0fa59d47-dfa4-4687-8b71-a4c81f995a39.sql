-- Add pricing fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN pricing_type text,
ADD COLUMN pricing_amount integer;