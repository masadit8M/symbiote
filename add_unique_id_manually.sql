-- Add unique_id field to timeline_posts table manually
-- Run this in the Supabase SQL Editor

-- Add the unique_id column if it doesn't exist
ALTER TABLE timeline_posts ADD COLUMN IF NOT EXISTS unique_id TEXT;

-- Create an index on unique_id for better performance
CREATE INDEX IF NOT EXISTS idx_timeline_posts_unique_id ON timeline_posts(unique_id);

-- Update existing posts to have a unique_id if they don't have one
-- This will use the post id as the unique_id for existing posts
UPDATE timeline_posts 
SET unique_id = id::text 
WHERE unique_id IS NULL;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'timeline_posts' 
AND column_name = 'unique_id'; 