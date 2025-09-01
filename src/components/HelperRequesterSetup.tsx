import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  HandHeart, 
  Users, 
  DollarSign, 
  MapPin, 
  BookOpen, 
  Clock, 
  Star, 
  Gift, 
  Calendar, 
  Activity, 
  Heart,
  Wrench,
  Sparkles,
  GraduationCap,
  Briefcase,
  Building2,
  MessageSquare
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import LocationSearch from "./LocationSearch";

interface HelperRequesterSetupProps {
  onComplete?: () => void;
}

interface CategoryCard {
  id: string;
  title: string;
  icon: any;
  color: string;
  categories: string[];
}

export default function HelperRequesterSetup({ onComplete }: HelperRequesterSetupProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Helper settings
  const [isHelper, setIsHelper] = useState(false);
  const [helperCategories, setHelperCategories] = useState<string[]>([]);
  const [helperBio, setHelperBio] = useState("");
  const [helperPricingType, setHelperPricingType] = useState<string>("hourly");
  const [helperPricingAmount, setHelperPricingAmount] = useState("");
  const [helperLocation, setHelperLocation] = useState("");
  const [helperExperience, setHelperExperience] = useState("");
  
  // Requester settings
  const [isRequester, setIsRequester] = useState(false);
  const [requesterCategories, setRequesterCategories] = useState<string[]>([]);
  const [requesterDescription, setRequesterDescription] = useState("");
  const [requesterPricingType, setRequesterPricingType] = useState<"free" | "hourly" | "daily" | "fixed" | "negotiable">("fixed");
  const [requesterBudget, setRequesterBudget] = useState("");
  const [requesterUrgency, setRequesterUrgency] = useState<"low" | "medium" | "high">("medium");
  const [requesterLocation, setRequesterLocation] = useState("");
  
  // Common settings
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  // Define the 5 category cards
  const categoryCards: CategoryCard[] = [
    {
      id: "craftsman",
      title: "Tukang",
      icon: Wrench,
      color: "bg-orange-100 border-orange-200 text-orange-800",
      categories: [
        "Tukang Listrik", "Tukang Ledeng", "Tukang Reparasi Serba Bisa", "Tukang Kayu", 
        "Tukang Batu", "Tukang Sumur", "Tukang Pompa Air", "Tukang Serabutan"
      ]
    },
    {
      id: "cleaning",
      title: "Layanan Kebersihan",
      icon: Sparkles,
      color: "bg-blue-100 border-blue-200 text-blue-800",
      categories: [
        "Tukang Kebun", "Pembersih Rumah", "Pembersih Kolam", "Pembersih Kaca", "Tukang Kayu"
      ]
    },
    {
      id: "education",
      title: "Mahasiswa/Dosen/Tutor",
      icon: GraduationCap,
      color: "bg-green-100 border-green-200 text-green-800",
      categories: [
        "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science",
        "Engineering", "Economics", "Psychology", "History", "Literature",
        "Languages", "Art", "Music", "Business", "Statistics", "Programming",
        "Web Development", "Mobile Development", "Data Science", "Machine Learning",
        "Dance", "Singing", "Quran Recitation", "Sports", "Literacy", 
        "Robotics", "Coding", "Comic Book Creation"
      ]
    },
    {
      id: "freelance",
      title: "Freelance",
      icon: Briefcase,
      color: "bg-purple-100 border-purple-200 text-purple-800",
      categories: [
        "Pekerja Paruh Waktu", "Pekerja Kafe/Restoran Lepas", "Sopir Sewa",
        "Pemandu Camping/Hiking/Gunung", "Pemandu Rekreasi", "Penyelenggara Acara",
        "Pemandu Wisata", "Satpam/Keamanan", "Koki/Pembuat Roti/Pastry",
        "Kurir Pengiriman", "Joki Burung", "Penonton Berbayar", "Pemandu Sorak",
        "Pelayan", "Agen Tiket", "Makelar", "Resepsionis"
      ]
    },
    {
      id: "formal",
      title: "Lembaga Formal",
      icon: Building2,
      color: "bg-red-100 border-red-200 text-red-800",
      categories: [
        "Lawyer", "Legal Assistance", "Consultant", "Legal Aid", 
        "Mediator", "Notary"
      ]
    }
  ];

  const pricingTypes = [
    { value: "free", label: "Gratis", icon: Gift, suffix: "" },
    { value: "hourly", label: "Per Jam", icon: Clock, suffix: "/jam" },
    { value: "daily", label: "Per Hari", icon: Calendar, suffix: "/hari" },
    { value: "weekly", label: "Per Minggu", icon: Calendar, suffix: "/minggu" },
    { value: "monthly", label: "Per Bulan", icon: Calendar, suffix: "/bulan" },
    { value: "per_event", label: "Per Acara", icon: Calendar, suffix: "/acara" },
    { value: "per_session", label: "Per Sesi", icon: Clock, suffix: "/sesi" },
    { value: "per_activity", label: "Per Aktivitas", icon: Activity, suffix: "/aktivitas" },
    { value: "voluntary", label: "Kontribusi Sukarela", icon: Heart, suffix: "" },
    { value: "fixed", label: "Harga Tetap", icon: DollarSign, suffix: "" },
  ];

  const urgencyLevels = [
    { value: "low", label: "Rendah", color: "bg-green-100 text-green-800" },
    { value: "medium", label: "Sedang", color: "bg-yellow-100 text-yellow-800" },
    { value: "high", label: "Tinggi", color: "bg-red-100 text-red-800" }
  ];

  const requesterPricingTypes = [
    { value: "free", label: "Gratis", icon: Gift },
    { value: "hourly", label: "Per Jam", icon: Clock, suffix: "/jam" },
    { value: "daily", label: "Per Hari", icon: Calendar, suffix: "/hari" },
    { value: "fixed", label: "Harga Tetap", icon: DollarSign, suffix: "" },
    { value: "negotiable", label: "Dapat Dinegosiasikan", icon: MessageSquare, suffix: "" },
  ];

  useEffect(() => {
    if (user) {
      console.log('Loading profile for user:', user.id);
      loadExistingProfile();
    }
  }, [user]);

  const loadExistingProfile = async () => {
    try {
      console.log('Loading profile for user_id:', user?.id);
      
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      console.log('Profile load result:', { profile, error });

      if (error && error.code !== 'PGRST116') throw error;

      if (profile) {
        // Load helper settings from bio field (temporary storage)
        if (profile.bio) {
          try {
            const helperInfo = JSON.parse(profile.bio);
            if (helperInfo.categories) {
              setHelperCategories(helperInfo.categories);
              setIsHelper(true);
            }
            if (helperInfo.bio) setHelperBio(helperInfo.bio);
            if (helperInfo.pricing_type) setHelperPricingType(helperInfo.pricing_type);
            if (helperInfo.pricing_amount) setHelperPricingAmount(helperInfo.pricing_amount.toString());
            if (helperInfo.experience) setHelperExperience(helperInfo.experience);
          } catch (e) {
            // If bio is not JSON, treat it as regular bio
            setHelperBio(profile.bio);
          }
        }

        // Load requester settings from expertise_areas field (temporary storage)
        if (profile.expertise_areas && profile.expertise_areas.length > 0) {
          try {
            const requesterInfo = JSON.parse(profile.expertise_areas[0]);
            if (requesterInfo.categories) {
              setRequesterCategories(requesterInfo.categories);
              setIsRequester(true);
            }
            if (requesterInfo.description) setRequesterDescription(requesterInfo.description);
            if (requesterInfo.pricing_type) setRequesterPricingType(requesterInfo.pricing_type);
            if (requesterInfo.budget) setRequesterBudget(requesterInfo.budget.toString());
            if (requesterInfo.urgency) setRequesterUrgency(requesterInfo.urgency);
          } catch (e) {
            // If expertise_areas is not JSON, treat it as regular expertise areas
            console.log('Expertise areas not in JSON format:', profile.expertise_areas);
          }
        }

        // Load location
        if (profile.location_address) {
          setHelperLocation(profile.location_address);
          setRequesterLocation(profile.location_address);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleCategoryToggle = (category: string, type: 'helper' | 'requester') => {
    if (type === 'helper') {
      setHelperCategories(prev => 
        prev.includes(category) 
          ? prev.filter(c => c !== category)
          : [...prev, category]
      );
    } else {
      setRequesterCategories(prev => 
        prev.includes(category) 
          ? prev.filter(c => c !== category)
          : [...prev, category]
      );
    }
  };

  const handleSaveProfile = async () => {
    if (!user) {
      toast({
        title: "Error Autentikasi",
        description: "Silakan masuk untuk menyimpan profil Anda",
        variant: "destructive",
      });
      return;
    }

    console.log('User object:', user);

    // Validation
    if (isHelper && helperCategories.length === 0) {
      toast({
        title: "Error Validasi",
        description: "Silakan pilih setidaknya satu kategori untuk layanan pembantu",
        variant: "destructive",
      });
      return;
    }

    if (isRequester && requesterCategories.length === 0) {
      toast({
        title: "Error Validasi",
        description: "Silakan pilih setidaknya satu kategori yang Anda butuhkan bantuannya",
        variant: "destructive",
      });
      return;
    }

    if (isHelper && !helperBio.trim()) {
      toast({
        title: "Error Validasi",
        description: "Silakan berikan bio/deskripsi untuk profil pembantu Anda",
        variant: "destructive",
      });
      return;
    }

    if (isRequester && !requesterDescription.trim()) {
      toast({
        title: "Error Validasi",
        description: "Silakan jelaskan apa yang Anda butuhkan bantuannya",
        variant: "destructive",
      });
      return;
    }

    if (isHelper && helperPricingType !== 'free' && helperPricingType !== 'voluntary' && !helperPricingAmount) {
      toast({
        title: "Error Validasi",
        description: "Silakan masukkan jumlah harga",
        variant: "destructive",
      });
      return;
    }



    setIsLoading(true);
    try {
      // First, get the existing profile to preserve the full_name
      const { data: currentProfile, error: profileFetchError } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .single();

      const updateData: any = {
        email: user.email || '',
        full_name: currentProfile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        university: 'Not specified', // Required field
        major: 'Not specified', // Required field
        updated_at: new Date().toISOString(),
      };

      // Helper data - only use fields that exist in the current database
      if (isHelper) {
        // Store helper info in the existing bio field for now
        const helperInfo = {
          categories: helperCategories,
          bio: helperBio,
          pricing_type: helperPricingType,
          pricing_amount: helperPricingAmount,
          experience: helperExperience
        };
        updateData.bio = JSON.stringify(helperInfo);
        updateData.location_address = helperLocation.trim() || null;
      } else {
        updateData.bio = null;
      }

      // Requester data - store in expertise_areas for now
      if (isRequester) {
        const requesterInfo = {
          categories: requesterCategories,
          description: requesterDescription,
          pricing_type: requesterPricingType,
          budget: requesterBudget,
          urgency: requesterUrgency
        };
        updateData.expertise_areas = [JSON.stringify(requesterInfo)];
        updateData.location_address = requesterLocation.trim() || null;
      } else {
        updateData.expertise_areas = [];
      }

      // Ensure user is authenticated
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      // Test database connection first
      const { error: testError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', user.id)
        .limit(1);

      if (testError) {
        console.error('Database connection test failed:', testError);
        throw new Error('Database connection failed');
      }

      console.log('Saving profile data:', {
        user_id: user.id,
        ...updateData
      });

      // Use upsert to handle both insert and update
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          ...updateData
        }, {
          onConflict: 'user_id'
        });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      toast({
        title: "Profil Diperbarui",
        description: "Profil helper/requester Anda telah berhasil disimpan",
      });

      // Create timeline posts
      await createTimelinePosts();

      onComplete?.();
    } catch (error: any) {
      console.error('Error saving profile:', error);
      
      let errorMessage = "Gagal menyimpan profil. Silakan coba lagi.";
      
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.details) {
        errorMessage = error.details;
      } else if (error?.hint) {
        errorMessage = error.hint;
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const createTimelinePosts = async () => {
    if (!user) return;

    try {
      // Get current profile data to use the correct name
      const { data: currentProfile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url, location_address')
        .eq('user_id', user.id)
        .single();

      // Get existing posts from localStorage
      const existingPosts = JSON.parse(localStorage.getItem('timeline_posts') || '[]');
      const newPosts = [];

      // Create helper post if enabled
      if (isHelper && helperCategories.length > 0) {
        const helperContent = `I'm available as a helper for ${helperCategories.join(', ')}. ${helperBio}`;
        
        const helperPost = {
          id: `post_${user.id}_${Date.now()}_helper`,
          type: 'helper_available',
          user_id: user.id,
          user_name: currentProfile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          user_avatar: currentProfile?.avatar_url || '',
          content: helperContent,
          subject: helperCategories[0],
          location: helperLocation || currentProfile?.location_address || 'Unknown',
          price: helperPricingAmount ? parseFloat(helperPricingAmount) : null,
          price_type: helperPricingType,
          created_at: new Date().toISOString(),
          likes: 0,
          comments: 0,
          bids: 0,
          is_liked: false,
          is_my_post: true,
          is_bookmarked: false
        };
        
        newPosts.push(helperPost);
        console.log('Helper post created:', helperPost);
      }

      // Create requester post if enabled
      if (isRequester && requesterCategories.length > 0) {
        const requesterContent = `I need help with ${requesterCategories.join(', ')}. ${requesterDescription}`;
        
        const requesterPost = {
          id: `post_${user.id}_${Date.now()}_requester`,
          type: 'requester_needs_help',
          user_id: user.id,
          user_name: currentProfile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          user_avatar: currentProfile?.avatar_url || '',
          content: requesterContent,
          subject: requesterCategories[0],
          location: requesterLocation || currentProfile?.location_address || 'Unknown',
          price: requesterBudget ? parseFloat(requesterBudget) : null,
          price_type: requesterPricingType,
          created_at: new Date().toISOString(),
          likes: 0,
          comments: 0,
          bids: 0,
          is_liked: false,
          is_my_post: true,
          is_bookmarked: false
        };
        
        newPosts.push(requesterPost);
        console.log('Requester post created:', requesterPost);
      }

      // Save to Supabase using the proper createTimelinePost function
      if (newPosts.length > 0) {
        for (const post of newPosts) {
          // Remove local-only fields and use the createTimelinePost function
          const { id, is_liked, is_my_post, is_bookmarked, ...supabasePost } = post;
          
          // Import the createTimelinePost function from TimelineFeed
          // Since we can't import it directly, we'll recreate the logic here
          let postDataWithUniqueId = supabasePost;
          if (supabasePost.type === 'helper_available' || supabasePost.type === 'requester_needs_help') {
            const type = supabasePost.type === 'helper_available' ? 'helper' : 'requester';
            const uniqueId = generateUniqueId(type, supabasePost.user_id, supabasePost.subject);
            postDataWithUniqueId = { ...supabasePost, unique_id: uniqueId };
            
            console.log('🔍 Creating helper/requester post with unique ID:', {
              type: supabasePost.type,
              user_id: supabasePost.user_id,
              subject: supabasePost.subject,
              unique_id: uniqueId,
              fullPostData: postDataWithUniqueId
            });
          }

          const { error } = await supabase
            .from('timeline_posts')
            .insert([postDataWithUniqueId]);
          if (error) {
            console.error('Supabase insert error:', error);
            toast({
              title: "Error",
              description: "Gagal membuat postingan timeline",
              variant: "destructive",
            });
            return;
          }
        }
        toast({
          title: "Postingan Timeline Dibuat",
          description: `${newPosts.length} postingan ditambahkan ke feed timeline`,
        });
      }
    } catch (error) {
      console.error('Error creating timeline posts:', error);
      toast({
        title: "Error",
        description: "Gagal membuat postingan timeline",
        variant: "destructive",
      });
    }
  };

  const formatRupiah = (amount: string | number) => {
    if (!amount) return "Rp -";
    const number = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `Rp ${number.toLocaleString('id-ID')}`;
  };

  const formatPricing = (type: string, amount: string) => {
    const typeObj = pricingTypes.find(t => t.value === type);
    if (!amount) return "Hubungi untuk informasi harga";
    return `${formatRupiah(amount)}${typeObj ? typeObj.suffix : ''}`;
  };

  // Generate unique ID for helper/requester posts
  const generateUniqueId = (type: 'helper' | 'requester', userId: string, subject?: string): string => {
    const timestamp = Date.now().toString(36);
    const userIdShort = userId.substring(0, 4);
    const subjectCode = subject ? subject.substring(0, 3).toUpperCase() : 'GEN';
    const typeCode = type === 'helper' ? 'H' : 'R';
    return `${typeCode}${subjectCode}${userIdShort}${timestamp}`.toUpperCase();
  };

  const renderCategoryCards = (type: 'helper' | 'requester') => {
    const selectedCategories = type === 'helper' ? helperCategories : requesterCategories;
    const colorScheme = type === 'helper' ? 'green' : 'orange';
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categoryCards.map((card) => (
          <Card key={card.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-sm">
                <card.icon className="h-4 w-4 mr-2" />
                {card.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-1">
                {card.categories.map((category) => (
                  <Badge
                    key={category}
                    variant={selectedCategories.includes(category) ? "default" : "outline"}
                    className={`cursor-pointer text-xs ${
                      selectedCategories.includes(category) 
                        ? `bg-${colorScheme}-600 hover:bg-${colorScheme}-700` 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleCategoryToggle(category, type)}
                  >
                    {category}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Atur Profil Anda</h2>
        <p className="text-muted-foreground">
          Pilih bagaimana Anda ingin berpartisipasi dalam platform
        </p>
      </div>

      {/* Helper Setup */}
      <Card className="border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center text-green-800">
            <HandHeart className="h-5 w-5 mr-2" />
            Menjadi Helper
            <Switch
              checked={isHelper}
              onCheckedChange={setIsHelper}
              className="ml-auto"
            />
          </CardTitle>
        </CardHeader>
        {isHelper && (
          <CardContent className="space-y-6">
            <div>
              <Label className="text-base font-medium">Pilih kategori layanan Anda</Label>
              <p className="text-sm text-muted-foreground mb-4">
                Pilih kategori di mana Anda dapat memberikan bantuan atau layanan
              </p>
              {renderCategoryCards('helper')}
            </div>

            <div>
              <Label>Bio/Deskripsi</Label>
              <Textarea
                placeholder="Ceritakan kepada orang lain tentang keahlian dan pengalaman Anda..."
                value={helperBio}
                onChange={(e) => setHelperBio(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Jenis Harga</Label>
                <Select value={helperPricingType} onValueChange={(value: any) => setHelperPricingType(value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pricingTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <div className="flex items-center">
                          <type.icon className="h-4 w-4 mr-2" />
                          {type.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {helperPricingType !== 'free' && helperPricingType !== 'voluntary' && (
                <div>
                  <Label>Jumlah Harga</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={helperPricingAmount}
                    onChange={(e) => setHelperPricingAmount(e.target.value)}
                    className="mt-1"
                  />
                </div>
              )}

              <div>
                <LocationSearch
                  value={helperLocation}
                  onChange={setHelperLocation}
                  placeholder="Cari kota atau kabupaten Anda..."
                  label="Lokasi"
                />
              </div>
            </div>

            <div>
              <Label>Tingkat Pengalaman</Label>
              <Textarea
                placeholder="Jelaskan pengalaman dan kualifikasi Anda..."
                value={helperExperience}
                onChange={(e) => setHelperExperience(e.target.value)}
                className="mt-1"
              />
            </div>

            {helperCategories.length > 0 && (
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-green-800 mb-2">Pratinjau</h4>
                <p className="text-sm text-green-700">
                  Saya tersedia sebagai helper untuk {helperCategories.join(', ')}. {helperBio}
                </p>
                <p className="text-sm text-green-600 mt-2">
                  {formatPricing(helperPricingType, helperPricingAmount)} • {helperLocation}
                </p>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Requester Setup */}
      <Card className="border-orange-200">
        <CardHeader>
          <CardTitle className="flex items-center text-orange-800">
            <Users className="h-5 w-5 mr-2" />
            Butuh Bantuan? (Requester)
            <Switch
              checked={isRequester}
              onCheckedChange={setIsRequester}
              className="ml-auto"
            />
          </CardTitle>
        </CardHeader>
        {isRequester && (
          <CardContent className="space-y-6">
            <div>
              <Label className="text-base font-medium">Pilih kategori yang Anda butuhkan bantuannya</Label>
              <p className="text-sm text-muted-foreground mb-4">
                Pilih kategori di mana Anda membutuhkan bantuan atau layanan
              </p>
              {renderCategoryCards('requester')}
            </div>

            <div>
              <Label>Apa yang Anda butuhkan bantuannya?</Label>
              <Textarea
                placeholder="Jelaskan tugas, proyek, atau apa yang Anda butuhkan bantuannya..."
                value={requesterDescription}
                onChange={(e) => setRequesterDescription(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label>Jenis Harga</Label>
                <Select value={requesterPricingType} onValueChange={(value: any) => setRequesterPricingType(value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {requesterPricingTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <div className="flex items-center">
                          <type.icon className="h-4 w-4 mr-2" />
                          {type.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Anggaran</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={requesterBudget}
                  onChange={(e) => setRequesterBudget(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Tingkat Urgensi</Label>
                <Select value={requesterUrgency} onValueChange={(value: any) => setRequesterUrgency(value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {urgencyLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        <Badge className={level.color}>{level.label}</Badge>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <LocationSearch
                  value={requesterLocation}
                  onChange={setRequesterLocation}
                  placeholder="Cari kota atau kabupaten Anda..."
                  label="Lokasi"
                />
              </div>
            </div>

            {requesterCategories.length > 0 && (
              <div className="p-4 bg-orange-50 rounded-lg">
                <h4 className="font-medium text-orange-800 mb-2">Pratinjau</h4>
                <p className="text-sm text-orange-700">
                  Saya butuh bantuan dengan {requesterCategories.join(', ')}. {requesterDescription}
                </p>
                <p className="text-sm text-orange-600 mt-2">
                  {formatPricing(requesterPricingType, requesterBudget)} • Urgensi: {requesterUrgency} • {requesterLocation}
                </p>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Save Button */}
      <div className="flex justify-center">
        <Button
          onClick={handleSaveProfile}
          disabled={isLoading || (!isHelper && !isRequester)}
          className="px-8"
        >
          {isLoading ? "Menyimpan..." : "Simpan Profil & Buat Postingan"}
        </Button>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h4 className="font-medium text-blue-800 mb-2">Cara kerjanya</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Postingan Anda akan muncul di feed timeline</li>
              <li>• Pengguna lain dapat menawar, bookmark, atau menghubungi Anda</li>
              <li>• Anda dapat memperbarui profil Anda kapan saja</li>
              <li>• Opsi iklan premium akan segera hadir!</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="pt-6">
            <h4 className="font-medium text-purple-800 mb-2">Fitur Premium</h4>
            <ul className="text-sm text-purple-700 space-y-1">
              <li>• Naikkan postingan Anda ke bagian atas feed</li>
              <li>• Penempatan unggulan untuk visibilitas yang lebih baik</li>
              <li>• Prioritas dalam hasil pencarian</li>
              <li>• Analitik dan wawasan lanjutan</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 