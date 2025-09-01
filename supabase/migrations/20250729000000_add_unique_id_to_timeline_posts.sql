-- Add unique_id field to timeline_posts table
ALTER TABLE timeline_posts ADD COLUMN unique_id TEXT;

-- Create an index on unique_id for better performance
CREATE INDEX idx_timeline_posts_unique_id ON timeline_posts(unique_id);

-- Update existing posts to have a unique_id if they don't have one
-- This will use the post id as the unique_id for existing posts
UPDATE timeline_posts 
SET unique_id = id::text 
WHERE unique_id IS NULL; 