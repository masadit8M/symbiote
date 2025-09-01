-- Add helper and requester fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS helper_subjects TEXT[],
ADD COLUMN IF NOT EXISTS helper_bio TEXT,
ADD COLUMN IF NOT EXISTS requester_subjects TEXT[],
ADD COLUMN IF NOT EXISTS requester_description TEXT,
ADD COLUMN IF NOT EXISTS budget DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS urgency TEXT CHECK (urgency IN ('low', 'medium', 'high')),
ADD COLUMN IF NOT EXISTS experience TEXT,
ADD COLUMN IF NOT EXISTS is_helper BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_requester BOOLEAN DEFAULT false;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_is_helper ON public.profiles(is_helper);
CREATE INDEX IF NOT EXISTS idx_profiles_is_requester ON public.profiles(is_requester);
CREATE INDEX IF NOT EXISTS idx_profiles_helper_subjects ON public.profiles USING GIN(helper_subjects);
CREATE INDEX IF NOT EXISTS idx_profiles_requester_subjects ON public.profiles USING GIN(requester_subjects); 