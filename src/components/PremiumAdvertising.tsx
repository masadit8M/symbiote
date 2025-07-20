import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  Star, 
  Zap, 
  Target, 
  DollarSign, 
  Clock, 
  Eye,
  Crown
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PremiumAdvertisingProps {
  postId?: string;
  postType?: 'helper_available' | 'requester_needs_help';
  currentPosition?: number;
  onBoost?: () => void;
}

export default function PremiumAdvertising({ 
  postId, 
  postType, 
  currentPosition = 0,
  onBoost 
}: PremiumAdvertisingProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const advertisingOptions = [
    {
      id: 'boost',
      name: 'Post Boost',
      description: 'Move your post to the top of the feed for 24 hours',
      price: 5,
      icon: TrendingUp,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      features: ['24-hour top placement', '2x more visibility', 'Priority in search']
    },
    {
      id: 'featured',
      name: 'Featured Post',
      description: 'Premium placement with special highlighting',
      price: 15,
      icon: Star,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      features: ['7-day featured placement', 'Special highlighting', '3x more visibility', 'Analytics dashboard']
    },
    {
      id: 'premium',
      name: 'Premium Package',
      description: 'Maximum visibility with advanced features',
      price: 30,
      icon: Crown,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      features: ['14-day premium placement', 'Maximum visibility', 'Priority support', 'Advanced analytics', 'Custom targeting']
    }
  ];

  const handlePurchase = async (option: typeof advertisingOptions[0]) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to purchase advertising",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // TODO: Integrate with payment system
      // For now, just show a success message
      console.log('Purchasing advertising:', {
        userId: user.id,
        postId,
        option: option.id,
        price: option.price
      });

      toast({
        title: "Purchase Successful!",
        description: `Your ${option.name} has been activated. Your post will be boosted shortly.`,
      });

      onBoost?.();
    } catch (error) {
      console.error('Error purchasing advertising:', error);
      toast({
        title: "Purchase Failed",
        description: "There was an error processing your purchase. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getPositionColor = (position: number) => {
    if (position <= 3) return 'text-green-600';
    if (position <= 10) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Current Status */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center text-blue-800">
            <Target className="h-5 w-5 mr-2" />
            Your Post Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{currentPosition}</div>
              <div className="text-sm text-blue-600">Current Position</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">0</div>
              <div className="text-sm text-green-600">Views Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">0</div>
              <div className="text-sm text-purple-600">Engagements</div>
            </div>
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Feed Position</span>
              <span className={getPositionColor(currentPosition)}>
                {currentPosition <= 3 ? 'Top' : currentPosition <= 10 ? 'Good' : 'Needs Boost'}
              </span>
            </div>
            <Progress 
              value={Math.max(0, 100 - (currentPosition * 5))} 
              className="h-2"
            />
          </div>
        </CardContent>
      </Card>

      {/* Advertising Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {advertisingOptions.map((option) => (
          <Card 
            key={option.id} 
            className={`${option.bgColor} ${option.borderColor} hover:shadow-lg transition-shadow cursor-pointer`}
          >
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <option.icon className={`h-5 w-5 mr-2 ${option.color}`} />
                  <span className={option.color}>{option.name}</span>
                </div>
                <Badge variant="secondary" className="bg-white">
                  ${option.price}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">{option.description}</p>
              
              <ul className="space-y-2">
                {option.features.map((feature, index) => (
                  <li key={index} className="flex items-center text-sm">
                    <Zap className="h-3 w-3 mr-2 text-green-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handlePurchase(option)}
                disabled={isLoading}
                className={`w-full ${option.color.replace('text-', 'bg-')} hover:opacity-90`}
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Purchase ${option.price}
                  </div>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Benefits Section */}
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
        <CardContent className="pt-6">
          <h4 className="font-medium text-green-800 mb-4 flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Why Boost Your Post?
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center text-sm">
                <Eye className="h-4 w-4 mr-2 text-blue-500" />
                <span>Increase visibility by up to 300%</span>
              </div>
              <div className="flex items-center text-sm">
                <Target className="h-4 w-4 mr-2 text-green-500" />
                <span>Reach more potential clients/helpers</span>
              </div>
              <div className="flex items-center text-sm">
                <Star className="h-4 w-4 mr-2 text-yellow-500" />
                <span>Build credibility with premium placement</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center text-sm">
                <TrendingUp className="h-4 w-4 mr-2 text-purple-500" />
                <span>Faster response times from users</span>
              </div>
              <div className="flex items-center text-sm">
                <DollarSign className="h-4 w-4 mr-2 text-green-500" />
                <span>Higher conversion rates</span>
              </div>
              <div className="flex items-center text-sm">
                <Clock className="h-4 w-4 mr-2 text-blue-500" />
                <span>24/7 visibility during boost period</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <Card className="bg-orange-50 border-orange-200">
        <CardContent className="pt-6">
          <h4 className="font-medium text-orange-800 mb-2">💡 Pro Tips</h4>
          <ul className="text-sm text-orange-700 space-y-1">
            <li>• Boost during peak hours (9 AM - 6 PM) for maximum visibility</li>
            <li>• Use clear, detailed descriptions to attract better matches</li>
            <li>• Respond quickly to inquiries to maintain your boosted position</li>
            <li>• Consider the Featured Post option for longer-term visibility</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
} 