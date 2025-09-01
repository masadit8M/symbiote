import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import LocationSearch from './LocationSearch';
import { 
  Users, 
  Plus, 
  Search, 
  Calendar as CalendarIcon,
  Clock, 
  DollarSign,
  MapPin
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { Textarea } from './ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface GroupActivity {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  title: string;
  description: string;
  category: 'recreation' | 'study' | 'sports' | 'travel' | 'social';
  activity_date: string;
  join_deadline: string;
  location: string;
  max_participants: number;
  current_participants: number;
  fee: number;
  is_paid: boolean;
  status: 'open' | 'full' | 'closed' | 'completed';
  created_at: string;
  participants: any[];
  is_my_activity: boolean;
  is_joined: boolean;
}

interface NewActivity {
  title: string;
  description: string;
  category: string;
  activity_date: Date | undefined;
  join_deadline: Date | undefined;
  location: string;
  max_participants: number;
  fee: number;
}

// Local storage key for activities
const ACTIVITIES_STORAGE_KEY = 'group_activities_data';

// Helper functions for localStorage
const getStoredActivities = (): GroupActivity[] => {
  try {
    const stored = localStorage.getItem(ACTIVITIES_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error reading activities from localStorage:', error);
    return [];
  }
};

const saveActivitiesToStorage = (activities: GroupActivity[]) => {
  try {
    localStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(activities));
  } catch (error) {
    console.error('Error saving activities to localStorage:', error);
  }
};

export default function GroupActivities() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activities, setActivities] = useState<GroupActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [activeTab, setActiveTab] = useState('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newActivity, setNewActivity] = useState<NewActivity>({
    title: '',
    description: '',
    category: 'recreation',
    activity_date: undefined,
    join_deadline: undefined,
    location: '',
    max_participants: 10,
    fee: 0,
  });

  const categories = [
    { value: 'recreation', label: 'Rekreasi' },
    { value: 'study', label: 'Kelompok Belajar' },
    { value: 'sports', label: 'Olahraga' },
    { value: 'travel', label: 'Perjalanan' },
    { value: 'social', label: 'Sosial' }
  ];

  const statuses = [
    { value: 'open', label: 'Terbuka' },
    { value: 'full', label: 'Penuh' },
    { value: 'closed', label: 'Tertutup' },
    { value: 'completed', label: 'Selesai' }
  ];

  // Load activities from localStorage and process them
  const fetchActivities = async () => {
    setLoading(true);
    
    // Simulate loading delay
    setTimeout(() => {
      const storedActivities = getStoredActivities();
      
      // Process activities to add user-specific flags
      const processedActivities = storedActivities.map(activity => {
        const isJoined = user ? activity.participants.some((p: any) => p.id === user.id) : false;
        return {
          ...activity,
          is_my_activity: user ? activity.user_id === user.id : false,
          is_joined: isJoined,
        };
      });
      
      setActivities(processedActivities);
      setLoading(false);
    }, 500);
  };

  useEffect(() => {
    if (user) {
      fetchActivities();
    }
  }, [user]);


  
  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('You must be logged in to create an activity.');
      return;
    }

    if (!newActivity.activity_date || !newActivity.join_deadline) {
      alert('Please select an activity date and join deadline.');
      return;
    }

    // Create new activity
    const newActivityData: GroupActivity = {
      id: Date.now().toString(), // Simple ID generation
      user_id: user.id,
      user_name: user.user_metadata?.full_name || 'Anonymous',
      user_avatar: user.user_metadata?.avatar_url,
      title: newActivity.title,
      description: newActivity.description,
      category: newActivity.category as any,
      activity_date: newActivity.activity_date.toISOString(),
      join_deadline: newActivity.join_deadline.toISOString(),
      location: newActivity.location,
      max_participants: newActivity.max_participants,
      current_participants: 0,
      fee: newActivity.fee,
      is_paid: newActivity.fee > 0,
      status: 'open',
      created_at: new Date().toISOString(),
      participants: [],
      is_my_activity: true,
      is_joined: false,
    };

    // Get current activities from localStorage
    const currentActivities = getStoredActivities();
    
    // Add new activity to the beginning (most recent first)
    const updatedActivities = [newActivityData, ...currentActivities];
    
    // Save to localStorage
    saveActivitiesToStorage(updatedActivities);
    
    // Update local state
    setActivities(prev => [newActivityData, ...prev]);
    
    setShowCreateForm(false);
    setNewActivity({
      title: '',
      description: '',
      category: 'recreation',
      activity_date: undefined,
      join_deadline: undefined,
      location: '',
      max_participants: 10,
      fee: 0,
    });
    
    alert('Activity created successfully!');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Baru saja';
    if (diffInHours < 24) return `${diffInHours} jam yang lalu`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} hari yang lalu`;
    return formatDate(dateString);
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      recreation: 'bg-orange-100 text-orange-800 border-orange-200',
      study: 'bg-blue-100 text-blue-800 border-blue-200',
      sports: 'bg-green-100 text-green-800 border-green-200',
      travel: 'bg-purple-100 text-purple-800 border-purple-200',
      social: 'bg-pink-100 text-pink-800 border-pink-200'
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusColor = (status: string) => {
    const colors = {
      open: 'bg-green-100 text-green-800',
      full: 'bg-yellow-100 text-yellow-800',
      closed: 'bg-red-100 text-red-800',
      completed: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const handleJoin = async (activity: GroupActivity) => {
    if (!user) {
      alert('Silakan masuk untuk bergabung dengan aktivitas');
      return;
    }

    // Update local state
    const updatedActivities = activities.map(a => 
      a.id === activity.id 
        ? { 
            ...a, 
            is_joined: true, 
            current_participants: a.current_participants + 1,
            participants: [...a.participants, {
              id: user.id,
              name: user.user_metadata?.full_name || 'Anonymous',
              avatar: user.user_metadata?.avatar_url,
              status: 'confirmed'
            }]
          }
        : a
    );
    
    setActivities(updatedActivities);
    
    // Update localStorage
    saveActivitiesToStorage(updatedActivities);
    
    alert('Berhasil bergabung dengan aktivitas!');
  };

  const handleLeave = async (activity: GroupActivity) => {
    if (!user) {
      alert('Silakan masuk untuk keluar dari aktivitas');
      return;
    }

    // Update local state
    const updatedActivities = activities.map(a => 
      a.id === activity.id 
        ? { 
            ...a, 
            is_joined: false, 
            current_participants: a.current_participants - 1,
            participants: a.participants.filter(p => p.id !== user.id)
          }
        : a
    );
    
    setActivities(updatedActivities);
    
    // Update localStorage
    saveActivitiesToStorage(updatedActivities);
    
    alert('Berhasil keluar dari aktivitas');
  };

  const filteredActivities = activities.filter(activity => {
    const matchesSearch = activity.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || activity.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || activity.status === selectedStatus;
    
    let matchesTab = true;
    if (activeTab === 'my-activities') {
      matchesTab = activity.is_my_activity;
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesTab;
  });

  // Total count before search/category/status filters, per active tab
  const totalInActiveTab = activities.filter(activity => {
    if (activeTab === 'my-activities') return activity.is_my_activity;
    return true; // 'all'
  }).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold flex items-center">
              <Users className="h-6 w-6 mr-2 text-purple-600" />
              Aktivitas Kelompok
            </h2>
            <p className="text-muted-foreground">
              Bergabung dengan acara kelompok, perjalanan, dan kelompok belajar dengan siswa lain
            </p>
          </div>
        </div>
        <div className="text-center py-8">
          <p>Memuat aktivitas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Users className="h-6 w-6 mr-2 text-purple-600" />
            Group Activities
          </h2>
          <p className="text-muted-foreground">
            Join group events, trips, and study groups with other students
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Showing {filteredActivities.length} of {totalInActiveTab} activities
          </p>
        </div>
        <Button onClick={() => setShowCreateForm(true)} className="flex items-center">
          <Plus className="h-4 w-4 mr-2" />
          Buat Aktivitas
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Label>Cari Aktivitas</Label>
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
              <Label>Kategori</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Semua kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua kategori</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua status</SelectItem>
                  {statuses.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all">Semua Aktivitas ({activities.length})</TabsTrigger>
          <TabsTrigger value="my-activities">Aktivitas Saya ({activities.filter(a => a.is_my_activity).length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {filteredActivities.map((activity) => (
            <Card key={activity.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={activity.user_avatar} />
                      <AvatarFallback>
                        {activity.user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{activity.title}</h3>
                        {activity.is_my_activity && (
                          <Badge variant="outline" className="text-xs">You</Badge>
                        )}
                        {activity.is_joined && (
                          <Badge className="bg-green-100 text-green-800">Bergabung</Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <span>by {activity.user_name}</span>
                        <span>•</span>
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(activity.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={getStatusColor(activity.status)}>
                      {activity.status}
                    </Badge>
                    <Badge variant="outline" className={getCategoryColor(activity.category)}>
                      {categories.find(c => c.value === activity.category)?.label}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{activity.description}</p>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium">{formatDate(activity.activity_date)}</div>
                      <div className="text-xs text-muted-foreground">{formatTime(activity.activity_date)}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{activity.location}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{activity.current_participants}/{activity.max_participants} participants</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{formatRupiah(activity.fee)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t">
                  <h4 className="text-sm font-semibold mb-2">Participants ({activity.current_participants}/{activity.max_participants})</h4>
                  <div className="flex items-center space-x-2">
                    {activity.participants.map((participant) => (
                      <TooltipProvider key={participant.id}>
                        <Tooltip>
                          <TooltipTrigger>
                            <Avatar className="h-8 w-8 border-2 border-white">
                              <AvatarImage src={participant.avatar} />
                              <AvatarFallback>{participant.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{participant.name} - <span className="capitalize">{participant.status}</span></p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center space-x-2">
                    {activity.is_joined ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleLeave(activity)}
                        className="text-red-600 border-red-300 hover:bg-red-50"
                      >
                        Leave Activity
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleJoin(activity)}
                        disabled={activity.status !== 'open'}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        Join Activity
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/activity/${activity.id}`)}
                    >
                      View Details
                    </Button>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Join deadline: {formatDate(activity.join_deadline)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="my-activities" className="space-y-4">
          {filteredActivities.map((activity) => (
            <Card key={activity.id} className="border-blue-200 bg-blue-50">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={activity.user_avatar} />
                      <AvatarFallback>
                        {activity.user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{activity.title}</h3>
                        <Badge variant="outline" className="text-xs">Anda</Badge>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <span>by {activity.user_name}</span>
                        <span>•</span>
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(activity.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={getStatusColor(activity.status)}>
                      {activity.status}
                    </Badge>
                    <Badge variant="outline" className={getCategoryColor(activity.category)}>
                      {categories.find(c => c.value === activity.category)?.label}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{activity.description}</p>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium">{formatDate(activity.activity_date)}</div>
                      <div className="text-xs text-muted-foreground">{formatTime(activity.activity_date)}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{activity.location}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{activity.current_participants}/{activity.max_participants} participants</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{formatRupiah(activity.fee)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t">
                  <h4 className="text-sm font-semibold mb-2">Participants ({activity.current_participants}/{activity.max_participants})</h4>
                  <div className="flex items-center space-x-2">
                    {activity.participants.map((participant) => (
                      <TooltipProvider key={participant.id}>
                        <Tooltip>
                          <TooltipTrigger>
                            <Avatar className="h-8 w-8 border-2 border-white">
                              <AvatarImage src={participant.avatar} />
                              <AvatarFallback>{participant.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{participant.name} - <span className="capitalize">{participant.status}</span></p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/activity/${activity.id}`)}
                    >
                      Kelola Aktivitas
                    </Button>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Join deadline: {formatDate(activity.join_deadline)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>


      </Tabs>

      {filteredActivities.length === 0 && (
        <div className="text-center py-8">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-muted-foreground">
            {activeTab === "my-activities" 
              ? "Anda belum membuat aktivitas apapun."
              : "Tidak ada aktivitas ditemukan. Jadilah yang pertama membuatnya!"
            }
          </p>
          <Button 
            onClick={() => setShowCreateForm(true)}
            className="mt-4"
          >
            Buat Aktivitas
          </Button>
        </div>
      )}

      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCreateActivity} className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Buat Aktivitas Kelompok</h2>
                <Button 
                  variant="ghost" 
                  onClick={() => setShowCreateForm(false)}
                >
                  ✕
                </Button>
              </div>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Judul Aktivitas</Label>
                  <Input id="title" value={newActivity.title} onChange={(e) => setNewActivity({...newActivity, title: e.target.value})} required />
                </div>
                <div>
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea id="description" value={newActivity.description} onChange={(e) => setNewActivity({...newActivity, description: e.target.value})} required />
                </div>
                <div>
                  <Label htmlFor="category">Kategori</Label>
                   <Select value={newActivity.category} onValueChange={(value) => setNewActivity({...newActivity, category: value})}>
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="activity_date">Tanggal Aktivitas</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="activity_date"
                          variant={"outline"}
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {newActivity.activity_date ? format(newActivity.activity_date, "PPP") : <span>Pilih tanggal</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={newActivity.activity_date}
                          onSelect={(date) => setNewActivity({...newActivity, activity_date: date})}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                   <div>
                    <Label htmlFor="join_deadline">Batas Waktu Pendaftaran</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="join_deadline"
                          variant={"outline"}
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {newActivity.join_deadline ? format(newActivity.join_deadline, "PPP") : <span>Pilih tanggal</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={newActivity.join_deadline}
                          onSelect={(date) => setNewActivity({...newActivity, join_deadline: date})}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <div>
                  <Label htmlFor="location">Lokasi</Label>
                  <LocationSearch 
                    value={newActivity.location} 
                    onChange={(value) => setNewActivity({...newActivity, location: value})} 
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="max_participants">Partisipan Maksimal</Label>
                    <Input id="max_participants" type="number" value={newActivity.max_participants} onChange={(e) => setNewActivity({...newActivity, max_participants: parseInt(e.target.value) || 0})} required />
                  </div>
                  <div>
                    <Label htmlFor="fee">Biaya (Rp)</Label>
                    <Input id="fee" type="number" value={newActivity.fee} onChange={(e) => setNewActivity({...newActivity, fee: parseInt(e.target.value) || 0})} required />
                    <p className="text-xs text-muted-foreground mt-1">Isi 0 jika gratis.</p>
                  </div>
                </div>

              </div>
               <div className="flex justify-end space-x-2 pt-6">
                <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>Batal</Button>
                <Button type="submit">Buat Aktivitas</Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
} 