import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Wallet, CreditCard, TrendingUp, TrendingDown, Clock, CheckCircle,
  ArrowUpRight, ArrowDownRight, RefreshCw, History, Search,
  AlertTriangle, Loader2, ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePaymentSessions, PaymentSession } from '@/hooks/usePaymentSessions';
import { formatRupiah } from '@/lib/feeCalculator';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('id-ID', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

const STATUS_COLOR: Record<string, string> = {
  awaiting_payment: 'bg-yellow-100 text-yellow-800',
  funded:           'bg-blue-100 text-blue-800',
  delivered:        'bg-purple-100 text-purple-800',
  released:         'bg-green-100 text-green-800',
  disputed:         'bg-red-100 text-red-800',
  cancelled:        'bg-gray-100 text-gray-800',
};

const STATUS_LABEL: Record<string, string> = {
  awaiting_payment: 'Menunggu Pembayaran',
  funded:           'Dana Masuk',
  delivered:        'Layanan Selesai',
  released:         'Dibayar',
  disputed:         'Sengketa',
  cancelled:        'Dibatalkan',
};

// ── Session Card ─────────────────────────────────────────────────────────────

function SessionCard({
  session,
  userId,
  onPay,
  onDeliver,
  onConfirm,
}: {
  session: PaymentSession;
  userId: string;
  onPay: (id: string) => void;
  onDeliver: (id: string) => void;
  onConfirm: (id: string) => void;
}) {
  const isOwner   = session.owner_id === userId;   // helper / penyedia jasa
  const isBidder  = session.bidder_id === userId;  // requester / pembayar
  const isPending = session.status === 'awaiting_payment';
  const isFunded  = session.status === 'funded';
  const isDelivered = session.status === 'delivered';

  return (
    <Card className={`border-l-4 ${
      session.status === 'released' ? 'border-l-green-500' :
      session.status === 'funded'   ? 'border-l-blue-500'  :
      session.status === 'delivered'? 'border-l-purple-500':
      'border-l-yellow-500'
    }`}>
      <CardContent className="pt-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold">{session.subject}</p>
            <p className="text-xs text-muted-foreground font-mono">{session.unique_code}</p>
          </div>
          <Badge className={STATUS_COLOR[session.status]}>
            {STATUS_LABEL[session.status]}
          </Badge>
        </div>

        {/* Parties */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-muted-foreground">Helper: </span>
            <span className="font-medium">{session.owner_name}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Requester: </span>
            <span className="font-medium">{session.bidder_name}</span>
          </div>
        </div>

        {/* Amount */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Jumlah</span>
          <span className="font-bold">{formatRupiah(session.amount)}</span>
        </div>
        {session.platform_fee > 0 && (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Platform fee</span>
            <span>-{formatRupiah(session.platform_fee)}</span>
          </div>
        )}
        {session.final_amount != null && (
          <div className="flex justify-between text-sm font-semibold text-green-700">
            <span>Helper terima</span>
            <span>{formatRupiah(session.final_amount)}</span>
          </div>
        )}

        <Separator />

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          {/* Bidder/Requester: bayar invoice */}
          {isBidder && isPending && (
            <Button size="sm" onClick={() => onPay(session.id)}>
              <CreditCard className="h-3.5 w-3.5 mr-1" />
              Bayar via Xendit
            </Button>
          )}

          {/* Owner/Helper: tandai selesai saat funded */}
          {isOwner && isFunded && (
            <Button size="sm" variant="outline" onClick={() => onDeliver(session.id)}>
              <CheckCircle className="h-3.5 w-3.5 mr-1" />
              Tandai Selesai
            </Button>
          )}

          {/* Bidder/Requester: konfirmasi terima layanan */}
          {isBidder && isDelivered && (
            <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => onConfirm(session.id)}>
              <CheckCircle className="h-3.5 w-3.5 mr-1" />
              Konfirmasi Terima
            </Button>
          )}

          {/* Link invoice Xendit kalau ada */}
          {session.xendit_invoice_url && isPending && (
            <Button size="sm" variant="ghost" asChild>
              <a href={session.xendit_invoice_url} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5 mr-1" />
                Lihat Invoice
              </a>
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">{fmtDate(session.created_at)}</p>
      </CardContent>
    </Card>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function PersonalPaymentDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    sessions, pendingSessions, completedSessions, loading,
    createXenditInvoice, markDelivered, confirmReceived, refetch,
  } = usePaymentSessions();

  const [activeTab, setActiveTab]       = useState('overview');
  const [searchTerm, setSearchTerm]     = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Xendit email dialog
  const [payDialogOpen, setPayDialogOpen]     = useState(false);
  const [payingSessionId, setPayingSessionId] = useState<string | null>(null);
  const [payerEmail, setPayerEmail]           = useState(user?.email ?? '');
  const [payingLoading, setPayingLoading]     = useState(false);

  // ── Derived stats ───────────────────────────────────────────────────────────
  const totalIncome = completedSessions
    .filter(s => s.owner_id === user?.id && s.status === 'released')
    .reduce((sum, s) => sum + (s.final_amount ?? s.amount), 0);

  const totalSpending = completedSessions
    .filter(s => s.bidder_id === user?.id && s.status === 'released')
    .reduce((sum, s) => sum + s.amount, 0);

  const pendingAmount = pendingSessions
    .reduce((sum, s) => sum + s.amount, 0);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const openPayDialog = (sessionId: string) => {
    setPayingSessionId(sessionId);
    setPayerEmail(user?.email ?? '');
    setPayDialogOpen(true);
  };

  const handlePayInvoice = async () => {
    if (!payingSessionId || !payerEmail) return;
    try {
      setPayingLoading(true);
      await createXenditInvoice(payingSessionId, payerEmail);
      setPayDialogOpen(false);
    } catch (err) {
      toast({ title: 'Gagal membuat invoice', variant: 'destructive' });
    } finally {
      setPayingLoading(false);
    }
  };

  const handleDeliver = async (id: string) => {
    try { await markDelivered(id); }
    catch { toast({ title: 'Gagal update status', variant: 'destructive' }); }
  };

  const handleConfirm = async (id: string) => {
    try { await confirmReceived(id); }
    catch { toast({ title: 'Gagal konfirmasi', variant: 'destructive' }); }
  };

  // ── Filtered history ────────────────────────────────────────────────────────
  const filteredHistory = completedSessions.filter(s => {
    const matchSearch =
      s.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.unique_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = filterStatus === 'all' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Wallet className="h-6 w-6 mr-2 text-blue-600" />
            Dasbor Pembayaran
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Kelola pembayaran escrow dan riwayat transaksimu
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>

      {/* Test mode banner */}
      <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
        <span>
          <strong>Mode Test Xendit</strong> — Pembayaran menggunakan sandbox. Gunakan kartu/akun test Xendit.
        </span>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Ringkasan</TabsTrigger>
          <TabsTrigger value="pending">
            Pending {pendingSessions.length > 0 && `(${pendingSessions.length})`}
          </TabsTrigger>
          <TabsTrigger value="history">Riwayat</TabsTrigger>
        </TabsList>

        {/* ── Overview ──────────────────────────────────────────────────────── */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Pemasukan</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-600">{formatRupiah(totalIncome)}</p>
                <p className="text-xs text-muted-foreground">Dari layanan yang selesai</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Pengeluaran</CardTitle>
                <TrendingDown className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-red-600">{formatRupiah(totalSpending)}</p>
                <p className="text-xs text-muted-foreground">Pembayaran ke helper</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                <Clock className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-yellow-600">{formatRupiah(pendingAmount)}</p>
                <p className="text-xs text-muted-foreground">{pendingSessions.length} transaksi aktif</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent pending */}
          {pendingSessions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Transaksi Aktif</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingSessions.slice(0, 3).map(s => (
                  <SessionCard
                    key={s.id} session={s} userId={user?.id ?? ''}
                    onPay={openPayDialog} onDeliver={handleDeliver} onConfirm={handleConfirm}
                  />
                ))}
                {pendingSessions.length > 3 && (
                  <Button variant="ghost" className="w-full" onClick={() => setActiveTab('pending')}>
                    Lihat semua ({pendingSessions.length})
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {sessions.length === 0 && !loading && (
            <div className="text-center py-12 text-muted-foreground">
              <Wallet className="h-12 w-12 mx-auto mb-4 opacity-40" />
              <p>Belum ada transaksi. Mulai dengan menerima atau membuat deal!</p>
            </div>
          )}
        </TabsContent>

        {/* ── Pending ───────────────────────────────────────────────────────── */}
        <TabsContent value="pending" className="space-y-4">
          {loading && (
            <div className="text-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            </div>
          )}
          {!loading && pendingSessions.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-40" />
              <p>Tidak ada transaksi pending</p>
            </div>
          )}
          {pendingSessions.map(s => (
            <SessionCard
              key={s.id} session={s} userId={user?.id ?? ''}
              onPay={openPayDialog} onDeliver={handleDeliver} onConfirm={handleConfirm}
            />
          ))}
        </TabsContent>

        {/* ── History ───────────────────────────────────────────────────────── */}
        <TabsContent value="history" className="space-y-4">
          {/* Filters */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Cari subjek atau kode unik..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="released">Selesai</SelectItem>
                <SelectItem value="cancelled">Dibatalkan</SelectItem>
                <SelectItem value="disputed">Sengketa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading && (
            <div className="text-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            </div>
          )}

          {!loading && filteredHistory.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <History className="h-12 w-12 mx-auto mb-4 opacity-40" />
              <p>Belum ada riwayat transaksi</p>
            </div>
          )}

          {filteredHistory.map(s => {
            const isPayee = s.owner_id === user?.id;
            return (
              <div key={s.id} className={`p-4 border-2 rounded-lg ${
                s.status === 'released'
                  ? 'border-green-200 bg-green-50/40'
                  : 'border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {isPayee
                      ? <ArrowUpRight className="h-4 w-4 text-green-600" />
                      : <ArrowDownRight className="h-4 w-4 text-red-600" />}
                    <span className="font-medium">{s.subject}</span>
                  </div>
                  <Badge className={STATUS_COLOR[s.status]}>{STATUS_LABEL[s.status]}</Badge>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs">Kode</p>
                    <p className="font-mono text-xs">{s.unique_code}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">{isPayee ? 'Dari' : 'Ke'}</p>
                    <p className="font-medium text-xs">{isPayee ? s.bidder_name : s.owner_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Jumlah</p>
                    <p className={`font-bold text-sm ${isPayee ? 'text-green-600' : 'text-red-600'}`}>
                      {isPayee ? '+' : '-'}
                      {formatRupiah(isPayee ? (s.final_amount ?? s.amount) : s.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Tanggal</p>
                    <p className="text-xs">{fmtDate(s.released_at ?? s.created_at)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </TabsContent>
      </Tabs>

      {/* ── Xendit Pay Dialog ──────────────────────────────────────────────── */}
      <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bayar via Xendit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Masukkan email kamu untuk menerima link pembayaran Xendit.
            </p>
            <div>
              <Label htmlFor="payer-email">Email</Label>
              <Input
                id="payer-email"
                type="email"
                value={payerEmail}
                onChange={e => setPayerEmail(e.target.value)}
                placeholder="email@kamu.com"
              />
            </div>
            {payingSessionId && (() => {
              const s = sessions.find(x => x.id === payingSessionId);
              return s ? (
                <div className="p-3 bg-muted rounded-lg text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Jumlah</span>
                    <span className="font-bold">{formatRupiah(s.amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Untuk</span>
                    <span>{s.subject}</span>
                  </div>
                </div>
              ) : null;
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialogOpen(false)}>Batal</Button>
            <Button onClick={handlePayInvoice} disabled={payingLoading || !payerEmail}>
              {payingLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Buat Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}