-- Create assignment_bids table for Bid feature
CREATE TABLE public.assignment_bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.assignment_auctions(id) ON DELETE CASCADE,
  bidder_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast lookup
CREATE INDEX idx_assignment_bids_assignment_id ON public.assignment_bids(assignment_id);
CREATE INDEX idx_assignment_bids_bidder_id ON public.assignment_bids(bidder_id);

-- Enable RLS for security
ALTER TABLE public.assignment_bids ENABLE ROW LEVEL SECURITY;

-- Policy: Bidders can view and insert their own bids
CREATE POLICY "Bidders can view and insert their own bids" ON public.assignment_bids
  FOR SELECT USING (bidder_id = auth.uid())
  WITH CHECK (bidder_id = auth.uid());

-- Policy: Assignment owners can view all bids for their assignments
CREATE POLICY "Assignment owners can view bids" ON public.assignment_bids
  FOR SELECT USING (
    assignment_id IN (SELECT id FROM public.assignment_auctions WHERE requester_id = auth.uid())
  );

-- Policy: Only assignment owners can update status to accepted/rejected
CREATE POLICY "Assignment owners can update bid status" ON public.assignment_bids
  FOR UPDATE USING (
    assignment_id IN (SELECT id FROM public.assignment_auctions WHERE requester_id = auth.uid())
  ); 