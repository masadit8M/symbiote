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
  difficulty: string;
  budget: number;
  deadline: string;
  location: string;
  type: string;
  status: string;
  created_at: string;
  bids_count: number;
  is_my_post?: boolean;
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
  // Indonesian School/College Subjects organized by category
  const subjectCategories = {
    "High School (SMA/SMK)": [
      "Mathematics", "Physics", "Chemistry", "Biology", "Indonesian Language",
      "English", "Geography", "Economics", "Sociology", "History",
      "Civics (PKn)", "Religious Studies", "Arts & Culture", "Physical Education",
      "Accounting", "Computer Science (TIK)"
    ],
    "College - Science & Engineering": [
      "Calculus", "Linear Algebra", "Statistics", "Discrete Mathematics",
      "Programming", "Data Structures", "Algorithms", "Database Systems",
      "Computer Networks", "Artificial Intelligence", "Machine Learning",
      "Civil Engineering", "Electrical Engineering", "Mechanical Engineering",
      "Chemical Engineering", "Structural Analysis", "Thermodynamics"
    ],
    "College - Social & Humanities": [
      "Microeconomics", "Macroeconomics", "Management", "Marketing",
      "Accounting", "Finance", "Business Law", "Psychology",
      "Sociology", "Political Science", "International Relations",
      "Communication Studies", "Philosophy", "Literature", "Anthropology"
    ],
    "College - Health & Medicine": [
      "Anatomy", "Physiology", "Biochemistry", "Pharmacology",
      "Pathology", "Nursing", "Public Health", "Nutrition",
      "Medical Ethics", "Clinical Practice"
    ],
    "Languages": [
      "English", "Indonesian (Bahasa)", "Japanese", "Mandarin",
      "Korean", "German", "French", "Arabic"
    ],
    "Other": [
      "Thesis/Skripsi", "Research Methods", "Academic Writing",
      "Presentation Skills", "Project Management"
    ]
  };

  // Flatten subjects for dropdown
  const subjects = Object.values(subjectCategories).flat();

  const difficulties = [
    { value: 'easy', label: 'Easy', color: 'bg-green-100 text-green-800' },
    { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'hard', label: 'Hard', color: 'bg-red-100 text-red-800' }
  ];

  const pricingTypes = [
    { value: "free", label: "Free", icon: Gift, suffix: "" },
    { value: "hourly", label: "Per Hour", icon: Clock, suffix: "/hour" },
    { value: "daily", label: "Per Day", icon: Calendar, suffix: "/day" },
    { value: "weekly", label: "Per Week", icon: Calendar, suffix: "/week" },
    { value: "monthly", label: "Per Month", icon: Calendar, suffix: "/month" },
    { value: "per_event", label: "Per Event", icon: Calendar, suffix: "/event" },
    { value: "per_session", label: "Per Session", icon: Clock, suffix: "/session" },
    { value: "per_activity", label: "Per Activity", icon: Activity, suffix: "/activity" },
    { value: "voluntary", label: "Voluntary Contribution", icon: Heart, suffix: "" },
    { value: "fixed", label: "Fixed Price", icon: DollarSign, suffix: "" },
  ];

  useEffect(() => {
    fetchAssignments();
  }, [user]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);

      // Get assignments from Supabase
      const { data, error } = await supabase
        .from('assignment_posts')
        .select('*')
        .order('created_at', { ascending: false });

      // If table doesn't exist or other error, just use empty array silently
      if (error) {
        console.warn('Assignment posts table may not exist yet:', error.message);
        setAssignments([]);
        setLoading(false);
        return;
      }

      // Mark posts as user's own posts
      if (user) {
        setAssignments((data || []).map((post: AssignmentPost) => ({
          ...post,
          is_my_post: String(post.user_id) === String(user.id)
        })));
      } else {
        setAssignments((data || []).map((post: AssignmentPost) => ({
          ...post,
          is_my_post: false
        })));
      }

    } catch (error) {
      console.error('Error fetching assignments:', error);
      // Silently fail - just show empty state
      setAssignments([]);
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (amount: number) => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  };

  const formatPricing = (type: string, amount: string) => {
    const typeObj = pricingTypes.find(t => t.value === type);
    if (!amount || type === 'free' || type === 'voluntary') return "Contact for price";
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

  // Total count for current tab (before search/subject/type filters)
  const totalInActiveTab = assignments.filter(a => {
    if (activeTab === "requests") return a.type === "request";
    if (activeTab === "offers") return a.type === "offer";
    return true;
  }).length;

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

  const handleContact = async (assignment: AssignmentPost) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to send a message",
        variant: "destructive",
      });
      return;
    }
    // Send a private message before navigating
    const content = `I'm interested in helping with your task: ${assignment.title}`;
    const { error } = await supabase.from('private_messages').insert([
      {
        sender_id: user.id,
        receiver_id: assignment.user_id,
        content,
        created_at: new Date().toISOString(),
        read_at: null
      }
    ]);
    if (error) {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    navigate(`/messages?partner=${assignment.user_id}`);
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
        title: "Validation Error",
        description: "Please enter a title for your post",
        variant: "destructive",
      });
      return;
    }

    if (!formData.description.trim()) {
      toast({
        title: "Validation Error",
        description: "Please describe what you need or offer",
        variant: "destructive",
      });
      return;
    }

    if (!formData.subject) {
      toast({
        title: "Validation Error",
        description: "Please select a subject",
        variant: "destructive",
      });
      return;
    }

    if (formData.pricing_type !== 'free' && formData.pricing_type !== 'voluntary' && (!formData.budget || parseFloat(formData.budget) <= 0)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid budget amount",
        variant: "destructive",
      });
      return;
    }

    if (!formData.deadline) {
      toast({
        title: "Validation Error",
        description: "Please set a deadline",
        variant: "destructive",
      });
      return;
    }

    if (!formData.location.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter your location",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Create new assignment post (only fields in table)
      const assignmentInsert = {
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
        bids_count: 0
      };
      // Insert into Supabase
      const { error: insertError } = await supabase
        .from('assignment_posts')
        .insert([assignmentInsert]);
      if (insertError) {
        console.error('Supabase error:', insertError);
        throw insertError;
      }
      // Create timeline post with source for fee calculation
      const timelinePost = {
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
        // Mark as assignment_mentoring for 2.5% student fee (vs 5% for helper_requester)
        source: 'assignment_mentoring'
      };
      await supabase.from('timeline_posts').insert([timelinePost]);
      // Refresh assignments
      await fetchAssignments();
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
      setShowCreateForm(false);
      toast({
        title: "Post Created Successfully",
        description: `Your ${formData.type === 'request' ? 'request' : 'helper offer'} has been posted and will appear in the timeline feed`,
      });
    } catch (error) {
      console.error('Error creating assignment post:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create post. Please try again.",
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
          <p>Loading tasks...</p>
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
            Assignment Mentoring
          </h2>
          <p className="text-muted-foreground">
            Find helpers for your assignments or offer your expertise as a helper to earn money
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Showing {filteredAssignments.length} of {totalInActiveTab} posts
          </p>
        </div>
        <Button onClick={() => setShowCreateForm(true)} className="flex items-center">
          <Plus className="h-4 w-4 mr-2" />
          Create Post
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Label>Search Tasks</Label>
              <div className="flex items-center space-x-2 mt-1">
                <Search className="h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by title or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Subject</Label>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="All subjects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All subjects</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject} value={subject}>
                      {subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type</Label>
              <Select value={selectedType} onValueChange={(value: any) => setSelectedType(value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="request">Request</SelectItem>
                  <SelectItem value="offer">Offer</SelectItem>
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
                            <Badge variant="outline" className="text-xs">You</Badge>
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
                        {assignment.bids_count} offers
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
                            onClick={() => handleContact(assignment)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <MessageCircle className="h-4 w-4 mr-1" />
                            Contact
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
                          <Badge variant="outline" className="text-xs">You</Badge>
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
                    <span>Available until {formatDeadline(assignment.deadline)}</span>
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
                        Contact Helper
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
              ? "No requester posts found. Be the first to ask for help!"
              : "No helper posts found. Be the first to offer your expertise!"}
          </p>
          <Button
            onClick={() => setShowCreateForm(true)}
            className="mt-4"
          >
            Create {activeTab === "requests" ? "Request" : "Helper Post"}
          </Button>
        </div>
      )}

      {/* Create Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Create Assignment Post</h2>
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
                  <Label className="text-base font-medium">Post Type</Label>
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
                        Request Help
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
                        Offer Help
                      </Label>
                    </div>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder={formData.type === 'request' ? "e.g.: Need Help with Calculus II Assignment" : "e.g.: Offering Programming Help"}
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    className="mt-1"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder={formData.type === 'request'
                      ? "Describe your task, what help you need, and any specific requirements..."
                      : "Describe your expertise, experience, and the kind of help you can provide..."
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
                    <Label htmlFor="subject">Subject *</Label>
                    <Select value={formData.subject} onValueChange={(value) => handleInputChange('subject', value)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select a subject" />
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
                    <Label htmlFor="difficulty">Difficulty Level</Label>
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
                    <Label>Price Type</Label>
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
                      <Label htmlFor="budget">{formData.type === 'request' ? 'Budget' : 'Rate'} *</Label>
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
                      {formData.type === 'request' ? 'Deadline' : 'Available Until'} *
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
                    placeholder="Search your city or district..."
                    label="Location *"
                  />
                </div>

                {/* Preview */}
                {formData.title && formData.description && (
                  <div className={`p-4 rounded-lg ${formData.type === 'request' ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'
                    }`}>
                    <h4 className="font-medium mb-2">Preview</h4>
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
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {isSubmitting ? "Creating..." : `Create ${formData.type === 'request' ? 'Request' : 'Helper Post'}`}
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