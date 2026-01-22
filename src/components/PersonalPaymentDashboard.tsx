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

  // Auto-refresh when a new payment session is created
  useEffect(() => {
    const handleNewSession = () => {
      console.log('🔄 New payment session detected, refreshing...');
      fetchPendingPayments();
    };
    window.addEventListener('paymentSessionCreated', handleNewSession);
    return () => window.removeEventListener('paymentSessionCreated', handleNewSession);
  }, [user]);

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
    let income = 0, spending = 0, pending = 0, monthlyIncome = 0, monthlySpending = 0;

    // Try to fetch from Supabase (may fail if table doesn't exist)
    try {
      const { data: transactions } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`);

      if (transactions) {
        income = transactions
          .filter(t => t.payee_id === user?.id && t.payment_status === 'paid')
          .reduce((sum, t) => sum + t.amount, 0);

        spending = transactions
          .filter(t => t.payer_id === user?.id && t.payment_status === 'paid')
          .reduce((sum, t) => sum + t.total_amount, 0);

        pending = transactions
          .filter(t => t.payment_status === 'pending')
          .reduce((sum, t) => sum + (t.payee_id === user?.id ? t.amount : t.total_amount), 0);

        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        monthlyIncome = transactions
          .filter(t => {
            const date = new Date(t.created_at);
            return t.payee_id === user?.id &&
              t.payment_status === 'paid' &&
              date.getMonth() === currentMonth &&
              date.getFullYear() === currentYear;
          })
          .reduce((sum, t) => sum + t.amount, 0);

        monthlySpending = transactions
          .filter(t => {
            const date = new Date(t.created_at);
            return t.payer_id === user?.id &&
              t.payment_status === 'paid' &&
              date.getMonth() === currentMonth &&
              date.getFullYear() === currentYear;
          })
          .reduce((sum, t) => sum + t.total_amount, 0);
      }
    } catch (error) {
      console.log('⚠️ Supabase payment_transactions not available');
    }

    // ALWAYS merge localStorage balance (from escrow releases)
    const userBalances = JSON.parse(localStorage.getItem('userBalances') || '{}');
    const localBalance = userBalances[user?.id || ''] || { available: 0, pending: 0 };
    console.log('💰 User localStorage balance:', localBalance);

    // Add localStorage income to totals
    const totalLocalIncome = localBalance.available;

    setBalanceInfo({
      current_balance: income - spending + totalLocalIncome,
      available_balance: income - spending - pending + totalLocalIncome,
      pending_balance: pending + localBalance.pending,
      total_income: income + totalLocalIncome,
      total_spending: spending,
      monthly_income: monthlyIncome + totalLocalIncome, // Simplified - assumes all from this month
      monthly_spending: monthlySpending,
      deposit_history: income + totalLocalIncome,
      withdrawal_history: spending
    });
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
    let formattedPending: PaymentTransaction[] = [];

    // Try to fetch from Supabase (may fail if table doesn't exist)
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`)
        .eq('payment_status', 'pending')
        .order('created_at', { ascending: false });

      if (!error && data) {
        formattedPending = data.map(t => ({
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
      }
    } catch (error) {
      console.log('⚠️ Supabase payment_transactions not available, using localStorage only');
    }

    // ALWAYS load localStorage sessions (this is the main source for negotiation deals)
    try {
      const localSessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
      console.log('📋 All local sessions:', localSessions);
      console.log('👤 Current user ID:', user?.id);

      const localPending: PaymentTransaction[] = (Array.isArray(localSessions) ? localSessions : [])
        .filter((s: any) => {
          const matchesUser = s?.status === 'awaiting_payment' && (s?.ownerId === user?.id || s?.bidderId === user?.id);
          console.log(`  Session ${s?.uniqueCode}: ownerId=${s?.ownerId}, bidderId=${s?.bidderId}, matches=${matchesUser}`);
          return matchesUser;
        })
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
      console.log('💼 Sessions for current user:', sessionsForUser);
      setLocalDeals(sessionsForUser);
    } catch (error) {
      console.error('Error loading localStorage sessions:', error);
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
    const selected = localDeals.find((s) => s.id === sessionId);
    if (!selected) return;

    // Open Midtrans payment link in new tab
    const midtransPaymentLink = 'https://app.midtrans.com/payment-links/1cc49577-465e-4795-976d-2c1058513505';
    window.open(midtransPaymentLink, '_blank');

    // Also show toast with instructions
    toast({
      title: "Payment Link Opened",
      description: `Complete payment for ${selected.uniqueCode}. After payment, click "I've Paid" to confirm.`,
    });

    // Store session info for when they return
    setPaySession(selected);
    setPayUniqueCode(selected.uniqueCode || '');
  };

  // Confirm payment after user completes Midtrans payment
  const handleConfirmPayment = (sessionId: string) => {
    const sessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
    const next = (Array.isArray(sessions) ? sessions : []).map((s: any) => {
      if (s.id !== sessionId) return s;
      return {
        ...s,
        status: 'funded',
        funded_at: new Date().toISOString()
      };
    });
    localStorage.setItem('paymentSessions', JSON.stringify(next));
    setLocalDeals(next.filter((s: any) => (s.ownerId === user?.id || s.bidderId === user?.id) && s.status !== 'released'));

    const session = next.find((s: any) => s.id === sessionId);
    toast({
      title: "✅ Payment Confirmed!",
      description: `Escrow funded for ${session?.uniqueCode}. ${session?.ownerName} can now mark service as delivered.`,
    });
  };

  // Helper balance management
  const getUserBalance = () => {
    const balances = JSON.parse(localStorage.getItem('userBalances') || '{}');
    return balances[user?.id || ''] || { available: 0, pending: 0 };
  };

  const addToUserBalance = (userId: string, amount: number) => {
    const balances = JSON.parse(localStorage.getItem('userBalances') || '{}');
    if (!balances[userId]) {
      balances[userId] = { available: 0, pending: 0 };
    }
    balances[userId].available += amount;
    localStorage.setItem('userBalances', JSON.stringify(balances));
    console.log(`💰 Added ${amount} to ${userId}'s balance. New balance: ${balances[userId].available}`);
  };

  // Helper marks service as delivered
  const handleServiceDelivered = (sessionId: string) => {
    const sessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
    const next = (Array.isArray(sessions) ? sessions : []).map((s: any) => {
      if (s.id !== sessionId) return s;
      return { ...s, helperConfirmed: true, helperConfirmedAt: new Date().toISOString() };
    });
    localStorage.setItem('paymentSessions', JSON.stringify(next));
    setLocalDeals(next.filter((s: any) => (s.ownerId === user?.id || s.bidderId === user?.id) && s.status !== 'released'));
    toast({
      title: '✓ Service Marked Delivered',
      description: 'Waiting for the payer to confirm they received the service.'
    });
  };

  // Payer confirms service received - triggers payment release
  const handleServiceReceived = (sessionId: string) => {
    const sessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
    const next = (Array.isArray(sessions) ? sessions : []).map((s: any) => {
      if (s.id !== sessionId) return s;

      // Calculate platform fee - 2.5% for assignment mentoring (student), 5% for regular helper/requester
      const isAssignmentMentoring = s.transactionType === 'assignment_mentoring';
      const feePercentage = isAssignmentMentoring ? 0.025 : 0.05;
      const platformFee = s.amount * feePercentage;
      const finalAmount = s.amount - platformFee;
      console.log(`💰 Transaction ${s.uniqueCode}: Fee ${feePercentage * 100}% = ${platformFee}, Final: ${finalAmount}`);

      // Add to helper's (owner's) balance
      addToUserBalance(s.ownerId, finalAmount);

      // Create transaction history record
      const transactionRecord = {
        id: `txn_${Date.now()}`,
        sessionId: s.id,
        uniqueCode: s.uniqueCode,
        payerId: s.bidderId,
        payerName: s.bidderName,
        payeeId: s.ownerId,
        payeeName: s.ownerName,
        subject: s.subject,
        originalAmount: s.amount,
        platformFee,
        finalAmount,
        status: 'completed',
        completedAt: new Date().toISOString(),
        type: 'escrow_release'
      };

      // Save to transaction history
      const history = JSON.parse(localStorage.getItem('transactionHistory') || '[]');
      history.push(transactionRecord);
      localStorage.setItem('transactionHistory', JSON.stringify(history));
      console.log('📝 Transaction added to history:', transactionRecord);

      // Platform notification - store for admin review
      const platformNotifications = JSON.parse(localStorage.getItem('platformNotifications') || '[]');
      platformNotifications.push({
        id: `notif_${Date.now()}`,
        type: 'escrow_completed',
        transactionId: transactionRecord.id,
        message: `Escrow transaction completed: ${s.bidderName} → ${s.ownerName} for ${formatRupiah(s.amount)} (Fee: ${formatRupiah(platformFee)})`,
        uniqueCode: s.uniqueCode,
        payerName: s.bidderName,
        payeeName: s.ownerName,
        amount: s.amount,
        platformFee,
        finalAmount,
        status: 'pending_review',
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('platformNotifications', JSON.stringify(platformNotifications));
      console.log('🔔 Platform notification created - Transaction ready for review');
      console.log('📧 PLATFORM ADMIN: New completed transaction requires fund release to:', s.ownerName);

      toast({
        title: '💰 Payment Released!',
        description: `${formatRupiah(finalAmount)} transferred to ${s.ownerName}'s balance (${isAssignmentMentoring ? '2.5%' : '5%'} platform fee: ${formatRupiah(platformFee)})`
      });

      return {
        ...s,
        payerConfirmed: true,
        payerConfirmedAt: new Date().toISOString(),
        status: 'released',
        released_at: new Date().toISOString(),
        platformFee,
        finalAmount,
        transactionId: transactionRecord.id
      };
    });
    localStorage.setItem('paymentSessions', JSON.stringify(next));
    // Keep released sessions visible briefly for confirmation
    setLocalDeals(next.filter((s: any) => (s.ownerId === user?.id || s.bidderId === user?.id)));

    // Refresh balance display
    fetchDashboardData();
  };

  // Legacy function - kept for backward compatibility
  const handleMarkCompleteLocal = (sessionId: string) => {
    handleServiceDelivered(sessionId);
  };

  const copyToClipboard = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast({ title: 'Copied', description: 'Unique code copied to clipboard' }); } catch { }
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
                      <p className={`font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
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
                        <p className={`font-medium ${transaction.type === 'deposit' ? 'text-green-600' : 'text-red-600'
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
              <CardDescription>
                Complete record of all your transactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Escrow Transactions from localStorage */}
                {(() => {
                  const escrowHistory = JSON.parse(localStorage.getItem('transactionHistory') || '[]')
                    .filter((t: any) => t.payerId === user?.id || t.payeeId === user?.id)
                    .sort((a: any, b: any) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

                  if (escrowHistory.length > 0) {
                    return escrowHistory.map((txn: any) => {
                      const isPayee = txn.payeeId === user?.id;
                      return (
                        <div key={txn.id} className="p-4 border-2 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-5 w-5 text-green-600" />
                              <span className="font-medium">
                                {isPayee ? 'Payment Received' : 'Payment Sent'}
                              </span>
                            </div>
                            <Badge className="bg-green-100 text-green-800">Completed</Badge>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <div className="text-muted-foreground">Unique Code</div>
                              <div className="font-mono font-medium">{txn.uniqueCode}</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">{isPayee ? 'From' : 'To'}</div>
                              <div className="font-medium">{isPayee ? txn.payerName : txn.payeeName}</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Amount</div>
                              <div className={`font-bold ${isPayee ? 'text-green-600' : 'text-red-600'}`}>
                                {isPayee ? '+' : '-'}{formatRupiah(isPayee ? txn.finalAmount : txn.originalAmount)}
                              </div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Date</div>
                              <div>{formatDate(txn.completedAt)}</div>
                            </div>
                          </div>

                          {isPayee && (
                            <div className="mt-2 text-xs text-muted-foreground">
                              Platform fee: {formatRupiah(txn.platformFee)} (5%)
                            </div>
                          )}

                          {txn.subject && (
                            <div className="mt-2 text-sm text-muted-foreground">
                              Service: {txn.subject}
                            </div>
                          )}
                        </div>
                      );
                    });
                  }
                  return null;
                })()}

                {/* Legacy transactions from Supabase */}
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
                      <p className={`font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                        }`}>
                        {transaction.type === 'income' ? '+' : '-'}{formatRupiah(transaction.amount)}
                      </p>
                      <Badge className={getStatusColor(transaction.status)}>
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                ))}

                {/* Empty state */}
                {filteredTransactions.length === 0 && (() => {
                  const escrowHistory = JSON.parse(localStorage.getItem('transactionHistory') || '[]')
                    .filter((t: any) => t.payerId === user?.id || t.payeeId === user?.id);
                  return escrowHistory.length === 0;
                })() && (
                    <div className="text-center py-8 text-muted-foreground">
                      <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No transaction history yet</p>
                    </div>
                  )}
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
                {localDeals.map((s) => {
                  const isOwner = s.ownerId === user?.id;
                  const isBidder = s.bidderId === user?.id;
                  const userRole = isOwner ? 'You will receive payment' : 'You need to pay';
                  const roleColor = isOwner ? 'text-green-600' : 'text-red-600';
                  const partnerName = isOwner ? s.bidderName : s.ownerName;
                  const partnerRole = isOwner ? 'Payer' : 'Payee';

                  return (
                    <div key={s.id} className="border-2 rounded-lg p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-300">
                      {/* Header with role indicator */}
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <div className="font-bold text-lg">Deal with {partnerName}</div>
                          <div className={`text-sm font-medium ${roleColor}`}>{userRole}</div>
                        </div>
                        <Badge className="bg-yellow-200 text-yellow-800 capitalize text-sm px-3 py-1">{s.status.replace('_', ' ')}</Badge>
                      </div>

                      {/* Prominent Unique Code Section */}
                      <div className="bg-blue-100 border-2 border-blue-300 rounded-lg p-3 mb-4">
                        <div className="text-xs text-blue-600 font-medium mb-1">UNIQUE CODE</div>
                        <div className="flex items-center justify-between">
                          <div className="font-mono text-xl font-bold text-blue-800">{s.uniqueCode}</div>
                          <Button size="sm" variant="outline" className="bg-white" onClick={() => copyToClipboard(s.uniqueCode)}>
                            📋 Copy
                          </Button>
                        </div>
                        <div className="text-xs text-blue-600 mt-1">Share this code with {partnerName} to verify the transaction</div>
                      </div>

                      {/* Transaction Details */}
                      <div className="grid grid-cols-2 gap-4 mb-3">
                        <div className="bg-white rounded p-2">
                          <div className="text-xs text-muted-foreground">{partnerRole}</div>
                          <div className="font-medium">{partnerName}</div>
                        </div>
                        <div className="bg-white rounded p-2">
                          <div className="text-xs text-muted-foreground">Amount</div>
                          <div className="font-bold text-lg">{formatRupiah(s.amount)}</div>
                          <div className="text-xs text-muted-foreground">per {s.priceType}</div>
                        </div>
                      </div>

                      {/* Subject and Date */}
                      <div className="text-sm text-muted-foreground mb-3">
                        {s.subject && <span className="font-medium">{s.subject}</span>}
                        {s.subject && ' • '}
                        Deal made on {formatDate(s.created_at)}
                      </div>

                      {/* Action Buttons - Fraud Prevention Flow */}
                      <div className="flex flex-wrap gap-2">
                        {/* AWAITING PAYMENT: Bidder can pay and confirm */}
                        {s.status === 'awaiting_payment' && isBidder && (
                          <>
                            <Button className="bg-green-600 hover:bg-green-700 flex-1" onClick={() => handleTopUpEscrow(s.id)}>
                              💳 Pay to Escrow
                            </Button>
                            <Button className="bg-blue-600 hover:bg-blue-700 flex-1" onClick={() => handleConfirmPayment(s.id)}>
                              ✓ I've Paid
                            </Button>
                          </>
                        )}
                        {s.status === 'awaiting_payment' && isOwner && (
                          <div className="flex-1 text-center py-2 px-4 bg-gray-100 rounded-md text-sm text-muted-foreground">
                            ⏳ Waiting for {s.bidderName} to pay...
                          </div>
                        )}

                        {/* FUNDED: Helper marks service delivered first */}
                        {s.status === 'funded' && isOwner && !s.helperConfirmed && (
                          <Button className="bg-blue-600 hover:bg-blue-700 flex-1" onClick={() => handleServiceDelivered(s.id)}>
                            ✓ Service Delivered
                          </Button>
                        )}
                        {s.status === 'funded' && isOwner && s.helperConfirmed && (
                          <div className="flex-1 text-center py-2 px-4 bg-green-100 rounded-md text-sm text-green-700">
                            ✓ You marked service delivered. Waiting for payer confirmation...
                          </div>
                        )}
                        {s.status === 'funded' && isBidder && !s.helperConfirmed && (
                          <div className="flex-1 text-center py-2 px-4 bg-gray-100 rounded-md text-sm text-muted-foreground">
                            ⏳ Waiting for {s.ownerName} to complete service...
                          </div>
                        )}

                        {/* HELPER CONFIRMED: Payer can now confirm receipt */}
                        {s.status === 'funded' && isBidder && s.helperConfirmed && !s.payerConfirmed && (
                          <Button className="bg-green-600 hover:bg-green-700 flex-1" onClick={() => handleServiceReceived(s.id)}>
                            ✓ Service Received
                          </Button>
                        )}

                        {/* RELEASED: Show completion status */}
                        {s.status === 'released' && (
                          <div className="flex-1 text-center py-3 px-4 bg-green-100 rounded-md text-sm text-green-700 font-medium">
                            ✅ Transaction Complete! {isOwner ? `${formatRupiah(s.finalAmount || s.amount * 0.95)} added to your balance` : 'Payment released to helper'}
                          </div>
                        )}
                      </div>

                      {/* Fee Info for funded transactions */}
                      {s.status === 'funded' && (
                        <div className="mt-2 text-xs text-center text-muted-foreground bg-gray-50 p-2 rounded">
                          💡 5% platform fee will be deducted upon release ({formatRupiah(s.amount * 0.05)})
                        </div>
                      )}
                    </div>
                  );
                }
                )}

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