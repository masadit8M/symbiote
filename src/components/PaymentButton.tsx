import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface MidtransSnap {
  pay: (token: string, options: {
    onSuccess: (result: unknown) => void;
    onPending: (result: unknown) => void;
    onError: (result: unknown) => void;
    onClose: () => void;
  }) => void;
}

declare global {
  interface Window {
    snap?: MidtransSnap;
  }
}

interface PaymentButtonProps {
  sessionId: string;
  amount: number;
  disabled?: boolean;
  className?: string;
}

export const PaymentButton = ({ sessionId, amount, disabled, className }: PaymentButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: { sessionId, amount }
      });

      if (error) throw error;

      // Open Midtrans Snap payment in new tab
      if (data.redirect_url) {
        window.open(data.redirect_url, '_blank');
      } else if (data.token) {
        // Load Midtrans Snap script if not already loaded
        if (!window.snap) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://app.midtrans.com/snap/snap.js';
            script.setAttribute('data-client-key', 'SB-Mid-client-your-client-key-here'); // You'll need to get this from Midtrans
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        // Open Snap payment popup
        window.snap?.pay(data.token, {
          onSuccess: (result: unknown) => {
            console.log('Payment success:', result);
            toast({
              title: "Payment Successful",
              description: "Your payment has been processed successfully.",
            });
          },
          onPending: (result: unknown) => {
            console.log('Payment pending:', result);
            toast({
              title: "Payment Pending",
              description: "Your payment is being processed.",
            });
          },
          onError: (result: unknown) => {
            console.log('Payment error:', result);
            toast({
              title: "Payment Failed",
              description: "There was an error processing your payment.",
              variant: "destructive",
            });
          },
          onClose: () => {
            console.log('Payment popup closed');
          }
        });
      }

    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: "Payment Error",
        description: "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate total with platform fee
  const platformFee = Math.floor(amount * 0.05);
  const totalAmount = amount + platformFee;

  return (
    <div className="space-y-2">
      <div className="text-sm text-muted-foreground">
        <div className="flex justify-between">
          <span>Session fee:</span>
          <span>Rp {amount.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Platform fee (5%):</span>
          <span>Rp {platformFee.toLocaleString()}</span>
        </div>
        <div className="flex justify-between font-semibold border-t pt-1">
          <span>Total:</span>
          <span>Rp {totalAmount.toLocaleString()}</span>
        </div>
      </div>
      
      <Button
        onClick={handlePayment}
        disabled={disabled || isLoading}
        className={className}
        size="sm"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <CreditCard className="h-4 w-4 mr-2" />
        )}
        {isLoading ? "Processing..." : "Pay Now"}
      </Button>
    </div>
  );
};