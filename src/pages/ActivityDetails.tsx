import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Separator } from '../components/ui/separator';
import { 
  Users, 
  Calendar as CalendarIcon,
  Clock, 
  DollarSign,
  MapPin,
  ArrowLeft,
  User,
  Phone,
  Mail,
  MessageCircle,
  Share2,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle,
  XCircle,
  MessageSquare
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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

// Local storage key for activities
const ACTIVITIES_STORAGE_KEY = 'group_activities_data';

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

export default function ActivityDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activity, setActivity] = useState<GroupActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const categories = [
    { value: 'recreation', label: 'Rekreasi', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    { value: 'study', label: 'Kelompok Belajar', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    { value: 'sports', label: 'Olahraga', color: 'bg-green-100 text-green-800 border-green-200' },
    { value: 'travel', label: 'Perjalanan', color: 'bg-purple-100 text-purple-800 border-purple-200' },
    { value: 'social', label: 'Sosial', color: 'bg-pink-100 text-pink-800 border-pink-200' }
  ];

  const statuses = [
    { value: 'open', label: 'Terbuka', color: 'bg-green-100 text-green-800', icon: CheckCircle },
    { value: 'full', label: 'Penuh', color: 'bg-yellow-100 text-yellow-800', icon: AlertCircle },
    { value: 'closed', label: 'Tertutup', color: 'bg-red-100 text-red-800', icon: XCircle },
    { value: 'completed', label: 'Selesai', color: 'bg-gray-100 text-gray-800', icon: CheckCircle }
  ];

  useEffect(() => {
    if (id) {
      loadActivity();
    }
  }, [id, user]);

  const loadActivity = () => {
    setLoading(true);
    setTimeout(() => {
      const activities = getStoredActivities();
      const foundActivity = activities.find(a => a.id === id);
      
      if (foundActivity) {
        // Process activity to add user-specific flags
        const processedActivity = {
          ...foundActivity,
          is_my_activity: user ? foundActivity.user_id === user.id : false,
          is_joined: user ? foundActivity.participants.some((p: any) => p.id === user.id) : false,
        };
        setActivity(processedActivity);
      }
      setLoading(false);
    }, 500);
  };

  const handleJoin = async () => {
    if (!user || !activity) return;

    const activities = getStoredActivities();
    const updatedActivities = activities.map(a => 
      a.id === activity.id 
        ? { 
            ...a, 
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
    
    saveActivitiesToStorage(updatedActivities);
    setActivity(prev => prev ? {
      ...prev,
      is_joined: true,
      current_participants: prev.current_participants + 1,
      participants: [...prev.participants, {
        id: user.id,
        name: user.user_metadata?.full_name || 'Anonymous',
        avatar: user.user_metadata?.avatar_url,
        status: 'confirmed'
      }]
    } : null);
    
    alert('Berhasil bergabung dengan aktivitas!');
  };

  const handleLeave = async () => {
    if (!user || !activity) return;

    const activities = getStoredActivities();
    const updatedActivities = activities.map(a => 
      a.id === activity.id 
        ? { 
            ...a, 
            current_participants: a.current_participants - 1,
            participants: a.participants.filter(p => p.id !== user.id)
          }
        : a
    );
    
    saveActivitiesToStorage(updatedActivities);
    setActivity(prev => prev ? {
      ...prev,
      is_joined: false,
      current_participants: prev.current_participants - 1,
      participants: prev.participants.filter(p => p.id !== user.id)
    } : null);
    
    alert('Berhasil keluar dari aktivitas');
  };

  const handleDelete = async () => {
    if (!activity) return;

    const activities = getStoredActivities();
    const updatedActivities = activities.filter(a => a.id !== activity.id);
    saveActivitiesToStorage(updatedActivities);
    
    alert('Aktivitas berhasil dihapus');
    navigate('/dashboard');
  };

  const handleChatContact = () => {
    // Navigate to messages page with the activity creator
    navigate(`/messages?partner=${activity?.user_id}`);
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

  const getCategoryInfo = (category: string) => {
    return categories.find(c => c.value === category) || categories[0];
  };

  const getStatusInfo = (status: string) => {
    return statuses.find(s => s.value === status) || statuses[0];
  };

  const canJoin = activity && !activity.is_joined && activity.status === 'open' && activity.current_participants < activity.max_participants;
  const canLeave = activity && activity.is_joined && activity.status !== 'completed';
  const canEdit = activity && activity.is_my_activity && activity.status !== 'completed';
  const canDelete = activity && activity.is_my_activity;

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-8">
          <p>Memuat detail aktivitas...</p>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold mb-4">Aktivitas Tidak Ditemukan</h2>
          <p className="text-muted-foreground mb-4">
            Aktivitas yang Anda cari tidak ditemukan atau telah dihapus.
          </p>
          <Button onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Kembali ke Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/dashboard')}
          className="flex items-center"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Kembali
        </Button>
        
        <div className="flex items-center space-x-2">
          {canEdit && (
            <Button variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          )}
          
          {canDelete && (
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-red-600 border-red-300 hover:bg-red-50">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Hapus
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Hapus Aktivitas</AlertDialogTitle>
                  <AlertDialogDescription>
                    Apakah Anda yakin ingin menghapus aktivitas "{activity.title}"? 
                    Tindakan ini tidak dapat dibatalkan.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                    Hapus
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Bagikan
          </Button>
        </div>
      </div>

      {/* Activity Header */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-3">
                <h1 className="text-3xl font-bold">{activity.title}</h1>
                {activity.is_my_activity && (
                  <Badge variant="outline" className="text-xs">Anda</Badge>
                )}
                {activity.is_joined && (
                  <Badge className="bg-green-100 text-green-800">Bergabung</Badge>
                )}
              </div>
              
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                <div className="flex items-center space-x-1">
                  <User className="h-4 w-4" />
                  <span>by {activity.user_name}</span>
                </div>
                <span>•</span>
                <div className="flex items-center space-x-1">
                  <Clock className="h-4 w-4" />
                  <span>{formatTimeAgo(activity.created_at)}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Badge className={getStatusInfo(activity.status).color}>
                {getStatusInfo(activity.status).label}
              </Badge>
              <Badge variant="outline" className={getCategoryInfo(activity.category).color}>
                {getCategoryInfo(activity.category).label}
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Deskripsi Aktivitas</h2>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">{activity.description}</p>
            </CardContent>
          </Card>

          {/* Activity Details */}
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Detail Aktivitas</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-3">
                  <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Tanggal & Waktu</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(activity.activity_date)} • {formatTime(activity.activity_date)}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Lokasi</p>
                    <p className="text-sm text-muted-foreground">{activity.location}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Kapasitas</p>
                    <p className="text-sm text-muted-foreground">
                      {activity.current_participants}/{activity.max_participants} peserta
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <DollarSign className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Biaya</p>
                    <p className="text-sm text-muted-foreground">
                      {activity.fee > 0 ? formatRupiah(activity.fee) : 'Gratis'}
                    </p>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="flex items-center space-x-3">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Batas Waktu Pendaftaran</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(activity.join_deadline)} • {formatTime(activity.join_deadline)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Participants */}
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Peserta ({activity.current_participants}/{activity.max_participants})</h2>
            </CardHeader>
            <CardContent>
              {activity.participants.length > 0 ? (
                <div className="space-y-3">
                  {activity.participants.map((participant) => (
                    <div key={participant.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={participant.avatar} />
                          <AvatarFallback>{participant.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{participant.name}</p>
                          <p className="text-sm text-muted-foreground capitalize">{participant.status}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm">
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Phone className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Mail className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">Belum ada peserta yang bergabung</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Creator Info */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Pembuat Aktivitas</h3>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={activity.user_avatar} />
                  <AvatarFallback>{activity.user_name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{activity.user_name}</p>
                  <p className="text-sm text-muted-foreground">Pembuat aktivitas</p>
                </div>
              </div>
              
              <div className="mt-4 space-y-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full"
                  onClick={handleChatContact}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Kirim Pesan
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3">
                {canJoin && (
                  <Button 
                    onClick={handleJoin}
                    className="w-full bg-purple-600 hover:bg-purple-700"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Bergabung dengan Aktivitas
                  </Button>
                )}
                
                {canLeave && (
                  <Button 
                    onClick={handleLeave}
                    variant="outline" 
                    className="w-full text-red-600 border-red-300 hover:bg-red-50"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Keluar dari Aktivitas
                  </Button>
                )}
                
                {activity.status === 'full' && !activity.is_joined && (
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <AlertCircle className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                    <p className="text-sm text-yellow-800">Aktivitas sudah penuh</p>
                  </div>
                )}
                
                {activity.status === 'closed' && (
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
                    <p className="text-sm text-red-800">Pendaftaran ditutup</p>
                  </div>
                )}
                
                {activity.status === 'completed' && (
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-sm text-green-800">Aktivitas selesai</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Statistik</h3>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kapasitas</span>
                <span className="font-medium">{activity.current_participants}/{activity.max_participants}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tersisa</span>
                <span className="font-medium">{activity.max_participants - activity.current_participants} slot</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Biaya</span>
                <span className="font-medium">{activity.fee > 0 ? formatRupiah(activity.fee) : 'Gratis'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge className={getStatusInfo(activity.status).color}>
                  {getStatusInfo(activity.status).label}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 