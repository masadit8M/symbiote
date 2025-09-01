import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  DollarSign, 
  Clock, 
  Users, 
  BookOpen, 
  Target, 
  TrendingUp,
  Shield,
  Zap,
  Star,
  Crown,
  Calculator,
  Info,
  Calendar,
  Heart,
  CheckCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PricingTier {
  id: string;
  name: string;
  description: string;
  platformFee: number;
  features: string[];
  color: string;
  icon: React.ReactNode;
}

interface PricingModel {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  examples: string[];
}

export default function PricingOptions() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pricing');

  // Pricing configuration
  const [pricingConfig, setPricingConfig] = useState({
    pricingType: profile?.pricing_type || 'hourly',
    baseAmount: profile?.pricing_amount || 50000,
    minAmount: 10000,
    maxAmount: 1000000,
    autoAccept: true,
    requireVerification: false,
    dynamicPricing: false,
    bulkDiscount: false,
    premiumFeatures: profile?.premium_features || false
  });

  // Platform fee tiers
  const pricingTiers: PricingTier[] = [
    {
      id: 'standard',
      name: 'Standard',
      description: 'Basic platform access',
      platformFee: 5,
      features: ['Standard support', 'Basic analytics', 'Standard payout time'],
      color: 'bg-gray-100 text-gray-800',
      icon: <Users className="h-5 w-5" />
    },
    {
      id: 'high-volume',
      name: 'High Volume',
      description: 'For active users (50+ transactions)',
      platformFee: 2,
      features: ['Priority support', 'Advanced analytics', 'Faster payouts', 'Reduced fees'],
      color: 'bg-blue-100 text-blue-800',
      icon: <TrendingUp className="h-5 w-5" />
    },
    {
      id: 'premium',
      name: 'Premium',
      description: 'Premium features and lowest fees',
      platformFee: 3,
      features: ['24/7 support', 'Premium analytics', 'Instant payouts', 'Custom branding', 'API access'],
      color: 'bg-yellow-100 text-yellow-800',
      icon: <Crown className="h-5 w-5" />
    }
  ];

  // Pricing models
  const pricingModels: PricingModel[] = [
    {
      id: 'hourly',
      name: 'Per Hour',
      description: 'Charge by the hour for tutoring sessions',
      icon: <Clock className="h-5 w-5" />,
      examples: ['Tutoring sessions', 'Consultation calls', 'Workshop facilitation']
    },
    {
      id: 'per_session',
      name: 'Per Session',
      description: 'Fixed price per session regardless of duration',
      icon: <BookOpen className="h-5 w-5" />,
      examples: ['Study sessions', 'Assignment help', 'Project guidance']
    },
    {
      id: 'per_activity',
      name: 'Per Activity',
      description: 'Charge per activity or assignment',
      icon: <Target className="h-5 w-5" />,
      examples: ['Assignment completion', 'Project work', 'Research assistance']
    },
    {
      id: 'daily',
      name: 'Per Day',
      description: 'Daily rate for extended projects',
      icon: <Calendar className="h-5 w-5" />,
      examples: ['Full-day workshops', 'Intensive study programs', 'Project management']
    },
    {
      id: 'weekly',
      name: 'Per Week',
      description: 'Weekly packages for ongoing support',
      icon: <Calendar className="h-5 w-5" />,
      examples: ['Weekly tutoring', 'Course support', 'Mentorship programs']
    },
    {
      id: 'monthly',
      name: 'Per Month',
      description: 'Monthly subscription for regular services',
      icon: <Calendar className="h-5 w-5" />,
      examples: ['Monthly tutoring', 'Academic coaching', 'Study group leadership']
    },
    {
      id: 'fixed',
      name: 'Fixed Amount',
      description: 'Set a fixed price for your services',
      icon: <DollarSign className="h-5 w-5" />,
      examples: ['One-time services', 'Custom packages', 'Specialized assistance']
    },
    {
      id: 'voluntary',
      name: 'Voluntary Contributions',
      description: 'Let students pay what they can afford',
      icon: <Heart className="h-5 w-5" />,
      examples: ['Community support', 'Charitable tutoring', 'Flexible pricing']
    }
  ];

  // Calculate current user tier
  const getUserTier = (): PricingTier => {
    if (profile?.premium_features) {
      return pricingTiers.find(tier => tier.id === 'premium') || pricingTiers[0];
    } else if (profile?.total_transactions && profile.total_transactions >= 50) {
      return pricingTiers.find(tier => tier.id === 'high-volume') || pricingTiers[0];
    }
    return pricingTiers[0]; // Standard
  };

  const currentTier = getUserTier();

  // Calculate earnings example
  const calculateEarnings = (amount: number, sessions: number = 1) => {
    const platformFee = (amount * currentTier.platformFee) / 100;
    const netEarnings = amount - platformFee;
    const totalEarnings = netEarnings * sessions;
    const totalFees = platformFee * sessions;
    
    return {
      gross: amount * sessions,
      net: totalEarnings,
      fees: totalFees,
      percentage: ((netEarnings / (amount * sessions)) * 100).toFixed(1)
    };
  };

  const earningsExample = calculateEarnings(pricingConfig.baseAmount, 10);

  const handleSavePricing = async () => {
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          pricing_type: pricingConfig.pricingType,
          pricing_amount: pricingConfig.baseAmount,
          platform_fee_percentage: currentTier.platformFee,
          premium_features: pricingConfig.premiumFeatures
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Pricing Updated",
        description: "Your pricing settings have been saved successfully.",
      });

      refreshProfile();
    } catch (error) {
      console.error('Error saving pricing:', error);
      toast({
        title: "Error",
        description: "Failed to save pricing settings.",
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
            Pricing & Revenue
          </h2>
          <p className="text-muted-foreground">
            Set your pricing and maximize your earnings
          </p>
        </div>
        <Badge className={currentTier.color}>
          {currentTier.icon}
          <span className="ml-1">{currentTier.name} Tier</span>
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pricing">Pricing Models</TabsTrigger>
          <TabsTrigger value="tiers">Platform Tiers</TabsTrigger>
          <TabsTrigger value="earnings">Earnings Calculator</TabsTrigger>
        </TabsList>

        {/* Pricing Models Tab */}
        <TabsContent value="pricing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Choose Your Pricing Model</CardTitle>
              <CardDescription>
                Select how you want to charge for your services
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pricingModels.map((model) => (
                  <Card 
                    key={model.id}
                    className={`cursor-pointer transition-all ${
                      pricingConfig.pricingType === model.id 
                        ? 'ring-2 ring-blue-500 bg-blue-50' 
                        : 'hover:shadow-md'
                    }`}
                    onClick={() => setPricingConfig(prev => ({ ...prev, pricingType: model.id }))}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-2 mb-2">
                        {model.icon}
                        <h3 className="font-semibold">{model.name}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {model.description}
                      </p>
                      <div className="text-xs text-muted-foreground">
                        <strong>Examples:</strong>
                        <ul className="mt-1 space-y-1">
                          {model.examples.map((example, index) => (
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

          {/* Pricing Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Pricing Configuration</CardTitle>
              <CardDescription>
                Set your base pricing and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="baseAmount">Base Amount (IDR)</Label>
                  <Input
                    id="baseAmount"
                    type="number"
                    value={pricingConfig.baseAmount}
                    onChange={(e) => setPricingConfig(prev => ({ 
                      ...prev, 
                      baseAmount: parseInt(e.target.value) || 0 
                    }))}
                    placeholder="50000"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Your base price per {pricingConfig.pricingType.replace('_', ' ')}
                  </p>
                </div>

                <div>
                  <Label htmlFor="platformFee">Platform Fee</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Input
                      id="platformFee"
                      type="number"
                      value={currentTier.platformFee}
                      disabled
                      className="bg-gray-50"
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {currentTier.name} tier rate
                  </p>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-medium">Payment Preferences</h3>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="autoAccept">Auto-accept payments</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically accept payments without manual confirmation
                    </p>
                  </div>
                  <Switch
                    id="autoAccept"
                    checked={pricingConfig.autoAccept}
                    onCheckedChange={(checked) => setPricingConfig(prev => ({ 
                      ...prev, 
                      autoAccept: checked 
                    }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="requireVerification">Require verification</Label>
                    <p className="text-sm text-muted-foreground">
                      Require payment verification before releasing escrow
                    </p>
                  </div>
                  <Switch
                    id="requireVerification"
                    checked={pricingConfig.requireVerification}
                    onCheckedChange={(checked) => setPricingConfig(prev => ({ 
                      ...prev, 
                      requireVerification: checked 
                    }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="dynamicPricing">Dynamic pricing</Label>
                    <p className="text-sm text-muted-foreground">
                      Adjust prices based on demand and availability
                    </p>
                  </div>
                  <Switch
                    id="dynamicPricing"
                    checked={pricingConfig.dynamicPricing}
                    onCheckedChange={(checked) => setPricingConfig(prev => ({ 
                      ...prev, 
                      dynamicPricing: checked 
                    }))}
                  />
                </div>
              </div>

              <Button onClick={handleSavePricing} disabled={loading} className="w-full">
                {loading ? 'Saving...' : 'Save Pricing Configuration'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Platform Tiers Tab */}
        <TabsContent value="tiers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Platform Fee Tiers</CardTitle>
              <CardDescription>
                Different tiers offer different platform fees and features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {pricingTiers.map((tier) => (
                  <Card 
                    key={tier.id}
                    className={`relative ${
                      currentTier.id === tier.id ? 'ring-2 ring-blue-500' : ''
                    }`}
                  >
                    {currentTier.id === tier.id && (
                      <Badge className="absolute -top-2 -right-2 bg-blue-500 text-white">
                        Current
                      </Badge>
                    )}
                    <CardHeader>
                      <div className="flex items-center space-x-2">
                        {tier.icon}
                        <CardTitle className="text-lg">{tier.name}</CardTitle>
                      </div>
                      <CardDescription>{tier.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold mb-4">
                        {tier.platformFee}%
                        <span className="text-sm font-normal text-muted-foreground"> platform fee</span>
                      </div>
                      <ul className="space-y-2 mb-6">
                        {tier.features.map((feature, index) => (
                          <li key={index} className="flex items-center text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      {tier.id === 'premium' && (
                        <Button 
                          className="w-full" 
                          variant={currentTier.id === tier.id ? "outline" : "default"}
                          disabled={currentTier.id === tier.id}
                          onClick={() => {
                            setPricingConfig(prev => ({ ...prev, premiumFeatures: true }));
                            toast({
                              title: "Premium Activated",
                              description: "Premium features have been enabled!",
                            });
                          }}
                        >
                          {currentTier.id === tier.id ? 'Current Plan' : 'Upgrade to Premium'}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tier Requirements */}
          <Card>
            <CardHeader>
              <CardTitle>Tier Requirements</CardTitle>
              <CardDescription>
                How to qualify for different platform fee tiers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Users className="h-5 w-5 text-gray-500" />
                    <div>
                      <h4 className="font-medium">Standard Tier</h4>
                      <p className="text-sm text-muted-foreground">Default tier for all users</p>
                    </div>
                  </div>
                  <Badge variant="secondary">5% fee</Badge>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <TrendingUp className="h-5 w-5 text-blue-500" />
                    <div>
                      <h4 className="font-medium">High Volume Tier</h4>
                      <p className="text-sm text-muted-foreground">50+ completed transactions</p>
                    </div>
                  </div>
                  <Badge className="bg-blue-100 text-blue-800">2% fee</Badge>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Crown className="h-5 w-5 text-yellow-500" />
                    <div>
                      <h4 className="font-medium">Premium Tier</h4>
                      <p className="text-sm text-muted-foreground">Premium subscription required</p>
                    </div>
                  </div>
                  <Badge className="bg-yellow-100 text-yellow-800">3% fee</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Earnings Calculator Tab */}
        <TabsContent value="earnings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="h-5 w-5 mr-2" />
                Earnings Calculator
              </CardTitle>
              <CardDescription>
                See how much you can earn with different pricing and session counts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-4">Earnings Breakdown</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Base Price:</span>
                      <span className="font-medium">{formatRupiah(pricingConfig.baseAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Platform Fee ({currentTier.platformFee}%):</span>
                      <span className="font-medium text-red-600">-{formatRupiah(earningsExample.fees)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold">
                      <span>Net Earnings:</span>
                      <span className="text-green-600">{formatRupiah(earningsExample.net)}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      You keep {earningsExample.percentage}% of your earnings
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-4">Projected Earnings (10 sessions)</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Gross Revenue:</span>
                      <span className="font-medium">{formatRupiah(earningsExample.gross)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Total Platform Fees:</span>
                      <span className="font-medium text-red-600">-{formatRupiah(earningsExample.fees)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Total Net Earnings:</span>
                      <span className="text-green-600">{formatRupiah(earningsExample.net)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              <div>
                <h3 className="font-medium mb-4">Earnings Scenarios</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[5, 10, 20].map((sessions) => {
                    const scenario = calculateEarnings(pricingConfig.baseAmount, sessions);
                    return (
                      <Card key={sessions}>
                        <CardContent className="p-4">
                          <h4 className="font-medium mb-2">{sessions} Sessions</h4>
                          <div className="text-2xl font-bold text-green-600 mb-1">
                            {formatRupiah(scenario.net)}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Net earnings after {currentTier.platformFee}% fee
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 