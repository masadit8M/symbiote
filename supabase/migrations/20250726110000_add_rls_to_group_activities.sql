-- Enable RLS for group_activities
ALTER TABLE public.group_activities ENABLE ROW LEVEL SECURITY;

-- Policies for group_activities
CREATE POLICY "Allow authenticated users to view all activities"
ON public.group_activities FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to create activities"
ON public.group_activities FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow owner to update their own activities"
ON public.group_activities FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow owner to delete their own activities"
ON public.group_activities FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Enable RLS for group_activity_participants
ALTER TABLE public.group_activity_participants ENABLE ROW LEVEL SECURITY;

-- Policies for group_activity_participants
CREATE POLICY "Allow authenticated users to view all participants"
ON public.group_activity_participants FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to join activities"
ON public.group_activity_participants FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow users to leave activities"
ON public.group_activity_participants FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
