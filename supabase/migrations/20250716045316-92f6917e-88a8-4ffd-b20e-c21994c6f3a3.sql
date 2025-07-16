-- Create storage bucket for chat attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-attachments', 'chat-attachments', false);

-- Create storage policies for chat attachments
CREATE POLICY "Users can view their own session attachments"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'chat-attachments' 
  AND (
    EXISTS (
      SELECT 1 FROM study_sessions ss
      WHERE ss.id::text = (storage.foldername(name))[1]
      AND (ss.requester_id = auth.uid() OR ss.helper_id = auth.uid())
    )
  )
);

CREATE POLICY "Users can upload to their own sessions"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'chat-attachments'
  AND (
    EXISTS (
      SELECT 1 FROM study_sessions ss
      WHERE ss.id::text = (storage.foldername(name))[1]
      AND (ss.requester_id = auth.uid() OR ss.helper_id = auth.uid())
    )
  )
);

CREATE POLICY "Users can update their own session attachments"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'chat-attachments'
  AND (
    EXISTS (
      SELECT 1 FROM study_sessions ss
      WHERE ss.id::text = (storage.foldername(name))[1]
      AND (ss.requester_id = auth.uid() OR ss.helper_id = auth.uid())
    )
  )
);

-- Enable realtime for messages table
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;