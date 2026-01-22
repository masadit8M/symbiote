import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Search, Users, HandHeart, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatRupiah } from '@/lib/utils';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  bio: string | null;
  major: string;
  avatar_url: string | null;
  location_address: string | null;
  pricing_type: string | null;
  pricing_amount: number | null;
}

const HelperMarketplace = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [helpers, setHelpers] = useState<Profile[]>([]);
  const [requesters, setRequesters] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSpecialty, setFilterSpecialty] = useState("all");
  const [activeTab, setActiveTab] = useState<"helpers" | "requesters">("helpers");

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, bio, major, avatar_url, location_address, pricing_type, pricing_amount')
        .neq('user_id', user?.id);

      if (error) throw error;

      // Transform data to match Profile interface
      const profiles = (data || []).map(profile => ({
        ...profile,
        pricing_type: profile.pricing_type || null,
        pricing_amount: profile.pricing_amount || null,
      }));

      // Filter helpers: users who have set a pricing type
      const activeHelpers = profiles.filter(p => p.pricing_type !== null && p.pricing_type !== '');
      
      // Filter requesters: users who haven't set a pricing type (or we could show everyone here)
      // For now, let's assume requesters are those who aren't helpers, or just everyone looking for help
      const activeRequesters = profiles.filter(p => p.pricing_type === null || p.pricing_type === '');

      setHelpers(activeHelpers);
      setRequesters(activeRequesters);
    } catch (error) {
      console.error('Error fetching profiles:', error);
      toast({
        title: "Error",
        description: "Failed to load profiles",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const handleContactUser = (userId: string) => {
    navigate(`/create-session?helper=${userId}`);
  };

  const filterProfiles = (profiles: Profile[]) => {
    return profiles.filter(profile => {
      const matchesSearch = 
        profile.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        profile.major.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (profile.bio && profile.bio.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesSpecialty = filterSpecialty === "all" || profile.major === filterSpecialty;

      return matchesSearch && matchesSpecialty;
    });
  };

  const uniqueSpecialties = [...new Set([...helpers, ...requesters].map(p => p.major))];

  const renderProfileCard = (profile: Profile, isHelper: boolean) => (
    <Card key={profile.id} className={`hover:shadow-lg transition-shadow ${isHelper ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start space-x-3">
          <Avatar className="h-16 w-16">
            {profile.avatar_url && (
              <AvatarImage 
                src={profile.avatar_url} 
                alt={profile.full_name}
                className="object-cover"
              />
            )}
            <AvatarFallback className={`text-lg ${isHelper ? 'bg-green-600 text-white' : 'bg-orange-600 text-white'}`}>
              {getInitials(profile.full_name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg truncate">{profile.full_name}</CardTitle>
            <p className="text-sm text-muted-foreground">{profile.email}</p>
            <p className="text-xs text-muted-foreground">{profile.major}</p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {profile.bio && (
          <div>
            <p className="text-xs font-medium mb-1">{isHelper ? 'Expertise' : 'What I need help with'}</p>
            <p className="text-sm text-muted-foreground line-clamp-3">{profile.bio}</p>
          </div>
        )}

        <div>
          <p className="text-xs font-medium mb-1">Specialty</p>
          <Badge variant="secondary" className="text-xs">
            {profile.major}
          </Badge>
        </div>

        <div>
          <p className="text-xs font-medium mb-1">Pricing</p>
          <div className="flex items-center space-x-2">
            {profile.pricing_type === 'free' && (
              <Badge variant="outline" className="text-xs text-green-600">Free</Badge>
            )}
            {profile.pricing_type === 'hourly' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/hour</Badge>
            )}
            {profile.pricing_type === 'daily' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/day</Badge>
            )}
            {profile.pricing_type === 'weekly' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/week</Badge>
            )}
            {profile.pricing_type === 'monthly' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/month</Badge>
            )}
            {profile.pricing_type === 'per_event' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/event</Badge>
            )}
            {profile.pricing_type === 'per_session' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/session</Badge>
            )}
            {profile.pricing_type === 'per_activity' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)}/activity</Badge>
            )}
            {profile.pricing_type === 'voluntary' && (
              <Badge variant="outline" className="text-xs text-purple-600">Voluntary Contributions</Badge>
            )}
            {profile.pricing_type === 'fixed' && profile.pricing_amount && (
              <Badge variant="outline" className="text-xs">Rp {formatRupiah(profile.pricing_amount)} (Fixed)</Badge>
            )}
            {!profile.pricing_type && (
              <Badge variant="outline" className="text-xs text-muted-foreground">Not specified</Badge>
            )}
          </div>
        </div>

        {profile.location_address && (
          <p className="text-xs text-muted-foreground">{profile.location_address}</p>
        )}

        <Button 
          size="sm" 
          className={`w-full ${isHelper ? 'bg-green-600 hover:bg-green-700' : 'bg-orange-600 hover:bg-orange-700'}`}
          onClick={() => handleContactUser(profile.id)}
        >
          <MessageSquare className="h-4 w-4 mr-1" />
          {isHelper ? 'Request Help' : 'Offer Help'}
        </Button>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const filteredHelpers = filterProfiles(helpers);
  const filteredRequesters = filterProfiles(requesters);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <h1 className="text-2xl font-bold text-primary">Helper Marketplace</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Tab Navigation */}
        <div className="flex mb-6 bg-muted rounded-lg p-1">
          <Button
            variant={activeTab === "helpers" ? "default" : "ghost"}
            className={`flex-1 ${activeTab === "helpers" ? 'bg-green-600 hover:bg-green-700' : ''}`}
            onClick={() => setActiveTab("helpers")}
          >
            <HandHeart className="h-4 w-4 mr-2" />
            Helpers ({filteredHelpers.length})
          </Button>
          <Button
            variant={activeTab === "requesters" ? "default" : "ghost"}
            className={`flex-1 ${activeTab === "requesters" ? 'bg-orange-600 hover:bg-orange-700' : ''}`}
            onClick={() => setActiveTab("requesters")}
          >
            <Users className="h-4 w-4 mr-2" />
            Requesters ({filteredRequesters.length})
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, specialty, or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={filterSpecialty} onValueChange={setFilterSpecialty}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Filter by specialty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Specialties</SelectItem>
                {uniqueSpecialties.map(specialty => (
                  <SelectItem key={specialty} value={specialty}>
                    {specialty}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Helper Description */}
        <div className="mb-6">
          {activeTab === "helpers" ? (
            <Card className="bg-green-50 border-green-200">
              <CardHeader>
                <CardTitle className="text-green-800 flex items-center">
                  <HandHeart className="h-5 w-5 mr-2" />
                  Helpers - People Who Can Help You
                </CardTitle>
                <CardDescription className="text-green-700">
                  Browse people who offer their expertise and services to help others. 
                  They list their skills, experience, and pricing to earn money by helping with various tasks.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <Card className="bg-orange-50 border-orange-200">
              <CardHeader>
                <CardTitle className="text-orange-800 flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Requesters - People Who Need Help
                </CardTitle>
                <CardDescription className="text-orange-700">
                  Browse people who are looking for assistance with various tasks. 
                  They describe what they need help with and what they're willing to pay for the service.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>

        {/* Profile Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeTab === "helpers" 
            ? filteredHelpers.map((profile) => renderProfileCard(profile, true))
            : filteredRequesters.map((profile) => renderProfileCard(profile, false))
          }
        </div>

        {/* No Results */}
        {((activeTab === "helpers" && filteredHelpers.length === 0) || 
          (activeTab === "requesters" && filteredRequesters.length === 0)) && (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              No {activeTab} found matching your criteria
            </p>
            <Button onClick={() => {
              setSearchQuery("");
              setFilterSpecialty("all");
            }}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HelperMarketplace;