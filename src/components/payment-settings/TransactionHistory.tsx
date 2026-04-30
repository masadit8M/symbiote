import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { History, CreditCard, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { formatRupiah } from '@/lib/feeCalculator';

interface TxRow {
  id: string;
  session_id: string;
  payer_id: string | null;
  payee_id: string | null;
  original_amount: number;
  platform_fee: number;
  final_amount: number;
  status: string;
  created_at: string;
}

const STATUS_LABEL: Record<string, string> = {
  released:  'Dicairkan',
  refunded:  'Dikembalikan',
  pending:   'Pending',
  failed:    'Gagal',
};
const STATUS_CLASS: Record<string, string> = {
  released:  'bg-green-100 text-green-800',
  refunded:  'bg-gray-100 text-gray-700',
  pending:   'bg-yellow-100 text-yellow-800',
  failed:    'bg-red-100 text-red-800',
};

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function TransactionHistory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchTx = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('transaction_history')   // ← Phase 3 table (bukan payment_transactions)
          .select('*')
          .or(`payer_id.eq.${user.id},payee_id.eq.${user.id}`)
          .order('created_at', { ascending: false });
        if (error) throw error;
        setTransactions((data as TxRow[]) ?? []);
      } catch (err) {
        console.error('[TransactionHistory] fetch error:', err);
        toast({
          title: 'Error',
          description: 'Gagal memuat riwayat transaksi',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchTx();
  }, [user]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Riwayat Transaksi
        </CardTitle>
        <CardDescription>Semua transaksi pembayaran kamu</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-12">
            <History className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <p className="text-muted-foreground">Belum ada transaksi</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map(tx => {
              const isSender = tx.payer_id === user?.id;
              const statusClass = STATUS_CLASS[tx.status] ?? 'bg-gray-100 text-gray-700';
              const statusLabel = STATUS_LABEL[tx.status] ?? tx.status;

              return (
                <div key={tx.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${tx.status === 'released' ? 'bg-green-100' : tx.status === 'pending' ? 'bg-yellow-100' : 'bg-red-100'}`}>
                      <CreditCard className={`h-5 w-5 ${tx.status === 'released' ? 'text-green-600' : tx.status === 'pending' ? 'text-yellow-600' : 'text-red-600'}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">
                          {isSender ? 'Pembayaran Dikirim' : 'Pembayaran Diterima'}
                        </span>
                        <Badge className={`text-xs ${statusClass}`}>{statusLabel}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{formatDate(tx.created_at)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-sm">{formatRupiah(tx.original_amount)}</div>
                    <div className="text-xs text-muted-foreground">Fee: {formatRupiah(tx.platform_fee)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
