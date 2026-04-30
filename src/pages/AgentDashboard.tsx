import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
    Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Shield, Clock, CheckCircle, DollarSign, Users, RefreshCw,
    ArrowRight, AlertTriangle, Eye, Loader2, Lock, Activity,
    TrendingUp, FileText, UserCheck, XCircle, Search,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useAdminData, AdminPaymentSession, AdminProfile, AdminAuditLog } from '@/hooks/useAdminData';
import { formatRupiah } from '@/lib/feeCalculator';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('id-ID', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
    awaiting_payment: { label: 'Menunggu Bayar', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    funded:           { label: 'Dana Masuk',     className: 'bg-blue-100 text-blue-800 border-blue-200' },
    delivered:        { label: 'Terkirim',        className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
    released:         { label: 'Dicairkan',       className: 'bg-green-100 text-green-800 border-green-200' },
    disputed:         { label: 'Sengketa',        className: 'bg-red-100 text-red-800 border-red-200' },
    cancelled:        { label: 'Dibatalkan',      className: 'bg-gray-100 text-gray-700 border-gray-200' },
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({ title, value, sub, icon: Icon, color }: {
    title: string; value: React.ReactNode; sub: string;
    icon: React.ElementType; color: string;
}) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <Icon className={`h-4 w-4 ${color}`} />
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
                <p className="text-xs text-muted-foreground mt-1">{sub}</p>
            </CardContent>
        </Card>
    );
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────
function OverviewTab({ stats, loading }: { stats: ReturnType<typeof useAdminData>['stats']; loading: boolean }) {
    if (loading || !stats) {
        return (
            <div className="flex items-center justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Row 1: Key numbers */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Total User"        value={stats.total_users}      sub="terdaftar"                          icon={Users}      color="text-violet-600" />
                <StatCard title="Total Sesi"        value={stats.total_sessions}   sub="semua status"                       icon={Activity}   color="text-blue-600" />
                <StatCard title="Volume Transaksi"  value={formatRupiah(stats.total_volume)} sub="funded + delivered + released" icon={TrendingUp}  color="text-emerald-600" />
                <StatCard title="Fee Platform"      value={formatRupiah(stats.total_platform_fees)} sub="dari sesi released"   icon={DollarSign} color="text-amber-600" />
            </div>

            {/* Row 2: Session status breakdown */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Status Sesi Pembayaran</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {Object.entries(STATUS_BADGE).map(([status, meta]) => (
                            <div key={status} className={`rounded-lg border p-3 text-center ${meta.className}`}>
                                <div className="text-2xl font-bold">{(stats as Record<string, number>)[status] ?? 0}</div>
                                <div className="text-xs mt-1">{meta.label}</div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Row 3: Activities & Bids */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Total Aktivitas"  value={stats.total_activities} sub="group activities"         icon={Users}      color="text-cyan-600" />
                <StatCard title="Aktivitas Aktif"  value={stats.open_activities}  sub="status open"             icon={CheckCircle} color="text-green-600" />
                <StatCard title="Total Bid"        value={stats.total_bids}       sub="semua bid"               icon={FileText}   color="text-indigo-600" />
                <StatCard title="Bid Pending"      value={stats.pending_bids}     sub="menunggu keputusan"      icon={Clock}      color="text-orange-600" />
            </div>
        </div>
    );
}

// ─── Tab: Escrow ──────────────────────────────────────────────────────────────
function EscrowTab({ sessions, loading, onRelease, onDispute }: {
    sessions: AdminPaymentSession[];
    loading: boolean;
    onRelease: (id: string) => Promise<void>;
    onDispute: (id: string) => Promise<void>;
}) {
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [processingId, setProcessingId] = useState<string | null>(null);

    const filtered = sessions.filter(s => {
        const matchSearch =
            s.unique_code.toLowerCase().includes(search.toLowerCase()) ||
            s.owner_name.toLowerCase().includes(search.toLowerCase()) ||
            s.bidder_name.toLowerCase().includes(search.toLowerCase()) ||
            s.subject.toLowerCase().includes(search.toLowerCase());
        const matchStatus = filterStatus === 'all' || s.status === filterStatus;
        return matchSearch && matchStatus;
    });

    const handleAction = async (id: string, action: 'release' | 'dispute') => {
        setProcessingId(id);
        try {
            if (action === 'release') await onRelease(id);
            else await onDispute(id);
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        id="escrow-search"
                        placeholder="Cari kode, nama, atau subject..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-9"
                    />
                </div>
                <select
                    id="escrow-filter-status"
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                    <option value="all">Semua Status</option>
                    {Object.entries(STATUS_BADGE).map(([val, meta]) => (
                        <option key={val} value={val}>{meta.label}</option>
                    ))}
                </select>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    <Eye className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Tidak ada sesi ditemukan</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filtered.map(s => {
                        const badge = STATUS_BADGE[s.status] ?? { label: s.status, className: 'bg-gray-100 text-gray-700' };
                        const isPending = processingId === s.id;
                        return (
                            <Card key={s.id} className="overflow-hidden">
                                <CardContent className="p-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0 space-y-2">
                                            {/* Header row */}
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Badge className={`text-xs border ${badge.className}`}>{badge.label}</Badge>
                                                <code className="text-xs font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                                                    {s.unique_code}
                                                </code>
                                                <span className="text-xs text-muted-foreground truncate">{s.subject}</span>
                                            </div>

                                            {/* Parties */}
                                            <div className="flex items-center gap-2 text-sm">
                                                <span className="font-medium">{s.bidder_name}</span>
                                                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                                <span className="font-medium">{s.owner_name}</span>
                                            </div>

                                            {/* Amounts */}
                                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                                <span>Nominal: <span className="font-semibold text-foreground">{formatRupiah(s.amount)}</span></span>
                                                <span>Fee: <span className="font-medium">{formatRupiah(s.platform_fee)}</span></span>
                                                {s.final_amount && (
                                                    <span>Cair: <span className="font-semibold text-green-600">{formatRupiah(s.final_amount)}</span></span>
                                                )}
                                                <span>{formatDate(s.created_at)}</span>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        {(s.status === 'funded' || s.status === 'delivered') && (
                                            <div className="flex flex-col gap-2 shrink-0">
                                                <Button
                                                    id={`release-btn-${s.id}`}
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700 text-white text-xs"
                                                    disabled={isPending}
                                                    onClick={() => handleAction(s.id, 'release')}
                                                >
                                                    {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                                                    <span className="ml-1">Cairkan</span>
                                                </Button>
                                                <Button
                                                    id={`dispute-btn-${s.id}`}
                                                    size="sm"
                                                    variant="outline"
                                                    className="border-red-200 text-red-600 hover:bg-red-50 text-xs"
                                                    disabled={isPending}
                                                    onClick={() => handleAction(s.id, 'dispute')}
                                                >
                                                    <XCircle className="h-3 w-3 mr-1" />
                                                    Sengketa
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <p className="text-xs text-muted-foreground text-right">
                Menampilkan {filtered.length} dari {sessions.length} sesi
            </p>
        </div>
    );
}

// ─── Tab: Users ───────────────────────────────────────────────────────────────
function UsersTab({ users, loading }: { users: AdminProfile[]; loading: boolean }) {
    const [search, setSearch] = useState('');

    const filtered = users.filter(u =>
        (u.full_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (u.username ?? '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-4">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    id="users-search"
                    placeholder="Cari nama atau username..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-9"
                />
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : (
                <div className="space-y-2">
                    {filtered.map(u => (
                        <Card key={u.user_id}>
                            <CardContent className="p-4 flex items-center gap-4">
                                {/* Avatar placeholder */}
                                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                    <span className="text-sm font-bold text-primary">
                                        {(u.full_name ?? u.username ?? '?')[0].toUpperCase()}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-medium text-sm">{u.full_name ?? '-'}</span>
                                        {u.username && (
                                            <span className="text-xs text-muted-foreground">@{u.username}</span>
                                        )}
                                        {u.role === 'admin' && (
                                            <Badge className="bg-red-100 text-red-700 border-red-200 text-xs border">
                                                <Shield className="h-3 w-3 mr-1" />Admin
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                                        <span>Bergabung: {formatDate(u.created_at)}</span>
                                        {u.active_modes && (
                                            <span>Mode: {(u.active_modes as string[]).join(', ')}</span>
                                        )}
                                    </div>
                                </div>
                                <div className="shrink-0">
                                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    <p className="text-xs text-muted-foreground text-right">
                        {filtered.length} dari {users.length} user
                    </p>
                </div>
            )}
        </div>
    );
}

// ─── Tab: Audit Log ───────────────────────────────────────────────────────────
function AuditLogTab({ logs, loading }: { logs: AdminAuditLog[]; loading: boolean }) {
    const ACTION_COLOR: Record<string, string> = {
        release_escrow: 'text-green-600',
        mark_disputed:  'text-red-600',
        health_check:   'text-gray-400',
    };

    return (
        <div className="space-y-3">
            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : logs.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Belum ada aktivitas admin tercatat</p>
                </div>
            ) : (
                logs.map(log => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border bg-card text-sm">
                        <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className={`font-mono text-xs font-semibold ${ACTION_COLOR[log.action] ?? 'text-foreground'}`}>
                                    {log.action}
                                </span>
                                {log.target_type && (
                                    <span className="text-xs text-muted-foreground">→ {log.target_type}</span>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">{formatDate(log.created_at)}</p>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

export default function AgentDashboard() {
    const { user, loading: authLoading } = useAuth();
    const { isAdmin, isChecking } = useIsAdmin();
    const {
        stats, sessions, users, auditLog,
        loadingStats, loadingSessions, loadingUsers, loadingAuditLog,
        releaseEscrow, markDisputed, refreshAll,
    } = useAdminData();

    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await refreshAll();
        setIsRefreshing(false);
    };

    // ── Guards ─────────────────────────────────────────────────────────────────
    if (authLoading || isChecking) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    if (!isAdmin) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <Card className="w-full max-w-md text-center shadow-lg">
                    <CardHeader className="pt-8 pb-4">
                        <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
                            <Lock className="h-8 w-8 text-destructive" />
                        </div>
                        <CardTitle>Akses Ditolak</CardTitle>
                        <CardDescription>
                            Kamu tidak memiliki akses admin. Hubungi superadmin jika ini keliru.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    // ── Admin view ──────────────────────────────────────────────────────────────
    const fundedCount  = sessions.filter(s => s.status === 'funded' || s.status === 'delivered').length;
    const disputedCount = sessions.filter(s => s.status === 'disputed').length;

    return (
        <div className="min-h-screen bg-background">
            {/* Top bar */}
            <div className="border-b bg-card sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center">
                            <Shield className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold leading-tight">Admin Dashboard</h1>
                            <p className="text-xs text-muted-foreground">Symbiote Platform</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {fundedCount > 0 && (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200 border text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {fundedCount} perlu dicairkan
                            </Badge>
                        )}
                        {disputedCount > 0 && (
                            <Badge className="bg-red-100 text-red-800 border-red-200 border text-xs">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                {disputedCount} sengketa
                            </Badge>
                        )}
                        <Button
                            id="admin-refresh-btn"
                            variant="outline"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                        >
                            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-7xl mx-auto px-6 py-6">
                <Tabs defaultValue="overview" id="admin-tabs">
                    <TabsList className="mb-6">
                        <TabsTrigger value="overview" id="tab-overview">
                            <TrendingUp className="h-4 w-4 mr-2" />
                            Overview
                        </TabsTrigger>
                        <TabsTrigger value="escrow" id="tab-escrow">
                            <DollarSign className="h-4 w-4 mr-2" />
                            Escrow
                            {fundedCount > 0 && (
                                <span className="ml-2 bg-amber-500 text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                                    {fundedCount}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="users" id="tab-users">
                            <Users className="h-4 w-4 mr-2" />
                            Users ({users.length})
                        </TabsTrigger>
                        <TabsTrigger value="audit" id="tab-audit">
                            <FileText className="h-4 w-4 mr-2" />
                            Audit Log
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview">
                        <OverviewTab stats={stats} loading={loadingStats} />
                    </TabsContent>

                    <TabsContent value="escrow">
                        <EscrowTab
                            sessions={sessions}
                            loading={loadingSessions}
                            onRelease={releaseEscrow}
                            onDispute={markDisputed}
                        />
                    </TabsContent>

                    <TabsContent value="users">
                        <UsersTab users={users} loading={loadingUsers} />
                    </TabsContent>

                    <TabsContent value="audit">
                        <AuditLogTab logs={auditLog} loading={loadingAuditLog} />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
