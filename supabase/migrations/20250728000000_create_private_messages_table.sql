-- Create private_messages table for chat and bidding functionality
CREATE TABLE IF NOT EXISTS private_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text', -- 'text', 'bid', 'deal_accepted', etc.
  bid_data JSONB, -- Store bid information as JSON
  unique_code TEXT, -- For bid tracking
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_private_messages_sender_id ON private_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_private_messages_receiver_id ON private_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_private_messages_created_at ON private_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_private_messages_message_type ON private_messages(message_type);
CREATE INDEX IF NOT EXISTS idx_private_messages_unique_code ON private_messages(unique_code);

-- Enable Row Level Security
ALTER TABLE private_messages ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view messages they sent or received" ON private_messages
  FOR SELECT USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
  );

CREATE POLICY "Users can insert messages" ON private_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
  );

CREATE POLICY "Users can update their own messages" ON private_messages
  FOR UPDATE USING (
    auth.uid() = sender_id
  );

-- Enable realtime
ALTER TABLE private_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE private_messages; 