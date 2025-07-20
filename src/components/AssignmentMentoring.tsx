import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  BookOpen, 
  Clock, 
  MapPin, 
  DollarSign, 
  User, 
  Calendar,
  FileText,
  Star,
  MessageCircle,
  Plus,
  Search,
  Filter,
  Gift,
  Activity,
  Heart
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LocationSearch from "./LocationSearch";

interface AssignmentPost {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  title: string;
  description: string;
  subject: string;
  difficulty: 'easy' | 'medium' | 'hard';
  budget: number;
  deadline: string;
  location: string;
  type: 'request' | 'offer';
  status: 'open' | 'in_progress' | 'completed';
  created_at: string;
  bids_count: number;
  is_my_post: boolean;
}

export default function AssignmentMentoring() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("requests");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [assignments, setAssignments] = useState<AssignmentPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [selectedType, setSelectedType] = useState<"all" | "request" | "offer">("all");
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    pricing_type: 'hourly' as 'free' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'per_event' | 'per_session' | 'per_activity' | 'voluntary' | 'fixed',
    budget: '',
    deadline: '',
    location: '',
    type: 'request' as 'request' | 'offer'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subjects = [
    "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science",
    "Engineering", "Economics", "Psychology", "History", "Literature",
    "Languages", "Art", "Music", "Business", "Statistics", "Programming"
  ];

  const difficulties = [
    { value: 'easy', label: 'Mudah', color: 'bg-green-100 text-green-800' },
    { value: 'medium', label: 'Sedang', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'hard', label: 'Sulit', color: 'bg-red-100 text-red-800' }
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

  useEffect(() => {
    fetchAssignments();
  }, [user]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      
      // Get assignments from localStorage
      const storedAssignments = localStorage.getItem('assignment_posts');
      let assignmentPosts: AssignmentPost[] = [];
      
      if (storedAssignments) {
        assignmentPosts = JSON.parse(storedAssignments);
      } else {
        // Fallback to demo data if no assignments exist
        assignmentPosts = [
          {
            id: '1',
            user_id: 'user1',
            user_name: 'Sari Wijaya',
            user_avatar: '',
            title: 'Butuh Bantuan Tugas Kalkulus II',
            description: 'Saya butuh bantuan dengan turunan dan integral. Tugas harus selesai dalam 3 hari.',
            subject: 'Mathematics',
            difficulty: 'medium',
            budget: 150000,
            deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(),
            location: 'Jakarta, Indonesia',
            type: 'request',
            status: 'open',
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
            bids_count: 5,
            is_my_post: false
          },
          {
            id: '2',
            user_id: 'user2',
            user_name: 'Ahmad Rahman',
            user_avatar: '',
            title: 'Menawarkan Bantuan Pemrograman',
            description: 'Saya dapat membantu dengan tugas JavaScript, React, dan Node.js. 3 tahun pengalaman.',
            subject: 'Programming',
            difficulty: 'hard',
            budget: 200000,
            deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
            location: 'Bandung, Indonesia',
            type: 'offer',
            status: 'open',
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
            bids_count: 0,
            is_my_post: false
          },
          {
            id: '3',
            user_id: 'user3',
            user_name: 'Maya Sari',
            user_avatar: '',
            title: 'Bantuan Laporan Praktikum Kimia',
            description: 'Butuh bantuan menulis laporan praktikum untuk eksperimen kimia organik.',
            subject: 'Chemistry',
            difficulty: 'easy',
            budget: 100000,
            deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString(),
            location: 'Surabaya, Indonesia',
            type: 'request',
            status: 'open',
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
            bids_count: 3,
            is_my_post: false
          }
        ];
      }

      // Mark posts as user's own posts
      if (user) {
        assignmentPosts = assignmentPosts.map(post => ({
          ...post,
          is_my_post: String(post.user_id) === String(user.id)
        }));
      }

      setAssignments(assignmentPosts);
    } catch (error) {
      console.error('Error fetching assignments:', error);
      toast({
        title: "Error",
        description: "Gagal memuat tugas",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (amount: number) => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  };

  const formatPricing = (type: string, amount: string) => {
    const typeObj = pricingTypes.find(t => t.value === type);
    if (!amount || type === 'free' || type === 'voluntary') return "Hubungi untuk harga";
    return `${formatRupiah(parseFloat(amount))}${typeObj ? typeObj.suffix : ''}`;
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const postDate = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - postDate.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const formatDeadline = (deadline: string) => {
    const deadlineDate = new Date(deadline);
    const now = new Date();
    const diffInDays = Math.floor((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays < 0) return 'Expired';
    if (diffInDays === 0) return 'Due today';
    if (diffInDays === 1) return 'Due tomorrow';
    return `Due in ${diffInDays} days`;
  };

  const getDifficultyColor = (difficulty: string) => {
    const diff = difficulties.find(d => d.value === difficulty);
    return diff ? diff.color : 'bg-gray-100 text-gray-800';
  };

  const filteredAssignments = assignments.filter(assignment => {
    // Search filter
    if (searchTerm && !assignment.title.toLowerCase().includes(searchTerm.toLowerCase()) && 
        !assignment.description.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }

    // Subject filter
    if (selectedSubject && selectedSubject !== "all" && assignment.subject !== selectedSubject) {
      return false;
    }

    // Type filter
    if (selectedType !== "all" && assignment.type !== selectedType) {
      return false;
    }

    // Tab filter
    if (activeTab === "requests" && assignment.type !== "request") {
      return false;
    }
    if (activeTab === "offers" && assignment.type !== "offer") {
      return false;
    }

    return true;
  });

  const handleBid = (assignment: AssignmentPost) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to place a bid",
        variant: "destructive",
      });
      return;
    }

    navigate(`/assignment-bid/${assignment.id}`);
  };

  const handleContact = (assignment: AssignmentPost) => {
    navigate(`/messages?assignment=${assignment.id}&user=${assignment.user_id}`);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to create a post",
        variant: "destructive",
      });
      return;
    }

    // Validation
    if (!formData.title.trim()) {
      toast({
        title: "Error Validasi",
        description: "Silakan masukkan judul untuk postingan Anda",
        variant: "destructive",
      });
      return;
    }

    if (!formData.description.trim()) {
      toast({
        title: "Error Validasi",
        description: "Silakan jelaskan apa yang Anda butuhkan atau tawarkan",
        variant: "destructive",
      });
      return;
    }

    if (!formData.subject) {
      toast({
        title: "Error Validasi",
        description: "Silakan pilih mata pelajaran",
        variant: "destructive",
      });
      return;
    }

    if (formData.pricing_type !== 'free' && formData.pricing_type !== 'voluntary' && (!formData.budget || parseFloat(formData.budget) <= 0)) {
      toast({
        title: "Error Validasi",
        description: "Silakan masukkan jumlah anggaran yang valid",
        variant: "destructive",
      });
      return;
    }

    if (!formData.deadline) {
      toast({
        title: "Error Validasi",
        description: "Silakan tentukan batas waktu",
        variant: "destructive",
      });
      return;
    }

    if (!formData.location.trim()) {
      toast({
        title: "Error Validasi",
        description: "Silakan masukkan lokasi Anda",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Create new assignment post
      const newAssignment: AssignmentPost = {
        id: `assignment_${Date.now()}`,
        user_id: user.id,
        user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        user_avatar: '',
        title: formData.title.trim(),
        description: formData.description.trim(),
        subject: formData.subject,
        difficulty: formData.difficulty,
        budget: formData.pricing_type === 'free' || formData.pricing_type === 'voluntary' ? 0 : parseFloat(formData.budget),
        deadline: new Date(formData.deadline).toISOString(),
        location: formData.location.trim(),
        type: formData.type,
        status: 'open',
        created_at: new Date().toISOString(),
        bids_count: 0,
        is_my_post: true
      };

      // Add to local assignments
      setAssignments(prev => [newAssignment, ...prev]);

      // Save to localStorage for assignment posts
      const existingAssignments = JSON.parse(localStorage.getItem('assignment_posts') || '[]');
      const allAssignments = [newAssignment, ...existingAssignments];
      localStorage.setItem('assignment_posts', JSON.stringify(allAssignments));

      // Create timeline post
      const timelinePost = {
        id: `post_${Date.now()}_assignment`,
        type: formData.type === 'request' ? 'assignment_posted' : 'helper_available',
        user_id: user.id,
        user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        user_avatar: '',
        content: `${formData.title} - ${formData.description}`,
        subject: formData.subject,
        location: formData.location,
        price: formData.pricing_type === 'free' || formData.pricing_type === 'voluntary' ? 0 : parseFloat(formData.budget),
        price_type: formData.pricing_type,
        created_at: new Date().toISOString(),
        likes: 0,
        comments: 0,
        bids: 0,
        is_liked: false,
        is_my_post: true,
        is_bookmarked: false
      };

      // Save to localStorage for timeline feed
      const existingPosts = JSON.parse(localStorage.getItem('timeline_posts') || '[]');
      const allPosts = [timelinePost, ...existingPosts];
      localStorage.setItem('timeline_posts', JSON.stringify(allPosts));

      // Reset form
      setFormData({
        title: '',
        description: '',
        subject: '',
        difficulty: 'medium',
        pricing_type: 'hourly',
        budget: '',
        deadline: '',
        location: '',
        type: 'request'
      });

      // Close modal
      setShowCreateForm(false);

      toast({
        title: "Postingan Berhasil Dibuat",
        description: `${formData.type === 'request' ? 'Permintaan' : 'Penawaran helper'} Anda telah diposting dan akan muncul di feed timeline`,
      });

    } catch (error) {
      console.error('Error creating assignment post:', error);
      toast({
        title: "Error",
        description: "Gagal membuat postingan. Silakan coba lagi.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="text-center py-8">
          <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p>Memuat tugas...</p>
        </div>
      </div>
    );
  }


  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <BookOpen className="h-6 w-6 mr-2 text-blue-600" />
            Bimbingan Tugas
          </h2>
          <p className="text-muted-foreground">
            Temukan pembantu untuk tugas Anda atau tawarkan keahlian Anda sebagai pembantu untuk mendapatkan uang
          </p>
        </div>
        <Button onClick={() => setShowCreateForm(true)} className="flex items-center">
          <Plus className="h-4 w-4 mr-2" />
          Buat Postingan
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Label>Cari Tugas</Label>
              <div className="flex items-center space-x-2 mt-1">
                <Search className="h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Cari berdasarkan judul atau deskripsi..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Mata Pelajaran</Label>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Semua mata pelajaran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua mata pelajaran</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject} value={subject}>
                      {subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Jenis</Label>
              <Select value={selectedType} onValueChange={(value: any) => setSelectedType(value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua jenis</SelectItem>
                  <SelectItem value="request">Permintaan</SelectItem>
                  <SelectItem value="offer">Penawaran</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="requests" className="flex items-center">
            <FileText className="h-4 w-4 mr-2" />
            Requester ({assignments.filter(a => a.type === 'request').length})
          </TabsTrigger>
          <TabsTrigger value="offers" className="flex items-center">
            <Star className="h-4 w-4 mr-2" />
            Helper ({assignments.filter(a => a.type === 'offer').length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-4">
          {filteredAssignments.map((assignment) => {
            // Debug log for verification
            console.log('assignment.user_id:', assignment.user_id, 'user.id:', user?.id, 'is_my_post:', assignment.is_my_post);
            return (
              <Card key={assignment.id} className="border-orange-200 bg-orange-50">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={assignment.user_avatar} />
                        <AvatarFallback>
                          {assignment.user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold">{assignment.title}</h3>
                          {assignment.is_my_post && (
                            <Badge variant="outline" className="text-xs">Anda</Badge>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                          <span>{assignment.user_name}</span>
                          <span>•</span>
                          <Clock className="h-3 w-3" />
                          <span>{formatTimeAgo(assignment.created_at)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getDifficultyColor(assignment.difficulty)}>
                        {assignment.difficulty}
                      </Badge>
                      <Badge variant="secondary">
                        {assignment.bids_count} tawaran
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm">{assignment.description}</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <span>{assignment.subject}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{formatRupiah(assignment.budget)}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className={assignment.deadline < new Date().toISOString() ? 'text-red-600' : ''}>
                        {formatDeadline(assignment.deadline)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{assignment.location}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="flex items-center space-x-2">
                      {(!assignment.is_my_post) && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleBid(assignment)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Ajukan Tawaran
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleContact(assignment)}
                          >
                            <MessageCircle className="h-4 w-4 mr-1" />
                            Hubungi
                          </Button>
                        </>
                      )}
                    </div>
                    <Badge variant="outline" className="text-orange-600 border-orange-300">
                      Requester
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="offers" className="space-y-4">
          {filteredAssignments.map((assignment) => (
            <Card key={assignment.id} className="border-green-200 bg-green-50">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={assignment.user_avatar} />
                      <AvatarFallback>
                        {assignment.user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{assignment.title}</h3>
                        {assignment.is_my_post && (
                          <Badge variant="outline" className="text-xs">Anda</Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <span>{assignment.user_name}</span>
                        <span>•</span>
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(assignment.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={getDifficultyColor(assignment.difficulty)}>
                      {assignment.difficulty}
                    </Badge>
                    <Star className="h-4 w-4 text-yellow-500" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{assignment.description}</p>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                    <span>{assignment.subject}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{formatRupiah(assignment.budget)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Tersedia hingga {formatDeadline(assignment.deadline)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{assignment.location}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center space-x-2">
                    {user && !assignment.is_my_post && (
                      <Button
                        size="sm"
                        onClick={() => handleContact(assignment)}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        Hubungi Helper
                      </Button>
                    )}
                  </div>
                  <Badge variant="outline" className="text-green-600 border-green-300">
                    Helper
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {filteredAssignments.length === 0 && (
        <div className="text-center py-8">
          <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-muted-foreground">
            {activeTab === "requests" 
              ? "Tidak ada postingan requester ditemukan. Jadilah yang pertama meminta bantuan!"
              : "Tidak ada postingan helper ditemukan. Jadilah yang pertama menawarkan keahlian Anda!"
            }
          </p>
          <Button 
            onClick={() => setShowCreateForm(true)}
            className="mt-4"
          >
            Buat {activeTab === "requests" ? "Permintaan" : "Postingan Helper"}
          </Button>
        </div>
      )}

      {/* Create Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Buat Postingan Tugas</h2>
                <Button 
                  variant="ghost" 
                  onClick={() => setShowCreateForm(false)}
                  disabled={isSubmitting}
                >
                  ✕
                </Button>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-6">
                {/* Post Type Selection */}
                <div>
                  <Label className="text-base font-medium">Jenis Postingan</Label>
                  <div className="flex space-x-4 mt-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="type-request"
                        name="type"
                        value="request"
                        checked={formData.type === 'request'}
                        onChange={(e) => handleInputChange('type', e.target.value)}
                        className="text-blue-600"
                      />
                      <Label htmlFor="type-request" className="flex items-center">
                        <FileText className="h-4 w-4 mr-2 text-orange-600" />
                        Minta Bantuan
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="type-offer"
                        name="type"
                        value="offer"
                        checked={formData.type === 'offer'}
                        onChange={(e) => handleInputChange('type', e.target.value)}
                        className="text-blue-600"
                      />
                      <Label htmlFor="type-offer" className="flex items-center">
                        <Star className="h-4 w-4 mr-2 text-green-600" />
                        Tawarkan Bantuan
                      </Label>
                    </div>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <Label htmlFor="title">Judul *</Label>
                  <Input
                    id="title"
                    placeholder={formData.type === 'request' ? "contoh: Butuh Bantuan Tugas Kalkulus II" : "contoh: Menawarkan Bantuan Pemrograman"}
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    className="mt-1"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description">Deskripsi *</Label>
                  <Textarea
                    id="description"
                    placeholder={formData.type === 'request' 
                      ? "Jelaskan tugas Anda, apa yang Anda butuhkan bantuannya, dan persyaratan khusus..."
                      : "Jelaskan keahlian, pengalaman, dan jenis bantuan yang dapat Anda berikan..."
                    }
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className="mt-1"
                    rows={4}
                    required
                  />
                </div>

                {/* Subject and Difficulty */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="subject">Mata Pelajaran *</Label>
                    <Select value={formData.subject} onValueChange={(value) => handleInputChange('subject', value)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Pilih mata pelajaran" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((subject) => (
                          <SelectItem key={subject} value={subject}>
                            {subject}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="difficulty">Tingkat Kesulitan</Label>
                    <Select value={formData.difficulty} onValueChange={(value: any) => handleInputChange('difficulty', value)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {difficulties.map((diff) => (
                          <SelectItem key={diff.value} value={diff.value}>
                            <Badge className={diff.color}>{diff.label}</Badge>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Pricing Type and Budget */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Jenis Harga</Label>
                    <Select value={formData.pricing_type} onValueChange={(value: any) => handleInputChange('pricing_type', value)}>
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

                  {formData.pricing_type !== 'free' && formData.pricing_type !== 'voluntary' && (
                    <div>
                      <Label htmlFor="budget">{formData.type === 'request' ? 'Anggaran' : 'Tarif'} *</Label>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-sm text-muted-foreground">Rp</span>
                        <Input
                          id="budget"
                          type="number"
                          placeholder="0"
                          value={formData.budget}
                          onChange={(e) => handleInputChange('budget', e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="deadline">
                      {formData.type === 'request' ? 'Batas Waktu' : 'Tersedia Hingga'} *
                    </Label>
                    <Input
                      id="deadline"
                      type="datetime-local"
                      value={formData.deadline}
                      onChange={(e) => handleInputChange('deadline', e.target.value)}
                      className="mt-1"
                      required
                    />
                  </div>
                </div>

                {/* Location */}
                <div>
                  <LocationSearch
                    value={formData.location}
                    onChange={(value) => handleInputChange('location', value)}
                    placeholder="Cari kota atau kabupaten Anda..."
                    label="Lokasi *"
                  />
                </div>

                {/* Preview */}
                {formData.title && formData.description && (
                  <div className={`p-4 rounded-lg ${
                    formData.type === 'request' ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'
                  }`}>
                    <h4 className="font-medium mb-2">Pratinjau</h4>
                    <p className="text-sm font-medium">{formData.title}</p>
                    <p className="text-sm text-muted-foreground mt-1">{formData.description}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                      <span>{formData.subject}</span>
                      <span>•</span>
                      <span>{formatPricing(formData.pricing_type, formData.budget)}</span>
                      <span>•</span>
                      <span>{formData.location}</span>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateForm(false)}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {isSubmitting ? "Membuat..." : `Buat ${formData.type === 'request' ? 'Permintaan' : 'Postingan Helper'}`}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 