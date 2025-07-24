-- Add receiver_id column to private_messages for chat notification and filtering
ALTER TABLE public.private_messages
ADD COLUMN receiver_id uuid NOT NULL; 