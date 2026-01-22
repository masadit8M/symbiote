import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Shield,
    Clock,
    CheckCircle,
    DollarSign,
    Users,
    RefreshCw,
    Search,
    ArrowRight,
    AlertTriangle,
    Eye
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PlatformNotification {
    id: string;
    type: string;
    transactionId: string;
    message: string;
    uniqueCode: string;
    payerName: string;
    payeeName: string;
    amount: number;
    platformFee: number;
    finalAmount: number;
    status: 'pending_review' | 'released' | 'disputed';
    createdAt: string;
    processedAt?: string;
}

export default function AgentDashboard() {
    const { toast } = useToast();
    const [notifications, setNotifications] = useState<PlatformNotification[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('pending');
    const [agentCode, setAgentCode] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    // Simple agent authentication (in production, use proper auth)
    const AGENT_ACCESS_CODE = 'SYMBIOTE2024';

    useEffect(() => {
        if (isAuthenticated) {
            loadNotifications();
        }
    }, [isAuthenticated]);

    const loadNotifications = () => {
        const stored = JSON.parse(localStorage.getItem('platformNotifications') || '[]');
        setNotifications(stored);
    };

    const handleAgentLogin = () => {
        if (agentCode === AGENT_ACCESS_CODE) {
            setIsAuthenticated(true);
            toast({ title: '✓ Access Granted', description: 'Welcome to Agent Dashboard' });
        } else {
            toast({ title: 'Access Denied', description: 'Invalid access code', variant: 'destructive' });
        }
    };

    const handleMarkAsReleased = (notificationId: string) => {
        const updated = notifications.map(n => {
            if (n.id === notificationId) {
                return { ...n, status: 'released' as const, processedAt: new Date().toISOString() };
            }
            return n;
        });
        setNotifications(updated);
        localStorage.setItem('platformNotifications', JSON.stringify(updated));

        const notification = updated.find(n => n.id === notificationId);
        toast({
            title: '💰 Funds Released',
            description: `${formatRupiah(notification?.finalAmount || 0)} released to ${notification?.payeeName}`
        });
    };

    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const pendingNotifications = notifications.filter(n => n.status === 'pending_review');
    const releasedNotifications = notifications.filter(n => n.status === 'released');
    const filteredNotifications = (activeTab === 'pending' ? pendingNotifications : releasedNotifications)
        .filter(n =>
            n.uniqueCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.payerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.payeeName.toLowerCase().includes(searchTerm.toLowerCase())
        );

    const totalPendingAmount = pendingNotifications.reduce((sum, n) => sum + n.finalAmount, 0);
    const totalPlatformFees = notifications.reduce((sum, n) => sum + n.platformFee, 0);

    // Agent login screen
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                            <Shield className="h-8 w-8 text-primary" />
                        </div>
                        <CardTitle>Agent Access</CardTitle>
                        <CardDescription>
                            Enter your access code to continue
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            type="password"
                            placeholder="Access Code"
                            value={agentCode}
                            onChange={(e) => setAgentCode(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAgentLogin()}
                        />
                        <Button className="w-full" onClick={handleAgentLogin}>
                            <Shield className="h-4 w-4 mr-2" />
                            Verify Access
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <Shield className="h-8 w-8 text-primary" />
                            Agent Dashboard
                        </h1>
                        <p className="text-muted-foreground">
                            Manage escrow releases and platform transactions
                        </p>
                    </div>
                    <Button onClick={loadNotifications}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                    </Button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Pending Releases</CardTitle>
                            <Clock className="h-4 w-4 text-yellow-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-yellow-600">{pendingNotifications.length}</div>
                            <p className="text-xs text-muted-foreground">
                                {formatRupiah(totalPendingAmount)} to release
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Completed</CardTitle>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-600">{releasedNotifications.length}</div>
                            <p className="text-xs text-muted-foreground">Transactions released</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Platform Fees</CardTitle>
                            <DollarSign className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-600">{formatRupiah(totalPlatformFees)}</div>
                            <p className="text-xs text-muted-foreground">5% from transactions</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
                            <Users className="h-4 w-4 text-purple-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-purple-600">{notifications.length}</div>
                            <p className="text-xs text-muted-foreground">All time</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Transactions List */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>Escrow Transactions</CardTitle>
                                <CardDescription>
                                    Review and release funds to service providers
                                </CardDescription>
                            </div>
                            <div className="w-64">
                                <Input
                                    placeholder="Search by code or name..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full"
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Tabs value={activeTab} onValueChange={setActiveTab}>
                            <TabsList className="mb-4">
                                <TabsTrigger value="pending" className="gap-2">
                                    <Clock className="h-4 w-4" />
                                    Pending ({pendingNotifications.length})
                                </TabsTrigger>
                                <TabsTrigger value="released" className="gap-2">
                                    <CheckCircle className="h-4 w-4" />
                                    Released ({releasedNotifications.length})
                                </TabsTrigger>
                            </TabsList>

                            <div className="space-y-4">
                                {filteredNotifications.length === 0 ? (
                                    <div className="text-center py-12 text-muted-foreground">
                                        <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                        <p>No transactions found</p>
                                    </div>
                                ) : (
                                    filteredNotifications.map((notification) => (
                                        <div
                                            key={notification.id}
                                            className={`p-4 border-2 rounded-lg ${notification.status === 'pending_review'
                                                    ? 'bg-yellow-50 border-yellow-200'
                                                    : 'bg-green-50 border-green-200'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    {/* Header */}
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <Badge className={
                                                            notification.status === 'pending_review'
                                                                ? 'bg-yellow-100 text-yellow-800'
                                                                : 'bg-green-100 text-green-800'
                                                        }>
                                                            {notification.status === 'pending_review' ? 'Pending Review' : 'Released'}
                                                        </Badge>
                                                        <span className="font-mono text-sm font-medium text-blue-600">
                                                            {notification.uniqueCode}
                                                        </span>
                                                    </div>

                                                    {/* Transaction Details */}
                                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                                                        <div>
                                                            <div className="text-muted-foreground">Payer</div>
                                                            <div className="font-medium">{notification.payerName}</div>
                                                        </div>
                                                        <div className="flex items-center">
                                                            <ArrowRight className="h-4 w-4 text-muted-foreground mx-2" />
                                                        </div>
                                                        <div>
                                                            <div className="text-muted-foreground">Payee</div>
                                                            <div className="font-medium">{notification.payeeName}</div>
                                                        </div>
                                                        <div>
                                                            <div className="text-muted-foreground">Amount</div>
                                                            <div className="font-bold">{formatRupiah(notification.amount)}</div>
                                                        </div>
                                                        <div>
                                                            <div className="text-muted-foreground">To Release</div>
                                                            <div className="font-bold text-green-600">{formatRupiah(notification.finalAmount)}</div>
                                                        </div>
                                                    </div>

                                                    {/* Footer */}
                                                    <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                                                        <span>Fee: {formatRupiah(notification.platformFee)}</span>
                                                        <span>•</span>
                                                        <span>Created: {formatDate(notification.createdAt)}</span>
                                                        {notification.processedAt && (
                                                            <>
                                                                <span>•</span>
                                                                <span>Released: {formatDate(notification.processedAt)}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Action Button */}
                                                {notification.status === 'pending_review' && (
                                                    <Button
                                                        className="bg-green-600 hover:bg-green-700 ml-4"
                                                        onClick={() => handleMarkAsReleased(notification.id)}
                                                    >
                                                        <CheckCircle className="h-4 w-4 mr-2" />
                                                        Release Funds
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </Tabs>
                    </CardContent>
                </Card>

                {/* Instructions */}
                <Card className="border-blue-200 bg-blue-50">
                    <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5" />
                            <div className="text-sm">
                                <p className="font-medium text-blue-800 mb-1">Fund Release Instructions:</p>
                                <ol className="list-decimal list-inside text-blue-700 space-y-1">
                                    <li>Review the transaction details and verify with Midtrans escrow</li>
                                    <li>Manually transfer funds from Midtrans escrow to payee's bank account</li>
                                    <li>Click "Release Funds" to mark as completed</li>
                                    <li>Keep the platform fee (5%) in the escrow account</li>
                                </ol>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
