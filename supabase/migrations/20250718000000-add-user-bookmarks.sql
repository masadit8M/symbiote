-- Create user_bookmarks table for storing bookmarked helpers and requesters
CREATE TABLE public.user_bookmarks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  bookmarked_user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('helper', 'requester')),
  bookmarked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Ensure user can't bookmark themselves
  CONSTRAINT user_bookmarks_no_self_bookmark CHECK (user_id != bookmarked_user_id),
  
  -- Ensure unique bookmarks per user
  UNIQUE(user_id, bookmarked_user_id, type)
);

-- Enable RLS on user_bookmarks table
ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_bookmarks
CREATE POLICY "Users can view their own bookmarks" ON public.user_bookmarks 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own bookmarks" ON public.user_bookmarks 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookmarks" ON public.user_bookmarks 
  FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_user_bookmarks_user_id ON public.user_bookmarks(user_id);
CREATE INDEX idx_user_bookmarks_type ON public.user_bookmarks(type);
CREATE INDEX idx_user_bookmarks_bookmarked_at ON public.user_bookmarks(bookmarked_at); 