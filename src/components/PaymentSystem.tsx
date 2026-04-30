import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  DollarSign, 
  CreditCard, 
  Wallet, 
  TrendingUp,
  Users,
  Shield,
  Clock,
  CheckCircle,
  AlertCircle,
  Info,
  Calculator,
  Zap,
  Star,
  Crown,
  Target,
  Calendar
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { PaymentButton } from './PaymentButton';

interface PaymentScenario {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  baseAmount: number;
  platformFee: number;
  examples: string[];
}

interface RevenueBreakdown {
  userEarnings: number;
  platformRevenue: number;
  totalAmount: number;
  platformFeePercentage: number;
  userPercentage: number;
}

export default function PaymentSystem() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('scenarios');
  const [selectedScenario, setSelectedScenario] = useState<string>('tutoring');

  // Payment scenarios
  const paymentScenarios: PaymentScenario[] = [
    {
      id: 'tutoring',
      name: 'Study Sessions',
      description: 'One-on-one tutoring sessions',
      icon: <BookOpen className="h-5 w-5" />,
      baseAmount: 75000,
      platformFee: 5,
      examples: ['Math tutoring', 'Language learning', 'Test preparation']
    },
    {
      id: 'assignment',
      name: 'Assignment Help',
      description: 'Homework and assignment assistance',
      icon: <Target className="h-5 w-5" />,
      baseAmount: 50000,
      platformFee: 5,
      examples: ['Essay writing', 'Problem solving', 'Research papers']
    },
    {
      id: 'group_activity',
      name: 'Group Activities',
      description: 'Group study sessions and activities',
      icon: <Users className="h-5 w-5" />,
      baseAmount: 25000,
      platformFee: 5,
      examples: ['Study groups', 'Workshops', 'Group projects']
    },
    {
      id: 'consultation',
      name: 'Consultation',
      description: 'Academic and career consultation',
      icon: <Calendar className="h-5 w-5" />,
      baseAmount: 100000,
      platformFee: 5,
      examples: ['Career advice', 'Academic planning', 'Course selection']
    },
    {
      id: 'premium',
      name: 'Premium Services',
      description: 'High-value specialized services',
      icon: <Crown className="h-5 w-5" />,
      baseAmount: 150000,
      platformFee: 3,
      examples: ['Thesis guidance', 'Research collaboration', 'Expert consultation']
    }
  ];

  // Calculate revenue breakdown
  const calculateRevenue = (amount: number, feePercentage: number): RevenueBreakdown => {
    const platformRevenue = (amount * feePercentage) / 100;
    const userEarnings = amount - platformRevenue;
    const userPercentage = ((userEarnings / amount) * 100);
    
    return {
      userEarnings,
      platformRevenue,
      totalAmount: amount,
      platformFeePercentage: feePercentage,
      userPercentage
    };
  };

  const currentScenario = paymentScenarios.find(s => s.id === selectedScenario) || paymentScenarios[0];
  const revenue = calculateRevenue(currentScenario.baseAmount, currentScenario.platformFee);

  // Platform revenue statistics
  const [platformStats, setPlatformStats] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    averageTransaction: 0,
    monthlyGrowth: 15,
    topEarningCategories: [
      { name: 'Study Sessions', revenue: 45, percentage: 45 },
      { name: 'Assignment Help', revenue: 30, percentage: 30 },
      { name: 'Group Activities', revenue: 15, percentage: 15 },
      { name: 'Consultation', revenue: 10, percentage: 10 }
    ]
  });

  // User earnings statistics
  const [userStats, setUserStats] = useState({
    totalEarnings: 0,
    totalSessions: 0,
    averageEarning: 0,
    monthlyEarnings: 0,
    platformFeesPaid: 0
  });

  useEffect(() => {
    if (user) {
      fetchUserStats();
      fetchPlatformStats();
    }
  }, [user]);

  const fetchUserStats = async () => {
    try {
      // Phase 3 table: transaction_history
      const { data: transactions } = await supabase
        .from('transaction_history')
        .select('original_amount, platform_fee, final_amount')
        .eq('payee_id', user?.id)
        .eq('status', 'released');

      if (transactions) {
        const totalEarnings = transactions.reduce((sum, t) => sum + Number(t.original_amount), 0);
        const platformFees = transactions.reduce((sum, t) => sum + Number(t.platform_fee), 0);
        const netEarnings = totalEarnings - platformFees;
        
        setUserStats({
          totalEarnings: netEarnings,
          totalSessions: transactions.length,
          averageEarning: transactions.length > 0 ? netEarnings / transactions.length : 0,
          monthlyEarnings: netEarnings * 0.3, // Mock monthly calculation
          platformFeesPaid: platformFees
        });
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

  const fetchPlatformStats = async () => {
    try {
      // Phase 3 table: transaction_history (platform-wide stats)
      const { data: transactions } = await supabase
        .from('transaction_history')
        .select('original_amount, platform_fee, final_amount')
        .eq('status', 'released');

      if (transactions) {
        const totalRevenue = transactions.reduce((sum, t) => sum + Number(t.platform_fee), 0);
        const totalAmount = transactions.reduce((sum, t) => sum + Number(t.original_amount), 0);
        
        setPlatformStats({
          totalRevenue,
          totalTransactions: transactions.length,
          averageTransaction: transactions.length > 0 ? totalAmount / transactions.length : 0,
          monthlyGrowth: 15,
          topEarningCategories: [
            { name: 'Study Sessions', revenue: totalRevenue * 0.45, percentage: 45 },
            { name: 'Assignment Help', revenue: totalRevenue * 0.30, percentage: 30 },
            { name: 'Group Activities', revenue: totalRevenue * 0.15, percentage: 15 },
            { name: 'Consultation', revenue: totalRevenue * 0.10, percentage: 10 }
          ]
        });
      }
    } catch (error) {
      console.error('Error fetching platform stats:', error);
    }
  };

  const handlePayment = async (scenarioId: string) => {
    const scenario = paymentScenarios.find(s => s.id === scenarioId);
    if (!scenario) return;

    try {
      setLoading(true);
      
      // Create a mock session for payment
      const { data: session, error: sessionError } = await supabase
        .from('study_sessions')
        .insert([{
          title: `${scenario.name} Session`,
          description: `Payment for ${scenario.name}`,
          helper_id: user?.id,
          requester_id: user?.id, // Mock requester
          status: 'pending',
          session_date: new Date().toISOString(),
          duration: 60,
          price: scenario.baseAmount
        }])
        .select()
        .single();

      if (sessionError) throw sessionError;

      toast({
        title: "Payment Initiated",
        description: `Processing payment for ${scenario.name}`,
      });

      // In a real implementation, this would redirect to payment gateway
      console.log('Payment initiated for session:', session.id);
      
    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: "Payment Error",
        description: "Failed to initiate payment. Please try again.",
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <DollarSign className="h-6 w-6 mr-2 text-green-600" />
            Payment & Revenue System
          </h2>
          <p className="text-muted-foreground">
            Earn money while helping others learn
          </p>
        </div>
        <Badge className="bg-green-100 text-green-800">
          <TrendingUp className="h-4 w-4 mr-1" />
          Revenue System Active
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="scenarios">Payment Scenarios</TabsTrigger>
          <TabsTrigger value="earnings">Your Earnings</TabsTrigger>
          <TabsTrigger value="platform">Platform Revenue</TabsTrigger>
          <TabsTrigger value="calculator">Fee Calculator</TabsTrigger>
        </TabsList>

        {/* Payment Scenarios Tab */}
        <TabsContent value="scenarios" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Choose Payment Scenario</CardTitle>
              <CardDescription>
                Select the type of service you want to offer and see the revenue breakdown
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paymentScenarios.map((scenario) => (
                  <Card 
                    key={scenario.id}
                    className={`cursor-pointer transition-all ${
                      selectedScenario === scenario.id 
                        ? 'ring-2 ring-blue-500 bg-blue-50' 
                        : 'hover:shadow-md'
                    }`}
                    onClick={() => setSelectedScenario(scenario.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-2 mb-2">
                        {scenario.icon}
                        <h3 className="font-semibold">{scenario.name}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {scenario.description}
                      </p>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Base Price:</span>
                          <span className="font-medium">{formatRupiah(scenario.baseAmount)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Platform Fee:</span>
                          <span className="text-red-600">{scenario.platformFee}%</span>
                        </div>
                        <div className="flex justify-between text-sm font-medium">
                          <span>Your Earnings:</span>
                          <span className="text-green-600">
                            {formatRupiah(scenario.baseAmount - (scenario.baseAmount * scenario.platformFee / 100))}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 text-xs text-muted-foreground">
                        <strong>Examples:</strong>
                        <ul className="mt-1 space-y-1">
                          {scenario.examples.map((example, index) => (
                            <li key={index}>• {example}</li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Revenue Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue Breakdown</CardTitle>
              <CardDescription>
                Detailed breakdown of how the payment is distributed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-4">Payment Distribution</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Total Amount:</span>
                      <span className="font-medium">{formatRupiah(revenue.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Platform Fee ({revenue.platformFeePercentage}%):</span>
                      <span className="font-medium text-red-600">-{formatRupiah(revenue.platformRevenue)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Your Earnings:</span>
                      <span className="text-green-600">{formatRupiah(revenue.userEarnings)}</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      You keep {revenue.userPercentage.toFixed(1)}% of the total amount
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-4">Earnings Visualization</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Your Earnings</span>
                        <span>{revenue.userPercentage.toFixed(1)}%</span>
                      </div>
                      <Progress value={revenue.userPercentage} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Platform Fee</span>
                        <span>{revenue.platformFeePercentage}%</span>
                      </div>
                      <Progress value={revenue.platformFeePercentage} className="h-2 bg-red-100" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Button 
                  onClick={() => handlePayment(selectedScenario)}
                  disabled={loading}
                  className="w-full"
                  size="lg"
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Start Earning with {currentScenario.name}
                    </div>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Your Earnings Tab */}
        <TabsContent value="earnings" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{formatRupiah(userStats.totalEarnings)}</div>
                <p className="text-xs text-muted-foreground">
                  Lifetime earnings after platform fees
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userStats.totalSessions}</div>
                <p className="text-xs text-muted-foreground">
                  Completed sessions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Earnings</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(userStats.averageEarning)}</div>
                <p className="text-xs text-muted-foreground">
                  Per session average
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Earnings Breakdown</CardTitle>
              <CardDescription>
                Detailed view of your earnings and platform fees
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-4">Earnings Summary</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Total Sessions:</span>
                      <span className="font-medium">{userStats.totalSessions}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Average per Session:</span>
                      <span className="font-medium">{formatRupiah(userStats.averageEarning)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Platform Fees Paid:</span>
                      <span className="font-medium text-red-600">{formatRupiah(userStats.platformFeesPaid)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Monthly Average:</span>
                      <span className="font-medium">{formatRupiah(userStats.monthlyEarnings)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-4">Earnings Growth</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>This Month</span>
                        <span>{formatRupiah(userStats.monthlyEarnings)}</span>
                      </div>
                      <Progress value={70} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Last Month</span>
                        <span>{formatRupiah(userStats.monthlyEarnings * 0.8)}</span>
                      </div>
                      <Progress value={56} className="h-2" />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Platform Revenue Tab */}
        <TabsContent value="platform" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Platform Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(platformStats.totalRevenue)}</div>
                <p className="text-xs text-muted-foreground">
                  Total platform fees collected
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{platformStats.totalTransactions}</div>
                <p className="text-xs text-muted-foreground">
                  Successful payments processed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Growth</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">+{platformStats.monthlyGrowth}%</div>
                <p className="text-xs text-muted-foreground">
                  Revenue growth this month
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Revenue by Category</CardTitle>
              <CardDescription>
                Platform revenue breakdown by service category
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {platformStats.topEarningCategories.map((category, index) => (
                  <div key={index}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{category.name}</span>
                      <span>{formatRupiah(category.revenue)} ({category.percentage}%)</span>
                    </div>
                    <Progress value={category.percentage} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Fee Calculator Tab */}
        <TabsContent value="calculator" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="h-5 w-5 mr-2" />
                Platform Fee Calculator
              </CardTitle>
              <CardDescription>
                Calculate your earnings and platform fees for different amounts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="amount">Amount (IDR)</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={currentScenario.baseAmount}
                    onChange={(e) => {
                      const amount = parseInt(e.target.value) || 0;
                      setSelectedScenario(prev => {
                        const newScenario = { ...currentScenario, baseAmount: amount };
                        return newScenario.id;
                      });
                    }}
                    placeholder="Enter amount"
                    className="mt-1"
                  />
                  
                  <div className="mt-4 space-y-2">
                    <Label>Platform Fee Tier</Label>
                    <div className="flex space-x-2">
                      <Badge variant={currentScenario.platformFee === 5 ? "default" : "secondary"}>
                        Standard (5%)
                      </Badge>
                      <Badge variant={currentScenario.platformFee === 2 ? "default" : "secondary"}>
                        High Volume (2%)
                      </Badge>
                      <Badge variant={currentScenario.platformFee === 3 ? "default" : "secondary"}>
                        Premium (3%)
                      </Badge>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-4">Calculation Results</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Gross Amount:</span>
                      <span className="font-medium">{formatRupiah(revenue.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Platform Fee ({revenue.platformFeePercentage}%):</span>
                      <span className="font-medium text-red-600">-{formatRupiah(revenue.platformRevenue)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Net Earnings:</span>
                      <span className="text-green-600">{formatRupiah(revenue.userEarnings)}</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      You keep {revenue.userPercentage.toFixed(1)}% of the total amount
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Missing icon component
const BookOpen = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
); 