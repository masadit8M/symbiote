-- Storage bucket and policies removed to fix migration issues
-- These can be set up manually if needed

-- Enable realtime for messages table
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;