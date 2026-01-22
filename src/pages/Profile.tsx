import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Plus, X, Save, Camera, Upload, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import UniversityMapPicker from "@/components/UniversityMapPicker";
import LocationSearch from "@/components/LocationSearch";
import { formatRupiah } from '@/lib/utils';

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
  avatar_url: string | null;
  pricing_type: string | null;
  pricing_amount: number | null;
}

const Profile = () => {
  const { user } = useAuth();
  const { refreshProfile } = useProfile();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newExpertise, setNewExpertise] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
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
    avatar_url: null,
    pricing_type: null,
    pricing_amount: null,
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
          avatar_url: data.avatar_url || null,
          pricing_type: data.pricing_type || null,
          pricing_amount: data.pricing_amount || null,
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

  const handleFileUpload = async (file: File) => {
    if (!user) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      setProfile(prev => ({ ...prev, avatar_url: publicUrl }));

      toast({
        title: "Success",
        description: "Profile picture uploaded successfully!",
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Error",
        description: "Failed to upload profile picture",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type and size
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Error",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: "Error",
          description: "File size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }

      handleFileUpload(file);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    // Validate mandatory fields
    if (!profile.avatar_url) {
      toast({
        title: "Error",
        description: "Profile picture is required",
        variant: "destructive",
      });
      return;
    }

    if (!profile.full_name) {
      toast({
        title: "Error",
        description: "Name is required",
        variant: "destructive",
      });
      return;
    }

    if (!profile.age) {
      toast({
        title: "Error",
        description: "Age is required",
        variant: "destructive",
      });
      return;
    }

    if (!profile.gender) {
      toast({
        title: "Error",
        description: "Gender is required",
        variant: "destructive",
      });
      return;
    }

    if (!profile.location_address) {
      toast({
        title: "Error",
        description: "Location is required",
        variant: "destructive",
      });
      return;
    }

    if (!profile.bio) {
      toast({
        title: "Error",
        description: "Bio is required",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          email: user.email!,
          ...profile,
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });

      // Refresh the global profile data
      refreshProfile();

      console.log('Profile saved - refreshing global data');
      console.log('Saved profile data:', {
        user_id: user.id,
        full_name: profile.full_name,
        age: profile.age,
        gender: profile.gender,
        location_address: profile.location_address,
        bio: profile.bio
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
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Tell others about yourself and your expertise
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Profile Picture Section */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={profile.avatar_url || undefined} alt="Profile" />
                  <AvatarFallback className="text-2xl">
                    {profile.full_name ? profile.full_name.charAt(0).toUpperCase() : "?"}
                  </AvatarFallback>
                </Avatar>
                {!profile.avatar_url && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 rounded-full">
                    <span className="text-xs text-red-600 font-medium">Required</span>
                  </div>
                )}
              </div>

              <div className="text-center">
                <Label className="text-base font-medium">Profile Picture *</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  Upload a clear photo of yourself. This will be visible to other students.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Upload Photo"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.setAttribute('capture', 'environment');
                      fileInputRef.current.click();
                    }
                  }}
                  disabled={uploading}
                  className="flex items-center gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Take Photo
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="full_name">Name/Nama *</Label>
                <Input
                  id="full_name"
                  value={profile.full_name}
                  onChange={(e) => setProfile(prev => ({ ...prev, full_name: e.target.value }))}
                  placeholder="Enter your full name"
                  className={!profile.full_name ? "border-red-500" : ""}
                />
                {!profile.full_name && (
                  <p className="text-xs text-red-500 mt-1">Name is required</p>
                )}
              </div>
              <div>
                <Label htmlFor="age">Age/Usia *</Label>
                <Input
                  id="age"
                  type="number"
                  value={profile.age || ""}
                  onChange={(e) => setProfile(prev => ({
                    ...prev,
                    age: e.target.value ? parseInt(e.target.value) : null
                  }))}
                  placeholder="Enter your age"
                  className={!profile.age ? "border-red-500" : ""}
                />
                {!profile.age && (
                  <p className="text-xs text-red-500 mt-1">Age is required</p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="gender">Gender/Jenis Kelamin *</Label>
              <Select value={profile.gender || ""} onValueChange={(value: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | '') =>
                setProfile(prev => ({ ...prev, gender: value || null }))
              }>
                <SelectTrigger className={!profile.gender ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male/Laki-laki</SelectItem>
                  <SelectItem value="female">Female/Perempuan</SelectItem>
                  <SelectItem value="non_binary">Non-binary/Non-biner</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say/Saya tidak ingin mengatakan</SelectItem>
                </SelectContent>
              </Select>
              {!profile.gender && (
                <p className="text-xs text-red-500 mt-1">Gender is required</p>
              )}
            </div>

            <div>
              <Label>Location/Lokasi *</Label>
              <LocationSearch
                value={profile.location_address}
                onChange={(value) => setProfile(prev => ({ ...prev, location_address: value }))}
                placeholder="Search for your city or district..."
                label=""
              />
              {!profile.location_address && (
                <p className="text-xs text-red-500 mt-1">Location is required</p>
              )}
            </div>

            <div>
              <Label htmlFor="bio">Bio *</Label>
              <Textarea
                id="bio"
                value={profile.bio}
                onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                placeholder="Tell others about yourself, your academic interests, and what you'd like to study..."
                rows={4}
                className={!profile.bio ? "border-red-500" : ""}
              />
              {!profile.bio && (
                <p className="text-xs text-red-500 mt-1">Bio is required</p>
              )}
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

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Helper Settings</CardTitle>
            <CardDescription>
              Configure how you want to offer help to others. Setting a price makes you discoverable as a Helper.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="pricing_type">Pricing Model</Label>
              <Select
                value={profile.pricing_type || "free"}
                onValueChange={(value) => setProfile(prev => ({
                  ...prev,
                  pricing_type: value === "none" ? null : value,
                  pricing_amount: value === "free" || value === "voluntary" || value === "none" ? null : prev.pricing_amount
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select how you want to charge" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not offering help (Student only)</SelectItem>
                  <SelectItem value="free">Free (Volunteer)</SelectItem>
                  <SelectItem value="hourly">Hourly Rate</SelectItem>
                  <SelectItem value="fixed">Fixed Price</SelectItem>
                  <SelectItem value="per_session">Per Session</SelectItem>
                  <SelectItem value="voluntary">Voluntary Contribution</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(profile.pricing_type === 'hourly' ||
              profile.pricing_type === 'fixed' ||
              profile.pricing_type === 'per_session') && (
                <div>
                  <Label htmlFor="pricing_amount">Amount (IDR)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground">Rp</span>
                    <Input
                      id="pricing_amount"
                      type="number"
                      value={profile.pricing_amount || ""}
                      onChange={(e) => setProfile(prev => ({
                        ...prev,
                        pricing_amount: e.target.value ? parseInt(e.target.value) : null
                      }))}
                      className="pl-10"
                      placeholder="25000"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Platform fee (5%) will be deducted from this amount.
                  </p>
                </div>
              )}
          </CardContent>
        </Card>


      </div>
    </div>
  );
};

export default Profile;