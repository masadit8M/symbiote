-- Create assignment auctions table
CREATE TABLE public.assignment_auctions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  requester_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  subject TEXT NOT NULL,
  difficulty_level TEXT NOT NULL CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
  budget_min INTEGER NOT NULL DEFAULT 0,
  budget_max INTEGER NOT NULL DEFAULT 0,
  preferred_major TEXT,
  preferred_age_min INTEGER,
  preferred_age_max INTEGER,
  preferred_city TEXT,
  preferred_university TEXT,
  attachment_urls TEXT[],
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'expired')),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create assignment bids table
CREATE TABLE public.assignment_bids (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  auction_id UUID NOT NULL REFERENCES public.assignment_auctions(id) ON DELETE CASCADE,
  bidder_id UUID NOT NULL,
  proposed_amount INTEGER NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.assignment_auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_bids ENABLE ROW LEVEL SECURITY;

-- RLS Policies for assignment_auctions
CREATE POLICY "Everyone can view open auctions" 
ON public.assignment_auctions 
FOR SELECT 
USING (status = 'open' OR requester_id = auth.uid());

CREATE POLICY "Users can create their own auctions" 
ON public.assignment_auctions 
FOR INSERT 
WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Requesters can update their own auctions" 
ON public.assignment_auctions 
FOR UPDATE 
USING (auth.uid() = requester_id);

-- RLS Policies for assignment_bids
CREATE POLICY "Users can view bids for their auctions or their own bids" 
ON public.assignment_bids 
FOR SELECT 
USING (
  auth.uid() = bidder_id OR 
  EXISTS (
    SELECT 1 FROM public.assignment_auctions 
    WHERE id = assignment_bids.auction_id AND requester_id = auth.uid()
  )
);

CREATE POLICY "Users can create bids" 
ON public.assignment_bids 
FOR INSERT 
WITH CHECK (auth.uid() = bidder_id);

CREATE POLICY "Only auction owners can update bid status" 
ON public.assignment_bids 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.assignment_auctions 
    WHERE id = assignment_bids.auction_id AND requester_id = auth.uid()
  )
);

-- Create triggers for updated_at
CREATE TRIGGER update_assignment_auctions_updated_at
BEFORE UPDATE ON public.assignment_auctions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to auto-expire auctions
CREATE OR REPLACE FUNCTION public.expire_old_auctions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.assignment_auctions
  SET status = 'expired', updated_at = now()
  WHERE status = 'open' AND expires_at < now();
END;
$$;

-- Create indexes for better performance
CREATE INDEX idx_assignment_auctions_status ON public.assignment_auctions(status);
CREATE INDEX idx_assignment_auctions_subject ON public.assignment_auctions(subject);
CREATE INDEX idx_assignment_auctions_expires_at ON public.assignment_auctions(expires_at);
CREATE INDEX idx_assignment_bids_auction_id ON public.assignment_bids(auction_id);
CREATE INDEX idx_assignment_bids_bidder_id ON public.assignment_bids(bidder_id);