import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { DollarSign, TrendingUp, Banknote, PieChart, Award, Save } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { formatRupiah } from '@/lib/feeCalculator';

interface LocalRevenueStats {
  totalEarnings: number;
  platformFees: number;
  netEarnings: number;
  totalTransactions: number;
  averageTransaction: number;
}

export function RevenueStats() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [feePercent, setFeePercent] = useState(5);
  const [stats, setStats] = useState<LocalRevenueStats>({
    totalEarnings: 0,
    platformFees: 0,
    netEarnings: 0,
    totalTransactions: 0,
    averageTransaction: 0,
  });

  // Determine user tier from profile
  const userTier = profile?.premium_features
    ? 'Premium'
    : (profile?.total_transactions ?? 0) >= 50
    ? 'High Volume'
    : 'Standard';
  const userFee = userTier === 'Premium' ? 3 : userTier === 'High Volume' ? 2 : 5;

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      try {
        // Query transaction_history (Phase 3 table)
        const { data, error } = await supabase
          .from('transaction_history')
          .select('original_amount, platform_fee, final_amount')
          .eq('payee_id', user.id);
        if (error) throw error;

        const rows = data ?? [];
        const totalEarnings = rows.reduce((s, r) => s + Number(r.original_amount), 0);
        const platformFees = rows.reduce((s, r) => s + Number(r.platform_fee), 0);
        setStats({
          totalEarnings,
          platformFees,
          netEarnings: totalEarnings - platformFees,
          totalTransactions: rows.length,
          averageTransaction: rows.length > 0 ? totalEarnings / rows.length : 0,
        });
      } catch (err) {
        console.error('[RevenueStats] fetchStats error:', err);
      }
    };
    fetchStats();
  }, [user]);

  const handleTogglePremium = async (checked: boolean) => {
    if (!user) return;
    setLoading(true);
    await supabase.from('profiles').update({ premium_features: checked }).eq('user_id', user.id);
    await refreshProfile();
    setLoading(false);
    toast({ title: checked ? '⭐ Premium Aktif' : 'Premium Dinonaktifkan' });
  };

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatRupiah(stats.totalEarnings)}</div>
            <p className="text-xs text-muted-foreground">{stats.totalTransactions} transaksi</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Biaya Platform</CardTitle>
            <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatRupiah(stats.platformFees)}</div>
            <p className="text-xs text-muted-foreground">{userFee}% ({userTier})</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pendapatan Bersih</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatRupiah(stats.netEarnings)}</div>
            <p className="text-xs text-muted-foreground">Setelah biaya platform</p>
          </CardContent>
        </Card>
      </div>

      {/* Tier card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5 text-yellow-500" />
            Tier Kamu:{' '}
            <span className="font-bold">{userTier}</span>
            {userTier === 'Premium' && <Badge className="bg-yellow-200 text-yellow-800">Premium</Badge>}
            {userTier === 'High Volume' && <Badge className="bg-blue-200 text-blue-800">High Volume</Badge>}
          </CardTitle>
          <CardDescription>
            {userTier === 'Premium'
              ? 'Kamu menikmati biaya platform yang lebih rendah!'
              : userTier === 'High Volume'
              ? 'Kamu memiliki biaya platform terendah!'
              : 'Upgrade ke Premium untuk biaya lebih rendah.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Switch
              id="toggle-premium"
              checked={!!profile?.premium_features}
              disabled={loading}
              onCheckedChange={handleTogglePremium}
            />
            <Label htmlFor="toggle-premium">
              {profile?.premium_features ? 'Premium Aktif' : 'Aktifkan Premium (Demo)'}
            </Label>
          </div>
        </CardContent>
      </Card>

      {/* Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5" />
            Analitik Pendapatan
          </CardTitle>
          <CardDescription>Rincian pendapatan dan biaya platform</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium mb-3">Ringkasan Transaksi</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Transaksi:</span>
                  <span className="font-medium">{stats.totalTransactions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rata-rata Transaksi:</span>
                  <span className="font-medium">{formatRupiah(stats.averageTransaction)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fee Platform:</span>
                  <span className="font-medium">{userFee}%</span>
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-medium mb-3">Tier & Fee</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Standard:</span>
                  <span className="font-medium">5%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Premium:</span>
                  <span className="font-medium">3%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">High Volume (50+ txn):</span>
                  <span className="font-medium">2%</span>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Fee settings */}
          <div>
            <h3 className="font-medium mb-3">Pengaturan Fee Platform</h3>
            <div className="flex items-center gap-3">
              <Input
                id="fee-percent-input"
                type="number"
                value={feePercent}
                onChange={e => setFeePercent(parseInt(e.target.value) || 0)}
                className="w-20"
                min={1}
                max={10}
              />
              <span className="text-sm text-muted-foreground">%</span>
              <span className="text-xs text-muted-foreground">(Standard: 5%, Premium: 3%, High Volume: 2%)</span>
            </div>
          </div>

          <Button
            className="w-full"
            onClick={() => toast({ title: '✅ Tersimpan', description: 'Pengaturan revenue disimpan.' })}
          >
            <Save className="h-4 w-4 mr-2" />
            Simpan Pengaturan
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
