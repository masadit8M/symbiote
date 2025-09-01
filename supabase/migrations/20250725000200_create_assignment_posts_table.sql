-- Create assignment_posts table for Bimbingan Tugas feature
CREATE TABLE public.assignment_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  user_name text,
  user_avatar text,
  title text NOT NULL,
  description text NOT NULL,
  subject text NOT NULL,
  difficulty text,
  budget numeric,
  deadline timestamptz,
  location text,
  type text NOT NULL,
  status text,
  created_at timestamptz DEFAULT now(),
  bids_count int DEFAULT 0
); 