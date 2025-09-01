-- Additional indexes for assignment_bids table (table already created in previous migration)
CREATE INDEX IF NOT EXISTS idx_assignment_bids_auction_id ON public.assignment_bids(auction_id);
CREATE INDEX IF NOT EXISTS idx_assignment_bids_bidder_id ON public.assignment_bids(bidder_id);

-- Additional RLS policies for assignment_bids (RLS already enabled in previous migration)
-- Policy: Bidders can view their own bids
CREATE POLICY "Bidders can view their own bids" ON public.assignment_bids
  FOR SELECT USING (bidder_id = auth.uid());

-- Policy: Bidders can insert their own bids
CREATE POLICY "Bidders can insert their own bids" ON public.assignment_bids
  FOR INSERT WITH CHECK (bidder_id = auth.uid());

-- Policy: Assignment owners can view all bids for their assignments
CREATE POLICY "Assignment owners can view bids" ON public.assignment_bids
  FOR SELECT USING (
    auction_id IN (SELECT id FROM public.assignment_auctions WHERE requester_id = auth.uid())
  );

-- Policy: Only assignment owners can update status to accepted/rejected
CREATE POLICY "Assignment owners can update bid status" ON public.assignment_bids
  FOR UPDATE USING (
    auction_id IN (SELECT id FROM public.assignment_auctions WHERE requester_id = auth.uid())
  ); 