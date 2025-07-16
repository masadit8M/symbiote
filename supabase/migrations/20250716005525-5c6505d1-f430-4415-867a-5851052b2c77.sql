-- Add read_at field to messages table to track when messages are read
ALTER TABLE public.messages 
ADD COLUMN read_at TIMESTAMP WITH TIME ZONE NULL;

-- Create index for better performance when querying unread messages
CREATE INDEX idx_messages_read_at ON public.messages(read_at);

-- Create index for querying messages by session and read status
CREATE INDEX idx_messages_session_unread ON public.messages(session_id, read_at) WHERE read_at IS NULL;