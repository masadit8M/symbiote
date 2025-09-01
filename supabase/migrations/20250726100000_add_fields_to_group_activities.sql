ALTER TABLE public.group_activities
ADD COLUMN category text,
ADD COLUMN join_deadline timestamptz,
ADD COLUMN status text NOT NULL DEFAULT 'open';
