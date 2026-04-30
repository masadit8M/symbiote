-- Combined migration script for Symbiote app (SAFE - handles existing objects)
-- Run this in Supabase SQL Editor

-- Create enum types (only if they don't exist)
DO $$ BEGIN
  CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'non_binary', 'prefer_not_to_say');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.meeting_type AS ENUM ('in_person', 'virtual', 'both');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.session_status AS ENUM ('pending', 'accepted', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.report_status AS ENUM ('pending', 'reviewed', 'resolved');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Create profiles table for user data
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  age INTEGER,
  gender gender_type,
  university TEXT NOT NULL DEFAULT 'Not specified',
  major TEXT NOT NULL DEFAULT 'Not specified',
  year_of_study INTEGER,
  expertise_areas TEXT[] DEFAULT '{}',
  available_hours JSONB DEFAULT '{}',
  preferred_meeting_type meeting_type DEFAULT 'both',
  location_lat DECIMAL,
  location_lng DECIMAL,
  location_address TEXT,
  is_verified BOOLEAN DEFAULT false,
  pricing_type TEXT,
  pricing_amount DECIMAL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create study_sessions table
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  requester_id UUID NOT NULL,
  helper_id UUID NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  meeting_type meeting_type NOT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER DEFAULT 60,
  location_address TEXT,
  location_lat DECIMAL,
  location_lng DECIMAL,
  virtual_meeting_url TEXT,
  status session_status DEFAULT 'pending',
  proposed_price DECIMAL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create messages table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID,
  sender_id UUID NOT NULL,
  content TEXT NOT NULL,
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create timeline_posts table
CREATE TABLE IF NOT EXISTS public.timeline_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  type TEXT NOT NULL,
  content TEXT NOT NULL,
  subject TEXT,
  location TEXT,
  price DECIMAL,
  price_type TEXT,
  unique_id TEXT,
  source TEXT DEFAULT 'helper_requester',
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  bids INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create assignment_posts table for Assignment Mentoring feature
CREATE TABLE IF NOT EXISTS public.assignment_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  subject TEXT NOT NULL,
  difficulty TEXT DEFAULT 'medium',
  budget DECIMAL DEFAULT 0,
  deadline TIMESTAMP WITH TIME ZONE,
  location TEXT,
  type TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  bids_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create group_activities table
CREATE TABLE IF NOT EXISTS public.group_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  activity_type TEXT,
  activity_date TIMESTAMP WITH TIME ZONE,
  activity_time TEXT,
  location TEXT,
  max_participants INTEGER DEFAULT 10,
  current_participants INTEGER DEFAULT 1,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create reviews table
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  reviewer_id UUID NOT NULL,
  reviewed_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create private_messages table
CREATE TABLE IF NOT EXISTS public.private_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  content TEXT NOT NULL,
  attachment_url TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timeline_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_messages ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles (drop first if they exist)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for study_sessions
DROP POLICY IF EXISTS "Users can view sessions they're involved in" ON public.study_sessions;
DROP POLICY IF EXISTS "Users can create sessions as requester" ON public.study_sessions;
DROP POLICY IF EXISTS "Users can update sessions they're involved in" ON public.study_sessions;
CREATE POLICY "Users can view sessions they're involved in" ON public.study_sessions FOR SELECT USING (auth.uid() = requester_id OR auth.uid() = helper_id);
CREATE POLICY "Users can create sessions as requester" ON public.study_sessions FOR INSERT WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "Users can update sessions they're involved in" ON public.study_sessions FOR UPDATE USING (auth.uid() = requester_id OR auth.uid() = helper_id);

-- Create RLS policies for timeline_posts
DROP POLICY IF EXISTS "Anyone can view timeline posts" ON public.timeline_posts;
DROP POLICY IF EXISTS "Users can create timeline posts" ON public.timeline_posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON public.timeline_posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON public.timeline_posts;
CREATE POLICY "Anyone can view timeline posts" ON public.timeline_posts FOR SELECT USING (true);
CREATE POLICY "Users can create timeline posts" ON public.timeline_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own posts" ON public.timeline_posts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own posts" ON public.timeline_posts FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for group_activities
DROP POLICY IF EXISTS "Anyone can view group activities" ON public.group_activities;
DROP POLICY IF EXISTS "Users can create group activities" ON public.group_activities;
DROP POLICY IF EXISTS "Users can update their own activities" ON public.group_activities;
DROP POLICY IF EXISTS "Users can delete their own activities" ON public.group_activities;
CREATE POLICY "Anyone can view group activities" ON public.group_activities FOR SELECT USING (true);
CREATE POLICY "Users can create group activities" ON public.group_activities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own activities" ON public.group_activities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own activities" ON public.group_activities FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for assignment_posts
DROP POLICY IF EXISTS "Anyone can view assignment posts" ON public.assignment_posts;
DROP POLICY IF EXISTS "Users can create assignment posts" ON public.assignment_posts;
DROP POLICY IF EXISTS "Users can update their own assignment posts" ON public.assignment_posts;
DROP POLICY IF EXISTS "Users can delete their own assignment posts" ON public.assignment_posts;
CREATE POLICY "Anyone can view assignment posts" ON public.assignment_posts FOR SELECT USING (true);
CREATE POLICY "Users can create assignment posts" ON public.assignment_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own assignment posts" ON public.assignment_posts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own assignment posts" ON public.assignment_posts FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for private_messages
DROP POLICY IF EXISTS "Users can view their own messages" ON public.private_messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.private_messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON public.private_messages;
CREATE POLICY "Users can view their own messages" ON public.private_messages FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can send messages" ON public.private_messages FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can update their own messages" ON public.private_messages FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, university, major)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'Not specified',
    'Not specified'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at (drop first if they exist)
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_study_sessions_updated_at ON public.study_sessions;
DROP TRIGGER IF EXISTS update_group_activities_updated_at ON public.group_activities;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_study_sessions_updated_at BEFORE UPDATE ON public.study_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_group_activities_updated_at BEFORE UPDATE ON public.group_activities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
