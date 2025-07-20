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
  Calendar, 
  MapPin, 
  Clock, 
  DollarSign
} from 'lucide-react';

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

export default function GroupActivities() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activities, setActivities] = useState<GroupActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [activeTab, setActiveTab] = useState('all');
  const [showCreateForm, setShowCreateForm] = useState(false);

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

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      
      const demoActivities: GroupActivity[] = [
        {
          id: '1',
          user_id: 'user1',
          user_name: 'Ahmad Rizki',
          user_avatar: '',
          title: 'Perjalanan Mendaki Gunung Bromo',
          description: 'Bergabunglah dengan kami untuk petualangan mendaki yang seru ke Gunung Bromo.',
          category: 'recreation',
          activity_date: '2024-02-15T06:00:00Z',
          join_deadline: '2024-02-10T23:59:59Z',
          location: 'Mount Bromo, East Java',
          max_participants: 15,
          current_participants: 8,
          fee: 500000,
          is_paid: true,
          status: 'open',
          created_at: '2024-01-20T10:00:00Z',
          participants: [],
          is_my_activity: false,
          is_joined: false
        },
        {
          id: '2',
          user_id: 'user2',
          user_name: 'Budi Santoso',
          user_avatar: '',
          title: 'Kelompok Belajar: Matematika Lanjutan',
          description: 'Kelompok belajar mingguan untuk matematika lanjutan.',
          category: 'study',
          activity_date: '2024-02-01T19:00:00Z',
          join_deadline: '2024-01-30T23:59:59Z',
          location: 'Campus Library, Room 301',
          max_participants: 10,
          current_participants: 6,
          fee: 0,
          is_paid: false,
          status: 'open',
          created_at: '2024-01-18T14:00:00Z',
          participants: [],
          is_my_activity: true,
          is_joined: true
        }
      ];

      setActivities(demoActivities);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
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

    try {
      setActivities(prev => prev.map(a => 
        a.id === activity.id 
          ? { ...a, is_joined: true, current_participants: a.current_participants + 1 }
          : a
      ));
      
      alert('Berhasil bergabung dengan aktivitas!');
    } catch (error) {
      console.error('Error joining activity:', error);
      alert('Gagal bergabung dengan aktivitas');
    }
  };

  const handleLeave = async (activity: GroupActivity) => {
    if (!user) {
      alert('Silakan masuk untuk keluar dari aktivitas');
      return;
    }

    try {
      setActivities(prev => prev.map(a => 
        a.id === activity.id 
          ? { ...a, is_joined: false, current_participants: a.current_participants - 1 }
          : a
      ));
      
      alert('Berhasil keluar dari aktivitas');
    } catch (error) {
      console.error('Error leaving activity:', error);
      alert('Gagal keluar dari aktivitas');
    }
  };

  const filteredActivities = activities.filter(activity => {
    const matchesSearch = activity.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || activity.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || activity.status === selectedStatus;
    
    let matchesTab = true;
    if (activeTab === 'my-activities') {
      matchesTab = activity.is_my_activity;
    } else if (activeTab === 'joined') {
      matchesTab = activity.is_joined;
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesTab;
  });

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
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">Semua Aktivitas ({activities.length})</TabsTrigger>
          <TabsTrigger value="my-activities">Aktivitas Saya ({activities.filter(a => a.is_my_activity).length})</TabsTrigger>
          <TabsTrigger value="joined">Bergabung ({activities.filter(a => a.is_joined).length})</TabsTrigger>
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
                    <Calendar className="h-4 w-4 text-muted-foreground" />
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
                    <Calendar className="h-4 w-4 text-muted-foreground" />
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

        <TabsContent value="joined" className="space-y-4">
          {filteredActivities.map((activity) => (
            <Card key={activity.id} className="border-green-200 bg-green-50">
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
                        <Badge variant="outline" className="text-xs">Bergabung</Badge>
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
                    <Calendar className="h-4 w-4 text-muted-foreground" />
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

                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleLeave(activity)}
                      className="text-red-600 border-red-300 hover:bg-red-50"
                    >
                      Keluar Aktivitas
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/activity/${activity.id}`)}
                    >
                      Lihat Detail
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
              : activeTab === "joined"
              ? "Anda belum bergabung dengan aktivitas apapun."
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
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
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
              <p className="text-muted-foreground">Form pembuatan akan segera hadir...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 