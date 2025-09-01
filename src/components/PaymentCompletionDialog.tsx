import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, User, CreditCard, DollarSign, MessageSquare } from "lucide-react";
import { formatRupiah } from '@/lib/utils';
import { useNavigate } from "react-router-dom";

interface PaymentCompletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  helperName: string;
  paymentAccountType: string | null;
  paymentAccountNumber: string | null;
  paymentAccountName: string | null;
  amount: number;
}

export const PaymentCompletionDialog = ({
  open,
  onOpenChange,
  helperName,
  paymentAccountType,
  paymentAccountNumber,
  paymentAccountName,
  amount,
}: PaymentCompletionDialogProps) => {
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const navigate = useNavigate();

  const formatAccountType = (type: string) => {
    switch (type) {
      case 'bank_transfer':
        return 'Bank Transfer';
      case 'gopay':
        return 'GoPay';
      case 'ovo':
        return 'OVO';
      case 'dana':
        return 'DANA';
      case 'shopeepay':
        return 'ShopeePay';
      default:
        return type;
    }
  };

  const handlePayment = async () => {
    setPaymentProcessing(true);
    // Simulate payment processing
    setTimeout(() => {
      setPaymentProcessing(false);
      onOpenChange(false);
    }, 2000);
  };

  const platformFee = Math.round(amount * 0.05);
  const totalAmount = amount + platformFee;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <DialogTitle>Session Completed</DialogTitle>
          </div>
          <DialogDescription>
            Please proceed with payment to complete the session.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Helper Information */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3 mb-3">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Helper Information</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Name:</span>
                  <span className="text-sm font-medium">{helperName}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Account Information */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3 mb-3">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Payment Account</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Type:</span>
                  <Badge variant="outline">
                    {paymentAccountType ? formatAccountType(paymentAccountType) : 'Not specified'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Account Number:</span>
                  <span className="text-sm font-medium">
                    {paymentAccountNumber || 'Not specified'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Account Name:</span>
                  <span className="text-sm font-medium">
                    {paymentAccountName || 'Not specified'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Amount */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3 mb-3">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Payment Details</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Session fee:</span>
                  <span className="text-sm">Rp {formatRupiah(amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Platform fee (5%):</span>
                  <span className="text-sm">Rp {formatRupiah(platformFee)}</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-2">
                  <span className="text-sm">Total Amount:</span>
                  <span className="text-sm">Rp {formatRupiah(totalAmount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notice */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-xs text-blue-700">
              <strong>Note:</strong> This information cannot be edited as the session has been marked as complete by both parties. 
              Please transfer the payment to the account above.
            </p>
          </div>

          {/* Payment Button */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Close
            </Button>
            <Button
              onClick={handlePayment}
              disabled={paymentProcessing}
              className="flex-1"
            >
              {paymentProcessing ? "Processing..." : "Confirm Payment"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};