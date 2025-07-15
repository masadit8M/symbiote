import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Search, MapPin, Star, MessageSquare, Filter } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Profile {
  id: string;
  full_name: string;
  university: string;
  major: string;
  expertise_areas: string[];
  bio: string | null;
  avatar_url: string | null;
  year_of_study: number | null;
  location_address: string | null;
  preferred_meeting_type: 'in_person' | 'virtual' | 'both' | null;
}

const BrowseStudents = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUniversity, setFilterUniversity] = useState("all");
  const [filterMeetingType, setFilterMeetingType] = useState("all");

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('user_id', user?.id); // Exclude current user

      if (error) throw error;
      setProfiles(data || []);
    } catch (error) {
      console.error('Error fetching profiles:', error);
      toast({
        title: "Error",
        description: "Failed to load student profiles",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const filteredProfiles = profiles.filter(profile => {
    const matchesSearch = 
      profile.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.major.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.university.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.expertise_areas.some(area => 
        area.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesUniversity = filterUniversity === "all" || profile.university === filterUniversity;
    const matchesMeetingType = filterMeetingType === "all" || profile.preferred_meeting_type === filterMeetingType;

    return matchesSearch && matchesUniversity && matchesMeetingType;
  });

  const uniqueUniversities = [...new Set(profiles.map(p => p.university))];

  const handleStartStudySession = (partnerId: string) => {
    navigate(`/create-session?helper=${partnerId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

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
            <h1 className="text-2xl font-bold text-primary">Browse Students</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, major, or expertise..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={filterUniversity} onValueChange={setFilterUniversity}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Filter by university" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Universities</SelectItem>
                {uniqueUniversities.map(university => (
                  <SelectItem key={university} value={university}>
                    {university}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterMeetingType} onValueChange={setFilterMeetingType}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Meeting type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="in_person">In Person</SelectItem>
                <SelectItem value="virtual">Virtual</SelectItem>
                <SelectItem value="both">Both</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <p className="text-muted-foreground">
            Found {filteredProfiles.length} student{filteredProfiles.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Student Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProfiles.map((profile) => (
            <Card key={profile.id} className="hover:shadow-lg transition-shadow">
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
                    <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                      {getInitials(profile.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">{profile.full_name}</CardTitle>
                    <p className="text-sm text-muted-foreground">{profile.major}</p>
                    <p className="text-xs text-muted-foreground">{profile.university}</p>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {profile.bio && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{profile.bio}</p>
                )}

                {profile.expertise_areas.length > 0 && (
                  <div>
                    <p className="text-xs font-medium mb-2">Expertise</p>
                    <div className="flex flex-wrap gap-1">
                      {profile.expertise_areas.slice(0, 3).map((area) => (
                        <Badge key={area} variant="secondary" className="text-xs">
                          {area}
                        </Badge>
                      ))}
                      {profile.expertise_areas.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{profile.expertise_areas.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  {profile.year_of_study && (
                    <span>Year {profile.year_of_study}</span>
                  )}
                  {profile.preferred_meeting_type && (
                    <Badge variant="outline" className="text-xs">
                      {profile.preferred_meeting_type.replace('_', ' ')}
                    </Badge>
                  )}
                </div>

                <div className="flex space-x-2">
                  <Button 
                    size="sm" 
                    className="flex-1"
                    onClick={() => handleStartStudySession(profile.id)}
                  >
                    <MessageSquare className="h-4 w-4 mr-1" />
                    Request Session
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredProfiles.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">No students found matching your criteria</p>
            <Button onClick={() => {
              setSearchQuery("");
              setFilterUniversity("all");
              setFilterMeetingType("all");
            }}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowseStudents;