import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, X, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ProfileData {
  full_name: string;
  university: string;
  major: string;
  year_of_study: number | null;
  bio: string;
  expertise_areas: string[];
  preferred_meeting_type: 'in_person' | 'virtual' | 'both' | null;
  location_address: string;
  age: number | null;
  gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null;
}

const Profile = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [newExpertise, setNewExpertise] = useState("");
  const [profile, setProfile] = useState<ProfileData>({
    full_name: "",
    university: "",
    major: "",
    year_of_study: null,
    bio: "",
    expertise_areas: [],
    preferred_meeting_type: null,
    location_address: "",
    age: null,
    gender: null,
  });

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile({
          full_name: data.full_name || "",
          university: data.university || "",
          major: data.major || "",
          year_of_study: data.year_of_study,
          bio: data.bio || "",
          expertise_areas: data.expertise_areas || [],
          preferred_meeting_type: data.preferred_meeting_type,
          location_address: data.location_address || "",
          age: data.age,
          gender: data.gender,
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile data",
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          email: user.email!,
          ...profile,
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
      
      navigate("/dashboard");
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Error",
        description: "Failed to save profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addExpertise = () => {
    if (newExpertise.trim() && !profile.expertise_areas.includes(newExpertise.trim())) {
      setProfile(prev => ({
        ...prev,
        expertise_areas: [...prev.expertise_areas, newExpertise.trim()]
      }));
      setNewExpertise("");
    }
  };

  const removeExpertise = (expertise: string) => {
    setProfile(prev => ({
      ...prev,
      expertise_areas: prev.expertise_areas.filter(e => e !== expertise)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addExpertise();
    }
  };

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
            <h1 className="text-2xl font-bold text-primary">Complete Your Profile</h1>
          </div>
          <Button onClick={handleSave} disabled={loading}>
            <Save className="h-4 w-4 mr-2" />
            {loading ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Academic Information</CardTitle>
            <CardDescription>
              Help other students find you by completing your academic profile
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  value={profile.full_name}
                  onChange={(e) => setProfile(prev => ({ ...prev, full_name: e.target.value }))}
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  value={profile.age || ""}
                  onChange={(e) => setProfile(prev => ({ 
                    ...prev, 
                    age: e.target.value ? parseInt(e.target.value) : null 
                  }))}
                  placeholder="Enter your age"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="gender">Gender</Label>
              <Select value={profile.gender || ""} onValueChange={(value: any) => 
                setProfile(prev => ({ ...prev, gender: value || null }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="non_binary">Non-binary</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="university">University</Label>
                <Select value={profile.university} onValueChange={(value) => 
                  setProfile(prev => ({ ...prev, university: value }))
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your university" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    <SelectItem value="Universitas Gadjah Mada">Universitas Gadjah Mada</SelectItem>
                    <SelectItem value="Universitas Indonesia">Universitas Indonesia</SelectItem>
                    <SelectItem value="Universitas Sumatera Utara">Universitas Sumatera Utara</SelectItem>
                    <SelectItem value="Universitas Airlangga">Universitas Airlangga</SelectItem>
                    <SelectItem value="Universitas Hasanuddin">Universitas Hasanuddin</SelectItem>
                    <SelectItem value="Universitas Andalas">Universitas Andalas</SelectItem>
                    <SelectItem value="Universitas Padjadjaran">Universitas Padjadjaran</SelectItem>
                    <SelectItem value="Universitas Diponegoro">Universitas Diponegoro</SelectItem>
                    <SelectItem value="Universitas Sriwijaya">Universitas Sriwijaya</SelectItem>
                    <SelectItem value="Universitas Lambung Mangkurat">Universitas Lambung Mangkurat</SelectItem>
                    <SelectItem value="Universitas Syiah Kuala">Universitas Syiah Kuala</SelectItem>
                    <SelectItem value="Universitas Sam Ratulangi">Universitas Sam Ratulangi</SelectItem>
                    <SelectItem value="Universitas Udayana">Universitas Udayana</SelectItem>
                    <SelectItem value="Universitas Nusa Cendana">Universitas Nusa Cendana</SelectItem>
                    <SelectItem value="Universitas Mulawarman">Universitas Mulawarman</SelectItem>
                    <SelectItem value="Universitas Mataram">Universitas Mataram</SelectItem>
                    <SelectItem value="Universitas Riau">Universitas Riau</SelectItem>
                    <SelectItem value="Universitas Cenderawasih">Universitas Cenderawasih</SelectItem>
                    <SelectItem value="Universitas Brawijaya">Universitas Brawijaya</SelectItem>
                    <SelectItem value="Universitas Jambi">Universitas Jambi</SelectItem>
                    <SelectItem value="Universitas Tanjungpura">Universitas Tanjungpura</SelectItem>
                    <SelectItem value="Universitas Sebelas Maret">Universitas Sebelas Maret</SelectItem>
                    <SelectItem value="Universitas Negeri Surabaya">Universitas Negeri Surabaya</SelectItem>
                    <SelectItem value="Universitas Negeri Malang">Universitas Negeri Malang</SelectItem>
                    <SelectItem value="Universitas Jember">Universitas Jember</SelectItem>
                    <SelectItem value="Universitas Negeri Semarang">Universitas Negeri Semarang</SelectItem>
                    <SelectItem value="Universitas Negeri Jakarta">Universitas Negeri Jakarta</SelectItem>
                    <SelectItem value="Universitas Sultan Ageng Tirtayasa">Universitas Sultan Ageng Tirtayasa</SelectItem>
                    <SelectItem value="Universitas Tadulako">Universitas Tadulako</SelectItem>
                    <SelectItem value="Universitas Halu Oleo">Universitas Halu Oleo</SelectItem>
                    <SelectItem value="Universitas Gorontalo">Universitas Gorontalo</SelectItem>
                    <SelectItem value="Universitas Sulawesi Barat">Universitas Sulawesi Barat</SelectItem>
                    <SelectItem value="Universitas Pattimura">Universitas Pattimura</SelectItem>
                    <SelectItem value="Universitas Khairun">Universitas Khairun</SelectItem>
                    <SelectItem value="Universitas Negeri Yogyakarta">Universitas Negeri Yogyakarta</SelectItem>
                    <SelectItem value="Universitas Islam Negeri Sunan Kalijaga">Universitas Islam Negeri Sunan Kalijaga</SelectItem>
                    <SelectItem value="Universitas Palangka Raya">Universitas Palangka Raya</SelectItem>
                    <SelectItem value="Universitas Borneo Tarakan">Universitas Borneo Tarakan</SelectItem>
                    <SelectItem value="Universitas Papua">Universitas Papua</SelectItem>
                    <SelectItem value="Universitas Bengkulu">Universitas Bengkulu</SelectItem>
                    <SelectItem value="Universitas Lampung">Universitas Lampung</SelectItem>
                    <SelectItem value="Universitas Bangka Belitung">Universitas Bangka Belitung</SelectItem>
                    <SelectItem value="Universitas Maritim Raja Ali Haji">Universitas Maritim Raja Ali Haji</SelectItem>
                    <SelectItem value="Universitas Trunojoyo Madura">Universitas Trunojoyo Madura</SelectItem>
                    <SelectItem value="Universitas Pendidikan Indonesia">Universitas Pendidikan Indonesia</SelectItem>
                    <SelectItem value="Universitas Malikussaleh">Universitas Malikussaleh</SelectItem>
                    <SelectItem value="Universitas Teuku Umar">Universitas Teuku Umar</SelectItem>
                    <SelectItem value="Universitas Samudra">Universitas Samudra</SelectItem>
                    <SelectItem value="Universitas Medan Area">Universitas Medan Area</SelectItem>
                    <SelectItem value="Universitas Musamus">Universitas Musamus</SelectItem>
                    <SelectItem value="Universitas Negeri Padang">Universitas Negeri Padang</SelectItem>
                    <SelectItem value="Universitas Bung Hatta">Universitas Bung Hatta</SelectItem>
                    <SelectItem value="Universitas Negeri Gorontalo">Universitas Negeri Gorontalo</SelectItem>
                    <SelectItem value="Universitas Negeri Makassar">Universitas Negeri Makassar</SelectItem>
                    <SelectItem value="Universitas Tidar">Universitas Tidar</SelectItem>
                    <SelectItem value="Universitas Singaperbangsa Karawang">Universitas Singaperbangsa Karawang</SelectItem>
                    <SelectItem value="Universitas Jenderal Soedirman">Universitas Jenderal Soedirman</SelectItem>
                    <SelectItem value="Universitas Teknologi Yogyakarta">Universitas Teknologi Yogyakarta</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="major">Major</Label>
                <Input
                  id="major"
                  value={profile.major}
                  onChange={(e) => setProfile(prev => ({ ...prev, major: e.target.value }))}
                  placeholder="Enter your major"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="year_of_study">Year of Study</Label>
              <Select value={profile.year_of_study?.toString() || ""} onValueChange={(value) => 
                setProfile(prev => ({ ...prev, year_of_study: value ? parseInt(value) : null }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Select year of study" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1st Year</SelectItem>
                  <SelectItem value="2">2nd Year</SelectItem>
                  <SelectItem value="3">3rd Year</SelectItem>
                  <SelectItem value="4">4th Year</SelectItem>
                  <SelectItem value="5">5th Year</SelectItem>
                  <SelectItem value="6">Graduate</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="location_address">Location</Label>
              <Input
                id="location_address"
                value={profile.location_address}
                onChange={(e) => setProfile(prev => ({ ...prev, location_address: e.target.value }))}
                placeholder="Enter your city or address"
              />
            </div>

            <div>
              <Label htmlFor="preferred_meeting_type">Preferred Meeting Type</Label>
              <Select value={profile.preferred_meeting_type || ""} onValueChange={(value: any) => 
                setProfile(prev => ({ ...prev, preferred_meeting_type: value || null }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Select meeting preference" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in_person">In Person</SelectItem>
                  <SelectItem value="virtual">Virtual</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={profile.bio}
                onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                placeholder="Tell others about yourself, your academic interests, and what you'd like to study..."
                rows={4}
              />
            </div>

            <div>
              <Label>Areas of Expertise</Label>
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <Input
                    value={newExpertise}
                    onChange={(e) => setNewExpertise(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Add an area of expertise"
                  />
                  <Button type="button" onClick={addExpertise} size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                
                {profile.expertise_areas.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {profile.expertise_areas.map((expertise) => (
                      <Badge key={expertise} variant="secondary" className="flex items-center gap-1">
                        {expertise}
                        <button
                          type="button"
                          onClick={() => removeExpertise(expertise)}
                          className="hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;