import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, DollarSign, Eye, User, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { formatRupiah } from '@/lib/feeCalculator';

interface AcceptedDeal {
  id: string;
  bidderName: string;
  acceptedAt: string;
  subject?: string;
  description?: string;
  amount: number;
  priceType?: string;
  originalPrice?: number;
  originalPriceType?: string;
  uniqueCode?: string;
}

export function PendingDeals() {
  const { toast } = useToast();
  const [pendingDeals, setPendingDeals] = useState<AcceptedDeal[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('acceptedDeals') || '[]');
      setPendingDeals(stored);
    } catch (err) {
      console.error('[PendingDeals] error loading:', err);
    }
  }, []);

  if (pendingDeals.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
          <h3 className="text-lg font-semibold mb-2">Tidak Ada Transaksi Pending</h3>
          <p className="text-muted-foreground text-sm">
            Deal yang diterima akan muncul di sini untuk diproses pembayarannya.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Transaksi Pending</h2>
        <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 border">
          {pendingDeals.length} Pending
        </Badge>
      </div>

      {pendingDeals.map((deal, index) => (
        <Card key={deal.id || index} className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-6 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback>
                    {deal.bidderName?.charAt(0)?.toUpperCase() || 'B'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-semibold">Deal dengan {deal.bidderName}</div>
                  <div className="text-xs text-muted-foreground">
                    Diterima {new Date(deal.acceptedAt).toLocaleDateString('id-ID')}
                  </div>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-800">Deal Diterima</Badge>
            </div>

            {/* Detail */}
            <div className="bg-white p-4 rounded-lg border space-y-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>{new Date(deal.acceptedAt).toLocaleString('id-ID')}</span>
                <MapPin className="h-3 w-3 ml-2" />
                <span>Indonesia</span>
              </div>

              <div>
                <div className="text-lg font-bold">{deal.subject || 'Layanan'}</div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="h-4 w-4" />
                  {deal.subject || 'Layanan'}
                </div>
                <div className="text-green-600 font-medium text-sm mt-1">
                  {formatRupiah(deal.amount)}/{deal.priceType}
                </div>
                {deal.originalPrice && (
                  <div className="text-xs text-muted-foreground line-through">
                    Original: {formatRupiah(deal.originalPrice)}/{deal.originalPriceType}
                  </div>
                )}
              </div>

              {deal.description && (
                <div className="bg-gray-50 p-3 rounded-md border text-sm">
                  {deal.description}
                </div>
              )}

              {deal.uniqueCode && (
                <div className="bg-blue-50 p-3 rounded-md border flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-blue-800">Kode Unik</p>
                    <p className="text-xs font-mono text-blue-600">{deal.uniqueCode}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(deal.uniqueCode!);
                      toast({ title: 'Disalin', description: 'Kode unik disalin ke clipboard' });
                    }}
                  >
                    Salin
                  </Button>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => toast({ title: 'Proses Pembayaran', description: 'Mengarahkan ke sistem pembayaran...' })}
                >
                  <DollarSign className="h-4 w-4 mr-1" />
                  Proses Pembayaran
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => toast({ title: 'Detail Deal', description: 'Membuka detail deal...' })}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Lihat Detail
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
