-- Create group_activities table
CREATE TABLE public.group_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  title text NOT NULL,
  description text,
  activity_date timestamptz NOT NULL,
  location text NOT NULL,
  fee numeric DEFAULT 0,
  is_free boolean GENERATED ALWAYS AS (fee <= 0) STORED,
  max_participants integer,
  created_at timestamptz DEFAULT now()
);

-- Create group_activity_participants table
CREATE TABLE public.group_activity_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.group_activities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'confirmed', -- confirmed, paid
  joined_at timestamptz DEFAULT now(),
  UNIQUE(activity_id, user_id)
); 