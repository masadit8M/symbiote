import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Wallet, 
  CreditCard, 
  TrendingUp, 
  TrendingDown,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Minus,
  DollarSign,
  History,
  BarChart3,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Download,
  Filter,
  Search,
  Calendar,
  Target,
  AlertTriangle,
  Info,
  Shield,
  Zap,
  Star,
  Crown
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { PaymentButton } from './PaymentButton';

interface PaymentTransaction {
  id: string;
  type: 'income' | 'expense' | 'deposit' | 'withdrawal' | 'refund';
  amount: number;
  description: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  category: string;
  created_at: string;
  processed_at?: string;
  reference_id?: string;
  payment_method?: string;
}

interface BalanceInfo {
  current_balance: number;
  available_balance: number;
  pending_balance: number;
  total_income: number;
  total_spending: number;
  monthly_income: number;
  monthly_spending: number;
  deposit_history: number;
  withdrawal_history: number;
}

interface PaymentStats {
  total_transactions: number;
  successful_transactions: number;
  failed_transactions: number;
  average_transaction: number;
  monthly_growth: number;
  top_categories: Array<{ name: string; amount: number; percentage: number }>;
}

export default function PersonalPaymentDashboard() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Data states
  const [balanceInfo, setBalanceInfo] = useState<BalanceInfo>({
    current_balance: 0,
    available_balance: 0,
    pending_balance: 0,
    total_income: 0,
    total_spending: 0,
    monthly_income: 0,
    monthly_spending: 0,
    deposit_history: 0,
    withdrawal_history: 0
  });

  const [paymentStats, setPaymentStats] = useState<PaymentStats>({
    total_transactions: 0,
    successful_transactions: 0,
    failed_transactions: 0,
    average_transaction: 0,
    monthly_growth: 0,
    top_categories: []
  });

  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PaymentTransaction[]>([]);
  const [localDeals, setLocalDeals] = useState<any[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [paySession, setPaySession] = useState<any | null>(null);
  const [payUniqueCode, setPayUniqueCode] = useState('');
  const [payMethod, setPayMethod] = useState('bank_transfer');

  // Form states
  const [depositForm, setDepositForm] = useState({
    amount: 0,
    payment_method: 'bank_transfer',
    description: ''
  });

  const [withdrawForm, setWithdrawForm] = useState({
    amount: 0,
    account_number: '',
    bank_name: '',
    description: ''
  });

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  // Allow deep-linking to a specific tab via URL hash
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash || '';
      if (hash.includes('payments-pending')) setActiveTab('pending');
      else if (hash.includes('payments-history')) setActiveTab('history');
      else if (hash.includes('payments-balance')) setActiveTab('balance');
      else if (hash.includes('payments-analytics')) setActiveTab('analytics');
      else if (hash.includes('payments-settings')) setActiveTab('settings');
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchBalanceInfo(),
        fetchPaymentStats(),
        fetchTransactions(),
        fetchPendingPayments()
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBalanceInfo = async () => {
    try {
      // Fetch user's payment transactions
      const { data: transactions } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`);

      if (transactions) {
        const income = transactions
          .filter(t => t.payee_id === user?.id && t.payment_status === 'paid')
          .reduce((sum, t) => sum + t.amount, 0);

        const spending = transactions
          .filter(t => t.payer_id === user?.id && t.payment_status === 'paid')
          .reduce((sum, t) => sum + t.total_amount, 0);

        const pending = transactions
          .filter(t => t.payment_status === 'pending')
          .reduce((sum, t) => sum + (t.payee_id === user?.id ? t.amount : t.total_amount), 0);

        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        const monthlyIncome = transactions
          .filter(t => {
            const date = new Date(t.created_at);
            return t.payee_id === user?.id && 
                   t.payment_status === 'paid' &&
                   date.getMonth() === currentMonth &&
                   date.getFullYear() === currentYear;
          })
          .reduce((sum, t) => sum + t.amount, 0);

        const monthlySpending = transactions
          .filter(t => {
            const date = new Date(t.created_at);
            return t.payer_id === user?.id && 
                   t.payment_status === 'paid' &&
                   date.getMonth() === currentMonth &&
                   date.getFullYear() === currentYear;
          })
          .reduce((sum, t) => sum + t.total_amount, 0);

        setBalanceInfo({
          current_balance: income - spending,
          available_balance: income - spending - pending,
          pending_balance: pending,
          total_income: income,
          total_spending: spending,
          monthly_income: monthlyIncome,
          monthly_spending: monthlySpending,
          deposit_history: income,
          withdrawal_history: spending
        });
      }
    } catch (error) {
      console.error('Error fetching balance info:', error);
    }
  };

  const fetchPaymentStats = async () => {
    try {
      const { data: transactions } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`);

      if (transactions) {
        const total = transactions.length;
        const successful = transactions.filter(t => t.payment_status === 'paid').length;
        const failed = transactions.filter(t => t.payment_status === 'failed').length;
        const totalAmount = transactions
          .filter(t => t.payment_status === 'paid')
          .reduce((sum, t) => sum + (t.payee_id === user?.id ? t.amount : t.total_amount), 0);

        // Calculate top categories
        const categoryMap = new Map<string, number>();
        transactions
          .filter(t => t.payment_status === 'paid')
          .forEach(t => {
            const category = t.service_type || 'other';
            const amount = t.payee_id === user?.id ? t.amount : t.total_amount;
            categoryMap.set(category, (categoryMap.get(category) || 0) + amount);
          });

        const topCategories = Array.from(categoryMap.entries())
          .map(([name, amount]) => ({
            name,
            amount,
            percentage: (amount / totalAmount) * 100
          }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 5);

        setPaymentStats({
          total_transactions: total,
          successful_transactions: successful,
          failed_transactions: failed,
          average_transaction: successful > 0 ? totalAmount / successful : 0,
          monthly_growth: 15, // Mock data - calculate based on previous month
          top_categories: topCategories
        });
      }
    } catch (error) {
      console.error('Error fetching payment stats:', error);
    }
  };

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedTransactions: PaymentTransaction[] = (data || []).map(t => ({
        id: t.id,
        type: t.payee_id === user?.id ? 'income' : 'expense',
        amount: t.payee_id === user?.id ? t.amount : t.total_amount,
        description: `Payment for ${t.service_type || 'service'}`,
        status: t.payment_status,
        category: t.service_type || 'other',
        created_at: t.created_at,
        processed_at: t.paid_at,
        reference_id: t.midtrans_order_id,
        payment_method: t.payment_method
      }));

      setTransactions(formattedTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const fetchPendingPayments = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`)
        .eq('payment_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedPending: PaymentTransaction[] = (data || []).map(t => ({
        id: t.id,
        type: t.payee_id === user?.id ? 'income' : 'expense',
        amount: t.payee_id === user?.id ? t.amount : t.total_amount,
        description: `Pending payment for ${t.service_type || 'service'}`,
        status: t.payment_status,
        category: t.service_type || 'other',
        created_at: t.created_at,
        reference_id: t.midtrans_order_id,
        payment_method: t.payment_method
      }));

      // Merge lightweight local pending payment sessions (created on bid acceptance)
      const localSessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
      const localPending: PaymentTransaction[] = (Array.isArray(localSessions) ? localSessions : [])
        .filter((s: any) => s?.status === 'awaiting_payment' && (s?.ownerId === user?.id || s?.bidderId === user?.id))
        .map((s: any) => ({
          id: s.id || `ls_${s.uniqueCode}`,
          type: s.ownerId === user?.id ? 'income' : 'expense',
          amount: s.ownerId === user?.id ? s.amount : Math.round(s.amount * 1.05),
          description: `Pending payment for negotiation ${s.uniqueCode}`,
          status: 'pending',
          category: 'negotiation',
          created_at: s.created_at || new Date().toISOString(),
          reference_id: s.uniqueCode,
          payment_method: 'midtrans'
        }));

      setPendingPayments([...formattedPending, ...localPending]);

      // Keep full local sessions for rich cards
      const allLocalSessions = Array.isArray(localSessions) ? localSessions : [];
      const sessionsForUser = allLocalSessions.filter((s: any) => (s.ownerId === user?.id || s.bidderId === user?.id) && s.status !== 'released');
      setLocalDeals(sessionsForUser);
    } catch (error) {
      console.error('Error fetching pending payments:', error);
    }
  };

  // Helpers for local session lifecycle
  const updateLocalSession = (sessionId: string, updater: (s: any) => any) => {
    const sessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
    const next = (Array.isArray(sessions) ? sessions : []).map((s: any) => (s.id === sessionId ? updater(s) : s));
    localStorage.setItem('paymentSessions', JSON.stringify(next));
    setLocalDeals(next.filter((s: any) => (s.ownerId === user?.id || s.bidderId === user?.id) && s.status !== 'released'));
  };

  const handleTopUpEscrow = (sessionId: string) => {
    // Open payment modal rather than immediate funding
    const selected = localDeals.find((s) => s.id === sessionId);
    if (!selected) return;
    setPaySession(selected);
    setPayUniqueCode(selected.uniqueCode || '');
    setPayMethod('bank_transfer');
    setPayOpen(true);
  };

  const handleMarkCompleteLocal = (sessionId: string) => {
    const sessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
    const next = (Array.isArray(sessions) ? sessions : []).map((s: any) => {
      if (s.id !== sessionId) return s;
      const isOwner = s.ownerId === user?.id;
      const isBidder = s.bidderId === user?.id;
      const completedByOwner = isOwner ? true : s.completedByOwner || false;
      const completedByBidder = isBidder ? true : s.completedByBidder || false;
      let status = s.status;
      let released_at = s.released_at;
      if (s.status === 'funded' && completedByOwner && completedByBidder) {
        status = 'released';
        released_at = new Date().toISOString();
        toast({ title: 'Payment Released', description: `Funds released to ${s.ownerName}` });
      } else {
        toast({ title: 'Completion Recorded', description: 'Waiting for the other party to complete.' });
      }
      return { ...s, completedByOwner, completedByBidder, status, released_at };
    });
    localStorage.setItem('paymentSessions', JSON.stringify(next));
    setLocalDeals(next.filter((s: any) => (s.ownerId === user?.id || s.bidderId === user?.id) && s.status !== 'released'));
  };

  const copyToClipboard = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast({ title: 'Copied', description: 'Unique code copied to clipboard' }); } catch {}
  };

  const handleDeposit = async () => {
    try {
      setLoading(true);
      
      // Create deposit transaction
      const { error } = await supabase
        .from('payment_transactions')
        .insert([{
          payer_id: user?.id,
          payee_id: user?.id, // Self-payment for deposit
          amount: depositForm.amount,
          platform_fee: 0,
          total_amount: depositForm.amount,
          payment_status: 'pending',
          service_type: 'deposit',
          payment_method: depositForm.payment_method,
          midtrans_order_id: `deposit_${Date.now()}`,
          created_at: new Date().toISOString()
        }]);

      if (error) throw error;

      toast({
        title: "Deposit Initiated",
        description: `Deposit of ${formatRupiah(depositForm.amount)} has been initiated.`
      });

      setShowDepositModal(false);
      setDepositForm({ amount: 0, payment_method: 'bank_transfer', description: '' });
      fetchDashboardData();
    } catch (error) {
      console.error('Error processing deposit:', error);
      toast({
        title: "Error",
        description: "Failed to process deposit",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    try {
      setLoading(true);
      
      if (withdrawForm.amount > balanceInfo.available_balance) {
        toast({
          title: "Insufficient Balance",
          description: "You don't have enough available balance for this withdrawal.",
          variant: "destructive"
        });
        return;
      }

      // Create withdrawal transaction
      const { error } = await supabase
        .from('payment_transactions')
        .insert([{
          payer_id: user?.id,
          payee_id: user?.id, // Self-payment for withdrawal
          amount: withdrawForm.amount,
          platform_fee: 0,
          total_amount: withdrawForm.amount,
          payment_status: 'pending',
          service_type: 'withdrawal',
          payment_method: 'bank_transfer',
          midtrans_order_id: `withdrawal_${Date.now()}`,
          created_at: new Date().toISOString()
        }]);

      if (error) throw error;

      toast({
        title: "Withdrawal Requested",
        description: `Withdrawal of ${formatRupiah(withdrawForm.amount)} has been requested.`
      });

      setShowWithdrawModal(false);
      setWithdrawForm({ amount: 0, account_number: '', bank_name: '', description: '' });
      fetchDashboardData();
    } catch (error) {
      console.error('Error processing withdrawal:', error);
      toast({
        title: "Error",
        description: "Failed to process withdrawal",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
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

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'income': return <ArrowUpRight className="h-4 w-4 text-green-600" />;
      case 'expense': return <ArrowDownRight className="h-4 w-4 text-red-600" />;
      case 'deposit': return <Plus className="h-4 w-4 text-blue-600" />;
      case 'withdrawal': return <Minus className="h-4 w-4 text-orange-600" />;
      case 'refund': return <RefreshCw className="h-4 w-4 text-purple-600" />;
      default: return <DollarSign className="h-4 w-4 text-gray-600" />;
    }
  };

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         t.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Wallet className="h-6 w-6 mr-2 text-blue-600" />
            Personal Payment Dashboard
          </h2>
          <p className="text-muted-foreground">
            Manage your payments, balance, and financial activities
          </p>
        </div>
        <Button onClick={fetchDashboardData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Balance Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Current Balance</CardTitle>
                <Wallet className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(balanceInfo.current_balance)}</div>
                <p className="text-xs text-muted-foreground">
                  Available: {formatRupiah(balanceInfo.available_balance)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{formatRupiah(balanceInfo.total_income)}</div>
                <p className="text-xs text-muted-foreground">
                  This month: {formatRupiah(balanceInfo.monthly_income)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Spending</CardTitle>
                <TrendingDown className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{formatRupiah(balanceInfo.total_spending)}</div>
                <p className="text-xs text-muted-foreground">
                  This month: {formatRupiah(balanceInfo.monthly_spending)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button 
                  onClick={() => setShowDepositModal(true)}
                  className="h-20 flex flex-col items-center justify-center"
                >
                  <Plus className="h-6 w-6 mb-2" />
                  <span>Add Funds</span>
                </Button>
                <Button 
                  onClick={() => setShowWithdrawModal(true)}
                  variant="outline"
                  className="h-20 flex flex-col items-center justify-center"
                >
                  <Minus className="h-6 w-6 mb-2" />
                  <span>Withdraw</span>
                </Button>
                <Button 
                  variant="outline"
                  className="h-20 flex flex-col items-center justify-center"
                >
                  <Download className="h-6 w-6 mb-2" />
                  <span>Export Data</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      {getTypeIcon(transaction.type)}
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(transaction.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${
                        transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'income' ? '+' : '-'}{formatRupiah(transaction.amount)}
                      </p>
                      <Badge className={getStatusColor(transaction.status)}>
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Balance Tab */}
        <TabsContent value="balance" className="space-y-6">
          {/* Balance Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Balance Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span>Current Balance</span>
                  <span className="font-medium">{formatRupiah(balanceInfo.current_balance)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Available Balance</span>
                  <span className="font-medium text-green-600">{formatRupiah(balanceInfo.available_balance)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pending Balance</span>
                  <span className="font-medium text-yellow-600">{formatRupiah(balanceInfo.pending_balance)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatRupiah(balanceInfo.current_balance)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Balance Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  onClick={() => setShowDepositModal(true)}
                  className="w-full"
                  size="lg"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Funds
                </Button>
                <Button 
                  onClick={() => setShowWithdrawModal(true)}
                  variant="outline"
                  className="w-full"
                  size="lg"
                >
                  <Minus className="h-4 w-4 mr-2" />
                  Withdraw Funds
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Deposit/Withdrawal History */}
          <Card>
            <CardHeader>
              <CardTitle>Fund Movement History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transactions
                  .filter(t => t.type === 'deposit' || t.type === 'withdrawal')
                  .slice(0, 10)
                  .map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getTypeIcon(transaction.type)}
                        <div>
                          <p className="font-medium">
                            {transaction.type === 'deposit' ? 'Deposit' : 'Withdrawal'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(transaction.created_at)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-medium ${
                          transaction.type === 'deposit' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.type === 'deposit' ? '+' : '-'}{formatRupiah(transaction.amount)}
                        </p>
                        <Badge className={getStatusColor(transaction.status)}>
                          {transaction.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          {/* Search and Filter */}
          <Card>
            <CardContent className="p-4">
              <div className="flex space-x-4">
                <div className="flex-1">
                  <Input
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Transaction List */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      {getTypeIcon(transaction.type)}
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(transaction.created_at)} • {transaction.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${
                        transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'income' ? '+' : '-'}{formatRupiah(transaction.amount)}
                      </p>
                      <Badge className={getStatusColor(transaction.status)}>
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pending Tab (simplified flow cards) */}
        <TabsContent value="pending" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Transactions</CardTitle>
              <CardDescription>
                Manage escrow funding and completion using the unique code
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {localDeals.length === 0 && pendingPayments.length === 0 && (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-muted-foreground">No pending transactions</p>
                  </div>
                )}

                {/* Local session rich cards (negotiation-based) */}
                {localDeals.map((s) => (
                  <div key={s.id} className="border rounded-lg p-4 bg-yellow-50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium">Deal with {s.bidderName}</div>
                      <Badge className="bg-yellow-200 text-yellow-800 capitalize">{s.status.replace('_', ' ')}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mb-2">Accepted on {formatDate(s.created_at)}</div>
                    <div className="mb-3">
                      <div className="font-medium">{s.subject || 'Negotiation'}</div>
                      <div className="text-sm">{s.description || ''}</div>
                    </div>
                    <div className="text-sm mb-2">
                      <div>Amount: <span className="font-medium">{formatRupiah(s.amount)}</span> / {s.priceType}</div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded p-2 flex items-center justify-between">
                      <div>
                        <div className="text-xs text-muted-foreground">Unique Code</div>
                        <div className="font-mono text-blue-800">{s.uniqueCode}</div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => copyToClipboard(s.uniqueCode)}>Copy</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-3">
                      {/* Only the bidder can pay to escrow */}
                      {s.status === 'awaiting_payment' && s.bidderId === user?.id && (
                        <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleTopUpEscrow(s.id)}>
                          $ Pay via Escrow
                        </Button>
                      )}

                      {/* Owner sees waiting message while bidder funds the escrow */}
                      {s.status === 'awaiting_payment' && s.ownerId === user?.id && (
                        <div className="text-sm text-muted-foreground self-center">Waiting for bidder to pay to escrow…</div>
                      )}

                      {/* After funded, both parties can complete */}
                      {s.status === 'funded' && (
                        <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => handleMarkCompleteLocal(s.id)}>
                          Mark Complete
                        </Button>
                      )}
                      {s.status === 'funded' && (
                        <div className="text-xs text-muted-foreground self-center">
                          { (s.ownerId === user?.id ? s.completedByOwner : s.completedByBidder)
                            ? 'Your completion is recorded. Waiting for the other party.'
                            : 'Both users must click Complete. Funds release automatically.' }
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* DB pending list (fallback/legacy) */}
                {pendingPayments.length > 0 && (
                  <div className="space-y-3">
                    {pendingPayments.map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Clock className="h-5 w-5 text-yellow-600" />
                          <div>
                            <p className="font-medium">{payment.description}</p>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(payment.created_at)} • {payment.category}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-medium ${payment.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                            {payment.type === 'income' ? '+' : '-'}{formatRupiah(payment.amount)}
                          </p>
                          <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Pay Modal */}
          <Dialog open={payOpen} onOpenChange={setPayOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Pay to Escrow</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Unique Code</Label>
                    <Input value={payUniqueCode} onChange={(e) => setPayUniqueCode(e.target.value.toUpperCase())} placeholder="Paste unique code here" />
                    <p className="text-xs text-muted-foreground mt-1">Escrow Account: 12345678</p>
                  </div>
                  <div>
                    <Label>Payment Method</Label>
                    <Select value={payMethod} onValueChange={setPayMethod}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="gopay">GoPay</SelectItem>
                        <SelectItem value="ovo">OVO</SelectItem>
                        <SelectItem value="dana">DANA</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {paySession && (
                  <div className="rounded border p-3 bg-muted/30">
                    <div className="text-sm">Amount Due</div>
                    <div className="text-lg font-semibold">{formatRupiah(paySession.amount)} / {paySession.priceType}</div>
                  </div>
                )}
              </div>
              <DialogFooter>
                {paySession && (
                  <PaymentButton
                    sessionId={paySession.id}
                    amount={paySession.amount}
                    className="w-full"
                    onSuccess={() => {
                      // Mark funded on success
                      updateLocalSession(paySession.id, (s) => ({ ...s, status: 'funded', funded_at: new Date().toISOString() }));
                      setPayOpen(false);
                    }}
                    onPending={() => {
                      updateLocalSession(paySession.id, (s) => ({ ...s, status: 'funded', funded_at: new Date().toISOString() }));
                      setPayOpen(false);
                    }}
                  />
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{paymentStats.total_transactions}</div>
                <p className="text-xs text-muted-foreground">
                  {paymentStats.successful_transactions} successful
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {paymentStats.total_transactions > 0 
                    ? Math.round((paymentStats.successful_transactions / paymentStats.total_transactions) * 100)
                    : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {paymentStats.failed_transactions} failed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Transaction</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(paymentStats.average_transaction)}</div>
                <p className="text-xs text-muted-foreground">
                  Per transaction
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Growth</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">+{paymentStats.monthly_growth}%</div>
                <p className="text-xs text-muted-foreground">
                  From last month
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Top Categories */}
          <Card>
            <CardHeader>
              <CardTitle>Top Spending Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {paymentStats.top_categories.map((category, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{category.name}</span>
                      <span>{formatRupiah(category.amount)} ({category.percentage.toFixed(1)}%)</span>
                    </div>
                    <Progress value={category.percentage} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive email notifications for payment activities
                  </p>
                </div>
                <Button variant="outline" size="sm">Configure</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Auto-Withdraw</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically withdraw funds above threshold
                  </p>
                </div>
                <Button variant="outline" size="sm">Configure</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Payment Methods</Label>
                  <p className="text-sm text-muted-foreground">
                    Manage your preferred payment methods
                  </p>
                </div>
                <Button variant="outline" size="sm">Manage</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Add Funds</h2>
                <Button 
                  variant="ghost" 
                  onClick={() => setShowDepositModal(false)}
                >
                  ✕
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="deposit_amount">Amount (IDR)</Label>
                  <Input
                    id="deposit_amount"
                    type="number"
                    value={depositForm.amount}
                    onChange={(e) => setDepositForm(prev => ({ ...prev, amount: parseInt(e.target.value) || 0 }))}
                    placeholder="Enter amount"
                  />
                </div>

                <div>
                  <Label htmlFor="payment_method">Payment Method</Label>
                  <Select 
                    value={depositForm.payment_method} 
                    onValueChange={(value) => setDepositForm(prev => ({ ...prev, payment_method: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="gopay">GoPay</SelectItem>
                      <SelectItem value="ovo">OVO</SelectItem>
                      <SelectItem value="dana">DANA</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Input
                    id="description"
                    value={depositForm.description}
                    onChange={(e) => setDepositForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Add a note"
                  />
                </div>

                <div className="flex space-x-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowDepositModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleDeposit}
                    disabled={loading || depositForm.amount <= 0}
                    className="flex-1"
                  >
                    {loading ? 'Processing...' : 'Add Funds'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Withdraw Funds</h2>
                <Button 
                  variant="ghost" 
                  onClick={() => setShowWithdrawModal(false)}
                >
                  ✕
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="withdraw_amount">Amount (IDR)</Label>
                  <Input
                    id="withdraw_amount"
                    type="number"
                    value={withdrawForm.amount}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, amount: parseInt(e.target.value) || 0 }))}
                    placeholder="Enter amount"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Available: {formatRupiah(balanceInfo.available_balance)}
                  </p>
                </div>

                <div>
                  <Label htmlFor="bank_name">Bank Name</Label>
                  <Input
                    id="bank_name"
                    value={withdrawForm.bank_name}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, bank_name: e.target.value }))}
                    placeholder="e.g., BCA, BNI, Mandiri"
                  />
                </div>

                <div>
                  <Label htmlFor="account_number">Account Number</Label>
                  <Input
                    id="account_number"
                    value={withdrawForm.account_number}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, account_number: e.target.value }))}
                    placeholder="Enter account number"
                  />
                </div>

                <div>
                  <Label htmlFor="withdraw_description">Description (Optional)</Label>
                  <Input
                    id="withdraw_description"
                    value={withdrawForm.description}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Add a note"
                  />
                </div>

                <div className="flex space-x-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowWithdrawModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleWithdraw}
                    disabled={loading || withdrawForm.amount <= 0}
                    className="flex-1"
                  >
                    {loading ? 'Processing...' : 'Withdraw Funds'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 