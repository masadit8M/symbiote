-- Create ratings table for session feedback
CREATE TABLE ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES study_sessions(id) ON DELETE CASCADE,
  rater_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  ratee_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, rater_id, ratee_id)
);

-- Enable RLS
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- Policy: Allow insert if user is a participant in the session and not rating themselves
CREATE POLICY "Users can rate session partners"
ON ratings
FOR INSERT
WITH CHECK (
  rater_id = auth.uid()
  AND rater_id <> ratee_id
  AND (
    EXISTS (
      SELECT 1 FROM study_sessions ss
      WHERE ss.id = session_id
      AND (ss.requester_id = auth.uid() OR ss.helper_id = auth.uid())
    )
  )
);

-- Policy: Allow users to read ratings about themselves
CREATE POLICY "Users can read ratings about themselves"
ON ratings
FOR SELECT
USING (
  ratee_id = auth.uid()
);

-- Policy: Allow users to read ratings they have given
CREATE POLICY "Users can read ratings they gave"
ON ratings
FOR SELECT
USING (
  rater_id = auth.uid()
); 