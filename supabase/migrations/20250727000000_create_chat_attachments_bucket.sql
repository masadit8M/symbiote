-- Create storage bucket for chat attachments
INSERT INTO storage.buckets (id, name) 
VALUES ('chat-attachments', 'chat-attachments')
ON CONFLICT (id) DO NOTHING; 