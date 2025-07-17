import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Plus, X, Save, Camera, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import UniversityMapPicker from "@/components/UniversityMapPicker";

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
  payment_account_type: string | null;
  payment_account_number: string | null;
  payment_account_name: string | null;
  pricing_type: string | null;
  pricing_amount: number | null;
}

const Profile = () => {
  const { user } = useAuth();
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
    payment_account_type: null,
    payment_account_number: null,
    payment_account_name: null,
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
          payment_account_type: data.payment_account_type || null,
          payment_account_number: data.payment_account_number || null,
          payment_account_name: data.payment_account_name || null,
          pricing_type: (data as any).pricing_type || null,
          pricing_amount: (data as any).pricing_amount || null,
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

            <div>
              <Label htmlFor="university">University</Label>
              <div className="space-y-2">
                {profile.university && profile.university.trim() !== "" ? (
                  <div className="p-4 border rounded-md bg-muted/50">
                    <p className="text-sm text-muted-foreground">Selected University:</p>
                    <p className="font-medium text-primary">{profile.university}</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2"
                      onClick={() => setProfile(prev => ({ ...prev, university: "" }))}
                    >
                      Change Selection
                    </Button>
                  </div>
                ) : (
                  <UniversityMapPicker
                    selectedUniversity={profile.university}
                    onUniversitySelect={(university) => setProfile(prev => ({ ...prev, university }))}
                  />
                )}
                <Input
                  value={profile.university}
                  onChange={(e) => setProfile(prev => ({ ...prev, university: e.target.value }))}
                  placeholder="Or type university name manually"
                  className="text-sm"
                />
              </div>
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

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Payment Information</CardTitle>
            <CardDescription>
              Add your payment account details to receive payments when helping other students
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="payment_account_type">Payment Account Type</Label>
              <Select value={profile.payment_account_type || ""} onValueChange={(value) => 
                setProfile(prev => ({ ...prev, payment_account_type: value || null }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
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

            <div>
              <Label htmlFor="payment_account_number">Account Number</Label>
              <Input
                id="payment_account_number"
                value={profile.payment_account_number || ""}
                onChange={(e) => setProfile(prev => ({ ...prev, payment_account_number: e.target.value }))}
                placeholder="Enter your account number or phone number"
              />
            </div>

            <div>
              <Label htmlFor="payment_account_name">Account Name</Label>
              <Input
                id="payment_account_name"
                value={profile.payment_account_name || ""}
                onChange={(e) => setProfile(prev => ({ ...prev, payment_account_name: e.target.value }))}
                placeholder="Enter the name on your account"
              />
            </div>

            <div>
              <Label htmlFor="pricing_type">Pricing Type</Label>
              <Select value={profile.pricing_type || ""} onValueChange={(value) => 
                setProfile(prev => ({ ...prev, pricing_type: value || null, pricing_amount: value === 'free' ? 0 : prev.pricing_amount }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Select pricing type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="hourly">Per Hour</SelectItem>
                  <SelectItem value="daily">Per Day</SelectItem>
                  <SelectItem value="monthly">Per Month</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {profile.pricing_type && profile.pricing_type !== 'free' && (
              <div>
                <Label htmlFor="pricing_amount">Amount ($)</Label>
                <Input
                  id="pricing_amount"
                  type="number"
                  value={profile.pricing_amount || ""}
                  onChange={(e) => setProfile(prev => ({ 
                    ...prev, 
                    pricing_amount: e.target.value ? parseInt(e.target.value) : null 
                  }))}
                  placeholder="Enter your rate"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;