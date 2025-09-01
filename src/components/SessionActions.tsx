import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Loader2, Clock, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PaymentButton } from "./PaymentButton";
import { PaymentCompletionDialog } from "./PaymentCompletionDialog";
import { formatRupiah } from '@/lib/utils';

interface StudySession {
  id: string;
  subject: string;
  status: string;
  scheduled_at: string | null;
  helper_id: string;
  requester_id: string;
  price_type: string;
  price_amount: number | null;
  proposed_by: string | null;
  description: string | null;
  duration_minutes: number | null;
  location_address: string | null;
  meeting_type: string;
}

interface SessionActionsProps {
  session: StudySession;
  currentUserId: string;
  onUpdate: () => void;
}

export const SessionActions = ({ session, currentUserId, onUpdate }: SessionActionsProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [helperProfile, setHelperProfile] = useState<{ 
    email: string; 
    full_name: string;
    payment_account_type: string | null;
    payment_account_number: string | null;
    payment_account_name: string | null;
  } | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchHelperProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('email, full_name, payment_account_type, payment_account_number, payment_account_name')
          .eq('user_id', session.helper_id)
          .single();

        if (error) throw error;
        setHelperProfile(data);
      } catch (error) {
        console.error('Error fetching helper profile:', error);
      }
    };

    fetchHelperProfile();
  }, [session.helper_id]);

  const handleApprove = async () => {
    try {
      setIsLoading(true);
      const { error } = await supabase
        .from('study_sessions')
        .update({ status: 'accepted' })
        .eq('id', session.id);

      if (error) throw error;

      toast({
        title: "Session Accepted",
        description: "You have accepted this study session.",
      });
      onUpdate();
    } catch (error) {
      console.error('Error approving session:', error);
      toast({
        title: "Error",
        description: "Failed to accept session. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async () => {
    try {
      setIsLoading(true);
      const { error } = await supabase
        .from('study_sessions')
        .update({ status: 'cancelled' })
        .eq('id', session.id);

      if (error) throw error;

      toast({
        title: "Session Cancelled",
        description: "You have cancelled this study session.",
      });
      onUpdate();
    } catch (error) {
      console.error('Error rejecting session:', error);
      toast({
        title: "Error",
        description: "Failed to cancel session. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleComplete = async () => {
    try {
      setIsLoading(true);
      console.log('Attempting to complete session:', session.id);
      
      const { data, error } = await supabase.functions.invoke('complete-session', {
        body: { sessionId: session.id }
      });

      console.log('Complete session response:', { data, error });

      if (error) throw error;

      toast({
        title: "Session Completed",
        description: "Session marked as completed and funds have been released.",
      });
      
      // Show payment dialog for requester on paid sessions
      if (isRequester && hasPaidAmount) {
        setShowPaymentDialog(true);
      }
      
      onUpdate();
    } catch (error) {
      console.error('Error completing session:', error);
      toast({
        title: "Error",
        description: `Failed to complete session: ${error.message || 'Please try again.'}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefund = async () => {
    try {
      setIsLoading(true);
      const { error } = await supabase.functions.invoke('refund-payment', {
        body: { 
          sessionId: session.id,
          reason: 'Session cancelled by user'
        }
      });

      if (error) throw error;

      toast({
        title: "Refund Processed",
        description: "Your refund has been processed successfully.",
      });
      onUpdate();
    } catch (error) {
      console.error('Error processing refund:', error);
      toast({
        title: "Error",
        description: "Failed to process refund. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = () => {
    const statusColors = {
      pending: "default",
      accepted: "secondary",
      completed: "default",
      cancelled: "destructive",
    } as const;

    return (
      <Badge variant={statusColors[session.status as keyof typeof statusColors] || "default"}>
        {session.status}
      </Badge>
    );
  };

  const isRequester = session.requester_id === currentUserId;
  const isHelper = session.helper_id === currentUserId;
  const hasPaidAmount = session.price_type !== 'free' && session.price_amount && session.price_amount > 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">Status:</span>
        {getStatusBadge()}
      </div>

      {/* Payment Section - Show for paid sessions */}
      {hasPaidAmount && (
        <div className="border rounded-lg p-3 bg-card">
          {/* Payment section for pending sessions (requester needs to pay) */}
          {session.status === 'pending' && isRequester && (
            <>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Payment Required</span>
              </div>
              
              {helperProfile && (
                <div className="mb-3 p-2 bg-muted/50 rounded text-sm">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">Payment will be sent to:</span>
                  </div>
                  <div className="font-medium text-primary mt-1">
                    {helperProfile.full_name} ({helperProfile.email})
                  </div>
                </div>
              )}
              
              <div className="space-y-2 text-xs text-muted-foreground mb-3">
                <div className="flex justify-between">
                  <span>Session fee:</span>
                  <span>{formatRupiah(session.price_amount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Platform fee (5%):</span>
                  <span>{formatRupiah(session.price_amount ? Math.round(session.price_amount * 0.05) : 0)}</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-1">
                  <span>Total:</span>
                  <span>{formatRupiah(session.price_amount ? Math.round(session.price_amount * 1.05) : 0)}</span>
                </div>
              </div>
              
              <PaymentButton
                sessionId={session.id}
                amount={session.price_amount}
                className="w-full"
              />
            </>
          )}

          {/* Payment information for completed sessions */}
          {session.status === 'completed' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-green-600">Payment Completed</span>
              </div>
              
              {helperProfile && (
                <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-sm">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3 text-green-600" />
                    <span className="text-green-700">Payment sent to:</span>
                  </div>
                  <div className="font-medium text-green-800 mt-1">
                    {helperProfile.full_name} ({helperProfile.email})
                  </div>
                </div>
              )}
              
              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Session fee:</span>
                  <span>{formatRupiah(session.price_amount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Platform fee (5%):</span>
                  <span>{formatRupiah(session.price_amount ? Math.round(session.price_amount * 0.05) : 0)}</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-1">
                  <span>Total paid:</span>
                  <span>{formatRupiah(session.price_amount ? Math.round(session.price_amount * 1.05) : 0)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Payment information for accepted sessions */}
          {session.status === 'accepted' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-600">Payment in Escrow</span>
              </div>
              
              {helperProfile && (
                <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded text-sm">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3 text-blue-600" />
                    <span className="text-blue-700">Payment will be released to:</span>
                  </div>
                  <div className="font-medium text-blue-800 mt-1">
                    {helperProfile.full_name} ({helperProfile.email})
                  </div>
                </div>
              )}
              
              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Session fee:</span>
                  <span>{formatRupiah(session.price_amount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Platform fee (5%):</span>
                  <span>{formatRupiah(session.price_amount ? Math.round(session.price_amount * 0.05) : 0)}</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-1">
                  <span>Total in escrow:</span>
                  <span>{formatRupiah(session.price_amount ? Math.round(session.price_amount * 1.05) : 0)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        {session.status === 'pending' && isHelper && (
          <>
            <Button
              onClick={handleApprove}
              disabled={isLoading}
              size="sm"
              variant="default"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              Accept
            </Button>
            <Button
              onClick={handleReject}
              disabled={isLoading}
              size="sm"
              variant="outline"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <XCircle className="h-4 w-4 mr-2" />
              )}
              Decline
            </Button>
          </>
        )}

        {session.status === 'accepted' && (
          <Button
            onClick={handleComplete}
            disabled={isLoading}
            size="sm"
            variant="default"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <CheckCircle className="h-4 w-4 mr-2" />
            )}
            Mark Complete
          </Button>
        )}

        {session.status === 'accepted' && hasPaidAmount && (
          <Button
            onClick={handleRefund}
            disabled={isLoading}
            size="sm"
            variant="destructive"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <XCircle className="h-4 w-4 mr-2" />
            )}
            Cancel & Refund
          </Button>
        )}
      </div>

      {/* Payment Completion Dialog */}
      {helperProfile && (
        <PaymentCompletionDialog
          open={showPaymentDialog}
          onOpenChange={setShowPaymentDialog}
          helperName={helperProfile.full_name}
          paymentAccountType={helperProfile.payment_account_type}
          paymentAccountNumber={helperProfile.payment_account_number}
          paymentAccountName={helperProfile.payment_account_name}
          amount={session.price_amount || 0}
        />
      )}
    </div>
  );
};