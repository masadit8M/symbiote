import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, User, HandHeart, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface Profile {
  id: string;
  full_name: string;
  email: string;
  bio?: string;
  major: string;
  location_address?: string;
  pricing_type?: string;
  pricing_amount?: number;
  user_id: string;
}

interface TimelineEntry {
  id: string;
  type: 'helper' | 'requester';
  profile: Profile;
  isHelper: boolean;
}

export default function AssignmentAuctions() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("");

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .not("pricing_type", "is", null)
        .not("pricing_amount", "is", null)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProfiles(data || []);
    } catch (error) {
      console.error("Error fetching profiles:", error);
      toast({
        title: "Error",
        description: "Failed to load marketplace",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleContact = async (profileId: string, isHelper: boolean) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to contact helpers and requesters",
        variant: "destructive",
      });
      return;
    }
    
    // Navigate to messages page
    navigate('/messages');
    toast({
      title: "Contact Feature",
      description: `You can now message this ${isHelper ? 'helper' : 'requester'}`,
    });
  };

  const filteredProfiles = profiles.filter((profile) => {
    const matchesSearch = 
      profile.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.major.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (profile.bio && profile.bio.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesLocation = !locationFilter || 
      (profile.location_address && profile.location_address.toLowerCase().includes(locationFilter.toLowerCase()));
    const matchesSpecialty = !specialtyFilter || profile.major === specialtyFilter;
    
    return matchesSearch && matchesLocation && matchesSpecialty;
  });

  const formatPricing = (pricingType?: string, pricingAmount?: number) => {
    if (pricingType === "free") return "Free";
    if (!pricingAmount) return "Contact for pricing";
    return `$${pricingAmount}/${pricingType}`;
  };

  const getCity = (address?: string) => {
    if (!address) return "Location not specified";
    const parts = address.split(',');
    return parts[parts.length - 2]?.trim() || parts[0];
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-20 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Helper & Requester Network</h1>
        <p className="text-muted-foreground">
          Connect with helpers who can assist you or offer your services to those in need
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Input
          placeholder="Search people..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Input
          placeholder="Filter by city..."
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
        />
        <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All specialties" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All specialties</SelectItem>
            <SelectItem value="Mathematics">Mathematics</SelectItem>
            <SelectItem value="Physics">Physics</SelectItem>
            <SelectItem value="Chemistry">Chemistry</SelectItem>
            <SelectItem value="Computer Science">Computer Science</SelectItem>
            <SelectItem value="Engineering">Engineering</SelectItem>
            <SelectItem value="Literature">Literature</SelectItem>
            <SelectItem value="History">History</SelectItem>
            <SelectItem value="Economics">Economics</SelectItem>
            <SelectItem value="Business">Business</SelectItem>
            <SelectItem value="Design">Design</SelectItem>
            <SelectItem value="Marketing">Marketing</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={fetchProfiles}>Refresh</Button>
      </div>

      {/* Timeline Feed */}
      <div className="space-y-4">
        {filteredProfiles.map((profile) => {
          const isHelper = profile.pricing_type && profile.pricing_amount !== undefined;
          return (
            <Card 
              key={profile.id} 
              className={`border-l-4 ${isHelper ? 'border-l-green-500 bg-green-50' : 'border-l-orange-500 bg-orange-50'}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${isHelper ? 'bg-green-100' : 'bg-orange-100'}`}>
                      {isHelper ? (
                        <HandHeart className={`h-5 w-5 ${isHelper ? 'text-green-600' : 'text-orange-600'}`} />
                      ) : (
                        <Users className={`h-5 w-5 ${isHelper ? 'text-green-600' : 'text-orange-600'}`} />
                      )}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{profile.full_name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{profile.email}</p>
                    </div>
                  </div>
                  <Badge variant={isHelper ? "default" : "secondary"} className="text-xs">
                    {isHelper ? "Helper" : "Requester"}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{getCity(profile.location_address)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.major}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 font-medium">
                    <span className={isHelper ? 'text-green-600' : 'text-orange-600'}>
                      {formatPricing(profile.pricing_type, profile.pricing_amount)}
                    </span>
                  </div>
                </div>
                
                {profile.bio && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {profile.bio}
                  </p>
                )}
                
                <div className="flex justify-end">
                  <Button 
                    size="sm"
                    variant={isHelper ? "default" : "outline"}
                    onClick={() => handleContact(profile.id, isHelper)}
                    disabled={profile.user_id === user?.id}
                    className={isHelper ? 'bg-green-600 hover:bg-green-700' : 'border-orange-500 text-orange-600 hover:bg-orange-50'}
                  >
                    {profile.user_id === user?.id ? (
                      "Your Profile"
                    ) : isHelper ? (
                      "I need your help"
                    ) : (
                      "I will help"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      
      {filteredProfiles.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No helpers or requesters found matching your criteria.
          </p>
        </div>
      )}
    </div>
  );
}