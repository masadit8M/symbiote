
CREATE TABLE timeline_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT,
  user_avatar TEXT,
  type TEXT NOT NULL,
  content TEXT,
  subject TEXT,
  location TEXT,
  price NUMERIC,
  price_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  likes INT DEFAULT 0,
  comments INT DEFAULT 0,
  bids INT DEFAULT 0,
  is_liked BOOLEAN DEFAULT FALSE,
  is_bookmarked BOOLEAN DEFAULT FALSE
);

ALTER TABLE timeline_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public timeline_posts are viewable by everyone." 
ON timeline_posts FOR SELECT 
USING (true);

CREATE POLICY "Users can insert their own timeline_posts." 
ON timeline_posts FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own timeline_posts." 
ON timeline_posts FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own timeline_posts."
ON timeline_posts FOR DELETE
USING (auth.uid() = user_id);

