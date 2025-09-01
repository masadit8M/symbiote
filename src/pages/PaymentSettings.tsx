import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Separator } from '../components/ui/separator';
import { Progress } from '../components/ui/progress';
import { 
  CreditCard, 
  Wallet, 
  Settings, 
  History, 
  Shield, 
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  User,
  Banknote,
  Save,
  Edit,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  TrendingUp,
  PieChart,
  Target,
  Award,
  MapPin
} from 'lucide-react';
import { supabase } from '../integrations/supabase/client';
import { useToast } from '../hooks/use-toast';
import PricingOptions from '../components/PricingOptions';
import PaymentSystem from '../components/PaymentSystem';
import PaymentLogic from '../components/PaymentLogic';
import CreatePaymentSession from '../components/CreatePaymentSession';
import PersonalPaymentDashboard from '../components/PersonalPaymentDashboard';

interface PaymentTransaction {
  id: string;
  session_id: string;
  payer_id: string;
  payee_id: string;
  amount: number;
  platform_fee: number;
  total_amount: number;
  payment_status: string;
  payment_method: string;
  created_at: string;
  paid_at?: string;
}

interface PaymentAccount {
  id: string;
  type: string;
  account_number: string;
  account_name: string;
  is_primary: boolean;
  is_verified: boolean;
}

interface RevenueStats {
  totalEarnings: number;
  platformFees: number;
  netEarnings: number;
  totalTransactions: number;
  averageTransaction: number;
  monthlyGrowth: number;
}

export default function PaymentSettings() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [pendingTransactions, setPendingTransactions] = useState<any[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([]);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PaymentAccount | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Revenue tracking
  const [revenueStats, setRevenueStats] = useState<RevenueStats>({
    totalEarnings: 0,
    platformFees: 0,
    netEarnings: 0,
    totalTransactions: 0,
    averageTransaction: 0,
    monthlyGrowth: 0
  });

  // Form states
  const [paymentForm, setPaymentForm] = useState({
    type: '',
    account_number: '',
    account_name: '',
    password: '',
    bank_name: '' // Added for Bank Transfer
  });

  const [pricingForm, setPricingForm] = useState({
    pricing_type: profile?.pricing_type || 'free',
    pricing_amount: profile?.pricing_amount || 0,
    auto_accept_payments: true,
    require_verification: false,
    min_amount: 0,
    max_amount: 1000000,
    // Platform fee settings
    platform_fee_percentage: 5,
    enable_dynamic_pricing: false,
    premium_features: false
  });

  const [preferences, setPreferences] = useState({
    email_notifications: true,
    sms_notifications: false,
    auto_release_escrow: false,
    escrow_delay_hours: 24,
    tax_information: '',
    business_registration: '',
    // Revenue preferences
    auto_withdraw: false,
    withdraw_threshold: 100000,
    tax_deduction: true,
    invoice_generation: false
  });

  // Determine user tier
  let userTier = 'Standard';
  let userFee = profile?.platform_fee_percentage || 5;
  if (profile?.premium_features) {
    userTier = 'Premium';
    userFee = 3;
  } else if (profile?.total_transactions && profile.total_transactions >= 50) {
    userTier = 'High Volume';
    userFee = 2;
  }

  // Supported banks for Midtrans (2024)
  const SUPPORTED_BANKS = [
    'BCA',
    'BNI',
    'Mandiri',
    'Permata',
    'BRI',
    'CIMB Niaga',
    'Maybank',
    'Danamon',
    'BTN',
    'OCBC NISP',
    'Sinarmas',
    'BTPN',
    'Panin',
    'HSBC',
    'UOB',
    'Bank Jago',
  ];

  useEffect(() => {
    if (user) {
      fetchTransactions();
      fetchPaymentAccounts();
      calculateRevenueStats();
      fetchPendingTransactions();
    }
  }, [user]);

  const fetchPendingTransactions = () => {
    try {
      // Get accepted deals from localStorage
      const acceptedDeals = JSON.parse(localStorage.getItem('acceptedDeals') || '[]');
      setPendingTransactions(acceptedDeals);
    } catch (error) {
      console.error('Error fetching pending transactions:', error);
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .or(`payer_id.eq.${user?.id},payee_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast({
        title: "Error",
        description: "Failed to load transaction history",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentAccounts = async () => {
    // For now, we'll use the profile data
    // In a real implementation, you'd have a separate payment_accounts table
    if (profile?.payment_account_type) {
      setPaymentAccounts([{
        id: '1',
        type: profile.payment_account_type,
        account_number: profile.payment_account_number || '',
        account_name: profile.payment_account_name || '',
        is_primary: true,
        is_verified: true
      }]);
    }
  };

  const calculateRevenueStats = () => {
    const userTransactions = transactions.filter(t => t.payee_id === user?.id);
    const totalEarnings = userTransactions.reduce((sum, t) => sum + t.amount, 0);
    const platformFees = userTransactions.reduce((sum, t) => sum + t.platform_fee, 0);
    const netEarnings = totalEarnings - platformFees;
    
    setRevenueStats({
      totalEarnings,
      platformFees,
      netEarnings,
      totalTransactions: userTransactions.length,
      averageTransaction: userTransactions.length > 0 ? totalEarnings / userTransactions.length : 0,
      monthlyGrowth: 15 // Mock data - calculate based on previous month
    });
  };

  const handleSavePaymentAccount = async () => {
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          payment_account_type: paymentForm.type,
          payment_account_number: paymentForm.account_number,
          payment_account_name: paymentForm.account_name
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Payment account updated successfully"
      });

      setShowAddAccount(false);
      setPaymentForm({ type: '', account_number: '', account_name: '', password: '', bank_name: '' });
      refreshProfile();
      fetchPaymentAccounts();
    } catch (error) {
      console.error('Error saving payment account:', error);
      toast({
        title: "Error",
        description: "Failed to save payment account",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSavePricing = async () => {
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          pricing_type: pricingForm.pricing_type,
          pricing_amount: pricingForm.pricing_amount
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Pricing settings updated successfully"
      });

      refreshProfile();
    } catch (error) {
      console.error('Error saving pricing:', error);
      toast({
        title: "Error",
        description: "Failed to save pricing settings",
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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      refunded: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getAccountTypeLabel = (type: string) => {
    const labels = {
      bank_transfer: 'Bank Transfer',
      gopay: 'GoPay',
      ovo: 'OVO',
      dana: 'DANA',
      shopeepay: 'ShopeePay'
    };
    return labels[type as keyof typeof labels] || type;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" onClick={() => window.history.back()}>
              ← Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center">
                <Settings className="h-6 w-6 mr-2 text-purple-600" />
                Payment Settings
              </h1>
              <p className="text-muted-foreground">
                Manage your payment accounts, pricing, and revenue tracking
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="dashboard" className="flex items-center">
              <Wallet className="h-4 w-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="logic" className="flex items-center">
              <Shield className="h-4 w-4 mr-2" />
              Payment Logic
            </TabsTrigger>
            <TabsTrigger value="create" className="flex items-center">
              <Plus className="h-4 w-4 mr-2" />
              Create Session
            </TabsTrigger>
            <TabsTrigger value="pending" className="flex items-center">
              <Clock className="h-4 w-4 mr-2" />
              Pending Transaction
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center">
              <DollarSign className="h-4 w-4 mr-2" />
              Payment System
            </TabsTrigger>
            <TabsTrigger value="pricing" className="flex items-center">
              <Target className="h-4 w-4 mr-2" />
              Pricing Options
            </TabsTrigger>
            <TabsTrigger value="revenue" className="flex items-center">
              <TrendingUp className="h-4 w-4 mr-2" />
              Revenue
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center">
              <Wallet className="h-4 w-4 mr-2" />
              Accounts
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center">
              <History className="h-4 w-4 mr-2" />
              History
            </TabsTrigger>
          </TabsList>

          {/* Personal Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <PersonalPaymentDashboard />
          </TabsContent>

          {/* Payment Logic Tab */}
          <TabsContent value="logic" className="space-y-6">
            <PaymentLogic />
          </TabsContent>

          {/* Create Session Tab */}
          <TabsContent value="create" className="space-y-6">
            <CreatePaymentSession />
          </TabsContent>

          {/* Pending Transaction Tab */}
          <TabsContent value="pending" className="space-y-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Pending Transactions</h2>
                <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                  {pendingTransactions.length} Pending
                </Badge>
              </div>
              
              {pendingTransactions.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Pending Transactions</h3>
                    <p className="text-muted-foreground">
                      Accepted deals will appear here for payment processing.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {pendingTransactions.map((deal, index) => (
                    <Card key={deal.id || index} className="border-yellow-200 bg-yellow-50">
                      <CardContent className="p-6">
                        <div className="space-y-4">
                          {/* Deal Header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <Avatar className="h-10 w-10">
                                <AvatarFallback>
                                  {deal.bidderName?.charAt(0)?.toUpperCase() || 'B'}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-semibold">Deal with {deal.bidderName}</div>
                                <div className="text-sm text-muted-foreground">
                                  Accepted on {new Date(deal.acceptedAt).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              Deal Accepted
                            </Badge>
                          </div>

                          {/* Service Details */}
                          <div className="bg-white p-4 rounded-lg border">
                            <div className="space-y-3">
                              {/* Post Details */}
                              <div className="flex items-center space-x-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback>AP</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <div className="font-semibold text-sm">atya parker</div>
                                  <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                                    <div className="flex items-center">
                                      <Clock className="h-3 w-3 mr-1" />
                                      Jul 27, 13:31
                                    </div>
                                    <div className="flex items-center">
                                      <MapPin className="h-3 w-3 mr-1" />
                                      Malang
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Service Info */}
                              <div className="space-y-2">
                                <div className="text-lg font-bold">
                                  {deal.subject || 'Economics'}
                                </div>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <User className="h-4 w-4 mr-2" />
                                  {deal.subject || 'Economics'}
                                </div>
                                <div className="text-green-600 font-medium">
                                  {formatRupiah(deal.amount)}/{deal.priceType}
                                </div>
                                <div className="text-xs text-muted-foreground line-through">
                                  Original: {formatRupiah(deal.originalPrice)}/{deal.originalPriceType}
                                </div>
                              </div>

                              {/* Description */}
                              <div className="bg-gray-50 p-3 rounded-md border">
                                <p className="text-sm">{deal.description || 'ekonomi pancasila'}</p>
                              </div>

                              {/* Unique Code */}
                              <div className="bg-blue-50 p-3 rounded-md border">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-sm font-medium text-blue-800">Unique Code</p>
                                    <p className="text-xs text-blue-600 font-mono">{deal.uniqueCode}</p>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      navigator.clipboard.writeText(deal.uniqueCode);
                                      toast({
                                        title: "Code Copied",
                                        description: "Unique code copied to clipboard",
                                      });
                                    }}
                                  >
                                    Copy
                                  </Button>
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex space-x-2">
                                <Button
                                  className="flex-1 bg-green-600 hover:bg-green-700"
                                  onClick={() => {
                                    // Navigate to payment processing
                                    toast({
                                      title: "Payment Processing",
                                      description: "Redirecting to payment system...",
                                    });
                                  }}
                                >
                                  <DollarSign className="h-4 w-4 mr-1" />
                                  Process Payment
                                </Button>
                                <Button
                                  variant="outline"
                                  className="flex-1"
                                  onClick={() => {
                                    // View deal details
                                    toast({
                                      title: "Deal Details",
                                      description: "Opening deal details...",
                                    });
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  View Details
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Payment System Tab */}
          <TabsContent value="system" className="space-y-6">
            <PaymentSystem />
          </TabsContent>

          {/* Pricing Options Tab */}
          <TabsContent value="pricing" className="space-y-6">
            <PricingOptions />
          </TabsContent>

          {/* Revenue Tab */}
          <TabsContent value="revenue" className="space-y-6">
            {/* Revenue Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatRupiah(revenueStats.totalEarnings)}</div>
                  <p className="text-xs text-muted-foreground">
                    +{revenueStats.monthlyGrowth}% from last month
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Platform Fees</CardTitle>
                  <Banknote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{formatRupiah(revenueStats.platformFees)}</div>
                  <p className="text-xs text-muted-foreground">
                    {userFee}% of transactions ({userTier})
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Net Earnings</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatRupiah(revenueStats.netEarnings)}</div>
                  <p className="text-xs text-muted-foreground">
                    After platform fees
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* User Tier & Premium Toggle */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-500" />
                  Your Tier: <span className="font-bold">{userTier}</span>
                  {userTier === 'Premium' && <Badge className="bg-yellow-200 text-yellow-800 ml-2">Premium</Badge>}
                  {userTier === 'High Volume' && <Badge className="bg-blue-200 text-blue-800 ml-2">High Volume</Badge>}
                </CardTitle>
                <CardDescription>
                  {userTier === 'Premium' ? 'You enjoy reduced platform fees!' : userTier === 'High Volume' ? 'You have the lowest platform fees!' : 'Upgrade to premium for lower fees.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Switch
                    id="premium_features"
                    checked={!!profile?.premium_features}
                    onCheckedChange={async (checked) => {
                      setLoading(true);
                      await supabase
                        .from('profiles')
                        .update({ premium_features: checked })
                        .eq('user_id', user?.id);
                      refreshProfile();
                      setLoading(false);
                    }}
                  />
                  <Label htmlFor="premium_features">
                    {profile?.premium_features ? 'Premium Enabled' : 'Enable Premium (Mock)'}
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* Revenue Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChart className="h-5 w-5 mr-2" />
                  Revenue Analytics
                </CardTitle>
                <CardDescription>
                  Detailed breakdown of your earnings and platform fees
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-medium mb-4">Transaction Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Total Transactions:</span>
                        <span className="font-medium">{revenueStats.totalTransactions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Average Transaction:</span>
                        <span className="font-medium">{formatRupiah(revenueStats.averageTransaction)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Platform Fee Rate:</span>
                        <span className="font-medium">{pricingForm.platform_fee_percentage}%</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-medium mb-4">Platform Fee Breakdown</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Study Sessions:</span>
                        <span className="font-medium">{formatRupiah(revenueStats.platformFees * 0.6)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Assignment Help:</span>
                        <span className="font-medium">{formatRupiah(revenueStats.platformFees * 0.3)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Group Activities:</span>
                        <span className="font-medium">{formatRupiah(revenueStats.platformFees * 0.1)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-medium mb-4">Platform Fee Settings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="platform_fee">Platform Fee Percentage</Label>
                      <div className="flex items-center space-x-2 mt-1">
                        <Input
                          id="platform_fee"
                          type="number"
                          value={pricingForm.platform_fee_percentage}
                          onChange={(e) => setPricingForm(prev => ({ 
                            ...prev, 
                            platform_fee_percentage: parseInt(e.target.value) || 0 
                          }))}
                          className="w-20"
                        />
                        <span className="text-sm text-muted-foreground">%</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Standard rate: 5% • Premium: 3% • High volume: 2%
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="dynamic_pricing"
                          checked={pricingForm.enable_dynamic_pricing}
                          onCheckedChange={(checked) => setPricingForm(prev => ({ 
                            ...prev, 
                            enable_dynamic_pricing: checked 
                          }))}
                        />
                        <Label htmlFor="dynamic_pricing">Enable Dynamic Pricing</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="premium_features"
                          checked={pricingForm.premium_features}
                          onCheckedChange={(checked) => setPricingForm(prev => ({ 
                            ...prev, 
                            premium_features: checked 
                          }))}
                        />
                        <Label htmlFor="premium_features">Premium Features</Label>
                      </div>
                    </div>
                  </div>
                </div>

                <Button onClick={handleSavePricing} disabled={loading} className="w-full">
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? 'Saving...' : 'Update Revenue Settings'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment Accounts Tab */}
          <TabsContent value="accounts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Wallet className="h-5 w-5 mr-2" />
                  Payment Accounts
                </CardTitle>
                <CardDescription>
                  Manage your payment accounts for receiving payments from other users
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {paymentAccounts.length > 0 ? (
                  <div className="space-y-3">
                    {paymentAccounts.map((account) => (
                      <div key={account.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <CreditCard className="h-5 w-5 text-purple-600" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">{getAccountTypeLabel(account.type)}</span>
                              {account.is_primary && (
                                <Badge variant="secondary" className="text-xs">Primary</Badge>
                              )}
                              {account.is_verified && (
                                <Badge className="bg-green-100 text-green-800 text-xs">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {account.account_name} • {account.account_number}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingAccount(account)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">
                      No payment accounts added yet
                    </p>
                  </div>
                )}

                <Button
                  onClick={() => setShowAddAccount(true)}
                  className="w-full"
                  disabled={paymentAccounts.length >= 3}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Payment Account
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pricing Tab */}
          <TabsContent value="pricing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="h-5 w-5 mr-2" />
                  Pricing Settings
                </CardTitle>
                <CardDescription>
                  Set your pricing for helping other students
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="mb-2">
                  <Badge className="bg-gray-200 text-gray-800">
                    Your Platform Fee: {userFee}% ({userTier})
                  </Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="pricing_type">Pricing Type</Label>
                    <Select 
                      value={pricingForm.pricing_type} 
                      onValueChange={(value) => setPricingForm(prev => ({ ...prev, pricing_type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select pricing type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="hourly">Per Hour</SelectItem>
                        <SelectItem value="daily">Per Day</SelectItem>
                        <SelectItem value="weekly">Per Week</SelectItem>
                        <SelectItem value="monthly">Per Month</SelectItem>
                        <SelectItem value="per_session">Per Session</SelectItem>
                        <SelectItem value="per_activity">Per Activity</SelectItem>
                        <SelectItem value="voluntary">Voluntary Contributions</SelectItem>
                        <SelectItem value="fixed">Fixed Amount</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {pricingForm.pricing_type && pricingForm.pricing_type !== 'free' && pricingForm.pricing_type !== 'voluntary' && (
                    <div>
                      <Label htmlFor="pricing_amount">Amount (IDR)</Label>
                      <Input
                        id="pricing_amount"
                        type="number"
                        value={pricingForm.pricing_amount}
                        onChange={(e) => setPricingForm(prev => ({ 
                          ...prev, 
                          pricing_amount: parseInt(e.target.value) || 0 
                        }))}
                        placeholder="Enter amount"
                      />
                    </div>
                  )}
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Payment Preferences</h3>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="auto_accept">Auto-accept payments</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically accept payments without manual confirmation
                      </p>
                    </div>
                    <Switch
                      id="auto_accept"
                      checked={pricingForm.auto_accept_payments}
                      onCheckedChange={(checked) => setPricingForm(prev => ({ 
                        ...prev, 
                        auto_accept_payments: checked 
                      }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="require_verification">Require verification</Label>
                      <p className="text-sm text-muted-foreground">
                        Require payment verification before releasing escrow
                      </p>
                    </div>
                    <Switch
                      id="require_verification"
                      checked={pricingForm.require_verification}
                      onCheckedChange={(checked) => setPricingForm(prev => ({ 
                        ...prev, 
                        require_verification: checked 
                      }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="min_amount">Minimum Amount (IDR)</Label>
                    <Input
                      id="min_amount"
                      type="number"
                      value={pricingForm.min_amount}
                      onChange={(e) => setPricingForm(prev => ({ 
                        ...prev, 
                        min_amount: parseInt(e.target.value) || 0 
                      }))}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="max_amount">Maximum Amount (IDR)</Label>
                    <Input
                      id="max_amount"
                      type="number"
                      value={pricingForm.max_amount}
                      onChange={(e) => setPricingForm(prev => ({ 
                        ...prev, 
                        max_amount: parseInt(e.target.value) || 0 
                      }))}
                      placeholder="1000000"
                    />
                  </div>
                </div>

                <Button onClick={handleSavePricing} disabled={loading} className="w-full">
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? 'Saving...' : 'Save Pricing Settings'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transaction History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <History className="h-5 w-5 mr-2" />
                  Transaction History
                </CardTitle>
                <CardDescription>
                  View all your payment transactions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">
                    <p>Loading transactions...</p>
                  </div>
                ) : transactions.length > 0 ? (
                  <div className="space-y-4">
                    {transactions.map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-lg ${
                            transaction.payment_status === 'paid' ? 'bg-green-100' :
                            transaction.payment_status === 'pending' ? 'bg-yellow-100' :
                            'bg-red-100'
                          }`}>
                            <CreditCard className={`h-5 w-5 ${
                              transaction.payment_status === 'paid' ? 'text-green-600' :
                              transaction.payment_status === 'pending' ? 'text-yellow-600' :
                              'text-red-600'
                            }`} />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">
                                {transaction.payer_id === user?.id ? 'Payment Sent' : 'Payment Received'}
                              </span>
                              <Badge className={getStatusColor(transaction.payment_status)}>
                                {transaction.payment_status}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(transaction.created_at)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatRupiah(transaction.amount)}</div>
                          <div className="text-sm text-muted-foreground">
                            Fee: {formatRupiah(transaction.platform_fee)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      No transactions found
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preferences Tab */}
          <TabsContent value="preferences" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Shield className="h-5 w-5 mr-2" />
                  Payment Preferences
                </CardTitle>
                <CardDescription>
                  Configure your payment preferences and security settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-medium">Notifications</h3>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="email_notifications">Email notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive email notifications for payment activities
                      </p>
                    </div>
                    <Switch
                      id="email_notifications"
                      checked={preferences.email_notifications}
                      onCheckedChange={(checked) => setPreferences(prev => ({ 
                        ...prev, 
                        email_notifications: checked 
                      }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="sms_notifications">SMS notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive SMS notifications for payment activities
                      </p>
                    </div>
                    <Switch
                      id="sms_notifications"
                      checked={preferences.sms_notifications}
                      onCheckedChange={(checked) => setPreferences(prev => ({ 
                        ...prev, 
                        sms_notifications: checked 
                      }))}
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Escrow Settings</h3>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="auto_release">Auto-release escrow</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically release escrow after session completion
                      </p>
                    </div>
                    <Switch
                      id="auto_release"
                      checked={preferences.auto_release_escrow}
                      onCheckedChange={(checked) => setPreferences(prev => ({ 
                        ...prev, 
                        auto_release_escrow: checked 
                      }))}
                    />
                  </div>

                  {preferences.auto_release_escrow && (
                    <div>
                      <Label htmlFor="escrow_delay">Escrow release delay (hours)</Label>
                      <Input
                        id="escrow_delay"
                        type="number"
                        value={preferences.escrow_delay_hours}
                        onChange={(e) => setPreferences(prev => ({ 
                          ...prev, 
                          escrow_delay_hours: parseInt(e.target.value) || 24 
                        }))}
                        placeholder="24"
                      />
                    </div>
                  )}
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Business Information</h3>
                  
                  <div>
                    <Label htmlFor="tax_info">Tax Information</Label>
                    <Input
                      id="tax_info"
                      value={preferences.tax_information}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        tax_information: e.target.value 
                      }))}
                      placeholder="Enter your tax information"
                    />
                  </div>

                  <div>
                    <Label htmlFor="business_reg">Business Registration</Label>
                    <Input
                      id="business_reg"
                      value={preferences.business_registration}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        business_registration: e.target.value 
                      }))}
                      placeholder="Enter your business registration number"
                    />
                  </div>
                </div>

                <Button className="w-full">
                  <Save className="h-4 w-4 mr-2" />
                  Save Preferences
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add/Edit Payment Account Modal */}
        {showAddAccount && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold">
                    {editingAccount ? 'Edit Payment Account' : 'Add Payment Account'}
                  </h2>
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setShowAddAccount(false);
                      setEditingAccount(null);
                      setPaymentForm({ type: '', account_number: '', account_name: '', password: '', bank_name: '' });
                    }}
                  >
                    ✕
                  </Button>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="account_type">Account Type</Label>
                    <Select 
                      value={paymentForm.type} 
                      onValueChange={(value) => setPaymentForm(prev => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select account type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="gopay">GoPay</SelectItem>
                        <SelectItem value="ovo">OVO</SelectItem>
                        <SelectItem value="dana">DANA</SelectItem>
                        <SelectItem value="shopeepay">ShopeePay</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Show bank name dropdown if Bank Transfer is selected */}
                  {paymentForm.type === 'bank_transfer' && (
                    <div>
                      <Label htmlFor="bank_name">Bank Name</Label>
                      <Select
                        value={paymentForm.bank_name || ''}
                        onValueChange={(value) => setPaymentForm(prev => ({ ...prev, bank_name: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your bank" />
                        </SelectTrigger>
                        <SelectContent>
                          {SUPPORTED_BANKS.map((bank) => (
                            <SelectItem key={bank} value={bank}>{bank}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        Only the following banks are supported for payments and payouts.
                      </p>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="account_number">Account Number</Label>
                    <Input
                      id="account_number"
                      value={paymentForm.account_number}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, account_number: e.target.value }))}
                      placeholder="Enter account number or phone number"
                    />
                  </div>

                  <div>
                    <Label htmlFor="account_name">Account Name</Label>
                    <Input
                      id="account_name"
                      value={paymentForm.account_name}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, account_name: e.target.value }))}
                      placeholder="Enter the name on your account"
                    />
                  </div>

                  <div>
                    <Label htmlFor="password">Password (for verification)</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={paymentForm.password}
                        onChange={(e) => setPaymentForm(prev => ({ ...prev, password: e.target.value }))}
                        placeholder="Enter your password for verification"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowAddAccount(false);
                        setEditingAccount(null);
                        setPaymentForm({ type: '', account_number: '', account_name: '', password: '', bank_name: '' });
                      }}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSavePaymentAccount}
                      disabled={loading || !paymentForm.type || !paymentForm.account_number || !paymentForm.account_name}
                      className="flex-1"
                    >
                      {loading ? 'Saving...' : 'Save Account'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 