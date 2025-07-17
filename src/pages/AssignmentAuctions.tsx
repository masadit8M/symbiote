import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, DollarSign, GraduationCap, MapPin, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

interface AssignmentAuction {
  id: string;
  title: string;
  description: string;
  subject: string;
  difficulty_level: string;
  budget_min: number;
  budget_max: number;
  preferred_major?: string;
  preferred_age_min?: number;
  preferred_age_max?: number;
  preferred_city?: string;
  preferred_university?: string;
  expires_at: string;
  created_at: string;
  requester_id: string;
  profiles?: {
    full_name: string;
    university: string;
    major: string;
  } | null;
}

export default function AssignmentAuctions() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [auctions, setAuctions] = useState<AssignmentAuction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");

  useEffect(() => {
    fetchAuctions();
  }, []);

  const fetchAuctions = async () => {
    try {
      const { data, error } = await supabase
        .from("assignment_auctions")
        .select(`
          *,
          profiles!requester_id (
            full_name,
            university,
            major
          )
        `)
        .eq("status", "open")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAuctions((data as unknown as AssignmentAuction[]) || []);
    } catch (error) {
      console.error("Error fetching auctions:", error);
      toast({
        title: "Error",
        description: "Failed to load assignment auctions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceBid = async (auctionId: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to place a bid",
        variant: "destructive",
      });
      return;
    }
    
    // Navigate to bid placement page (to be implemented)
    toast({
      title: "Coming Soon",
      description: "Bid placement feature will be available soon",
    });
  };

  const filteredAuctions = auctions.filter((auction) => {
    const matchesSearch = 
      auction.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      auction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      auction.subject.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSubject = !subjectFilter || auction.subject === subjectFilter;
    const matchesDifficulty = !difficultyFilter || auction.difficulty_level === difficultyFilter;
    
    return matchesSearch && matchesSubject && matchesDifficulty;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner": return "bg-green-100 text-green-800";
      case "intermediate": return "bg-yellow-100 text-yellow-800";
      case "advanced": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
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
        <h1 className="text-3xl font-bold">Assignment Auctions</h1>
        <p className="text-muted-foreground">
          Find assignments to help with or post your own for assistance
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Input
          placeholder="Search assignments..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Select value={subjectFilter} onValueChange={setSubjectFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All subjects" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All subjects</SelectItem>
            <SelectItem value="Mathematics">Mathematics</SelectItem>
            <SelectItem value="Physics">Physics</SelectItem>
            <SelectItem value="Chemistry">Chemistry</SelectItem>
            <SelectItem value="Computer Science">Computer Science</SelectItem>
            <SelectItem value="Engineering">Engineering</SelectItem>
            <SelectItem value="Literature">Literature</SelectItem>
            <SelectItem value="History">History</SelectItem>
            <SelectItem value="Economics">Economics</SelectItem>
          </SelectContent>
        </Select>
        <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All difficulties" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All difficulties</SelectItem>
            <SelectItem value="beginner">Beginner</SelectItem>
            <SelectItem value="intermediate">Intermediate</SelectItem>
            <SelectItem value="advanced">Advanced</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={fetchAuctions}>Refresh</Button>
      </div>

      {/* Auction Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAuctions.map((auction) => (
          <Card key={auction.id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">{auction.title}</CardTitle>
                <Badge className={getDifficultyColor(auction.difficulty_level)}>
                  {auction.difficulty_level}
                </Badge>
              </div>
              <CardDescription>
                <div className="flex items-center gap-1">
                  <GraduationCap className="h-4 w-4" />
                  {auction.subject}
                </div>
              </CardDescription>
            </CardHeader>
            
            <CardContent className="flex-1 space-y-4">
              <p className="text-sm text-muted-foreground line-clamp-3">
                {auction.description}
              </p>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4" />
                  <span>
                    ${auction.budget_min.toLocaleString()} - ${auction.budget_max.toLocaleString()}
                  </span>
                </div>
                
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4" />
                  <span>
                    Expires {formatDistanceToNow(new Date(auction.expires_at), { addSuffix: true })}
                  </span>
                </div>
                
                {auction.profiles && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4" />
                    <span>{auction.profiles.full_name}</span>
                    <span className="text-muted-foreground">
                      • {auction.profiles.university}
                    </span>
                  </div>
                )}
                
                {auction.preferred_city && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4" />
                    <span>{auction.preferred_city}</span>
                  </div>
                )}
              </div>
              
              {/* Preferences */}
              {(auction.preferred_major || auction.preferred_age_min || auction.preferred_university) && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Preferences:</p>
                  <div className="flex flex-wrap gap-1">
                    {auction.preferred_major && (
                      <Badge variant="outline" className="text-xs">
                        {auction.preferred_major}
                      </Badge>
                    )}
                    {auction.preferred_age_min && (
                      <Badge variant="outline" className="text-xs">
                        Age {auction.preferred_age_min}-{auction.preferred_age_max || "∞"}
                      </Badge>
                    )}
                    {auction.preferred_university && (
                      <Badge variant="outline" className="text-xs">
                        {auction.preferred_university}
                      </Badge>
                    )}
                  </div>
                </div>
              )}
              
              <Button 
                className="w-full" 
                onClick={() => handlePlaceBid(auction.id)}
                disabled={auction.requester_id === user?.id}
              >
                {auction.requester_id === user?.id ? "Your Auction" : "Place Bid"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {filteredAuctions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No assignment auctions found matching your criteria.
          </p>
        </div>
      )}
    </div>
  );
}