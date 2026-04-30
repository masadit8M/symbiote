import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { calculateFee, formatRupiah } from '@/lib/feeCalculator';

interface PaymentButtonProps {
  sessionId: string;
  amount: number;
  disabled?: boolean;
  className?: string;
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
}

/**
 * PaymentButton — sementara menampilkan info biaya + pesan "sedang disiapkan".
 * Xendit Invoice akan diwire di Phase 2 setelah XENDIT_SECRET_KEY tersedia.
 */
export const PaymentButton = ({ amount, disabled, className }: PaymentButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fee = calculateFee(amount);

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      toast({
        title: "Pembayaran Sedang Disiapkan",
        description: "Integrasi Xendit sedang dalam proses. Fitur pembayaran akan segera aktif.",
      });
    } catch (error) {
      console.error('[PaymentButton] error:', error);
      toast({
        title: "Terjadi Kesalahan",
        description: "Gagal memulai pembayaran. Coba lagi beberapa saat.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Rincian biaya */}
      <div className="text-sm text-muted-foreground space-y-1 rounded-md border p-3 bg-muted/40">
        <div className="flex justify-between">
          <span>Biaya sesi:</span>
          <span>{formatRupiah(fee.sessionFee)}</span>
        </div>
        <div className="flex justify-between">
          <span>Biaya platform ({fee.feePercent}%):</span>
          <span>{formatRupiah(fee.platformFee)}</span>
        </div>
        <div className="flex justify-between font-semibold border-t pt-1 mt-1">
          <span>Total dibayar:</span>
          <span>{formatRupiah(fee.sessionFee)}</span>
        </div>
        <div className="flex justify-between text-xs text-green-600">
          <span>Helper menerima:</span>
          <span>{formatRupiah(fee.helperReceives)}</span>
        </div>
      </div>

      <Button
        onClick={handlePayment}
        disabled={disabled || isLoading}
        className={className}
        size="sm"
        variant="outline"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Clock className="h-4 w-4 mr-2" />
        )}
        {isLoading ? "Menyiapkan..." : "Pembayaran Segera Hadir"}
      </Button>
    </div>
  );
};
