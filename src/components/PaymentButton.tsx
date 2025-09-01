import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatRupiah } from '@/lib/utils';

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
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
}

export const PaymentButton = ({ sessionId, amount, disabled, className, onSuccess, onPending, onError }: PaymentButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      // Directly redirect to provided Midtrans Payment Link to avoid server errors
      window.location.href = 'https://app.midtrans.com/payment-links/1755590515102';
      return;
      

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
          <span>Rp {formatRupiah(amount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Platform fee (5%):</span>
          <span>Rp {formatRupiah(platformFee)}</span>
        </div>
        <div className="flex justify-between font-semibold border-t pt-1">
          <span>Total:</span>
          <span>Rp {formatRupiah(totalAmount)}</span>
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