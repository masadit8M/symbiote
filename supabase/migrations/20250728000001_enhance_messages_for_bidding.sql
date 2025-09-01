-- Add fields to existing messages table for bidding functionality
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS message_type TEXT DEFAULT 'text',
ADD COLUMN IF NOT EXISTS bid_data JSONB,
ADD COLUMN IF NOT EXISTS unique_code TEXT,
ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_id ON public.messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_message_type ON public.messages(message_type);
CREATE INDEX IF NOT EXISTS idx_messages_unique_code ON public.messages(unique_code);

-- Update RLS policies to allow direct messaging
DROP POLICY IF EXISTS "Users can view messages from their sessions" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages to their sessions" ON public.messages;

CREATE POLICY "Users can view messages they sent or received" ON public.messages
  FOR SELECT USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id OR
    EXISTS (
      SELECT 1 FROM public.study_sessions 
      WHERE id = session_id AND (requester_id = auth.uid() OR helper_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id OR
    EXISTS (
      SELECT 1 FROM public.study_sessions 
      WHERE id = session_id AND (requester_id = auth.uid() OR helper_id = auth.uid())
    )
  );

CREATE POLICY "Users can update their own messages" ON public.messages
  FOR UPDATE USING (
    auth.uid() = sender_id
  ); 