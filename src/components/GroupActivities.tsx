import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useGroupActivities } from '../hooks/useGroupActivities';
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
  MapPin,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { formatRupiah } from '@/lib/feeCalculator';
import { Textarea } from './ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from '@/hooks/use-toast';

// ── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { value: 'recreation', label: 'Rekreasi' },
  { value: 'study', label: 'Kelompok Belajar' },
  { value: 'sports', label: 'Olahraga' },
  { value: 'travel', label: 'Perjalanan' },
  { value: 'social', label: 'Sosial' },
];

const STATUSES = [
  { value: 'open', label: 'Terbuka' },
  { value: 'full', label: 'Penuh' },
  { value: 'closed', label: 'Tertutup' },
  { value: 'completed', label: 'Selesai' },
];

const CATEGORY_COLORS: Record<string, string> = {
  recreation: 'bg-orange-100 text-orange-800 border-orange-200',
  study: 'bg-blue-100 text-blue-800 border-blue-200',
  sports: 'bg-green-100 text-green-800 border-green-200',
  travel: 'bg-purple-100 text-purple-800 border-purple-200',
  social: 'bg-pink-100 text-pink-800 border-pink-200',
};

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-green-100 text-green-800',
  full: 'bg-yellow-100 text-yellow-800',
  closed: 'bg-red-100 text-red-800',
  completed: 'bg-gray-100 text-gray-800',
};

const STATUS_LABELS: Record<string, string> = {
  open: 'Terbuka',
  full: 'Penuh',
  closed: 'Tertutup',
  completed: 'Selesai',
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString('id-ID', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

const formatTime = (dateString: string) =>
  new Date(dateString).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

const formatTimeAgo = (dateString: string) => {
  const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / (1000 * 60 * 60));
  if (diff < 1) return 'Baru saja';
  if (diff < 24) return `${diff} jam lalu`;
  const days = Math.floor(diff / 24);
  if (days < 7) return `${days} hari lalu`;
  return formatDate(dateString);
};

const getInitials = (name: string) =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase();

// ── Main Component ───────────────────────────────────────────────────────────

interface NewActivityForm {
  title: string;
  description: string;
  category: string;
  activity_date: Date | undefined;
  join_deadline: Date | undefined;
  location: string;
  max_participants: number;
  fee: number;
}

const EMPTY_FORM: NewActivityForm = {
  title: '',
  description: '',
  category: 'recreation',
  activity_date: undefined,
  join_deadline: undefined,
  location: '',
  max_participants: 10,
  fee: 0,
};

export default function GroupActivities() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { activities, loading, createActivity, joinActivity, leaveActivity, refetch } =
    useGroupActivities();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [activeTab, setActiveTab] = useState('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<NewActivityForm>(EMPTY_FORM);

  // ── Filters ─────────────────────────────────────────────────────────────────

  const filteredActivities = activities.filter((activity) => {
    const matchesSearch =
      activity.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      activity.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || activity.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || activity.status === selectedStatus;
    const matchesTab = activeTab === 'my-activities' ? activity.is_my_activity : true;
    return matchesSearch && matchesCategory && matchesStatus && matchesTab;
  });

  const totalInTab = activities.filter((a) =>
    activeTab === 'my-activities' ? a.is_my_activity : true
  ).length;

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: 'Harus login', variant: 'destructive' });
      return;
    }
    if (!form.activity_date || !form.join_deadline) {
      toast({ title: 'Lengkapi tanggal', description: 'Pilih tanggal aktivitas dan batas pendaftaran.', variant: 'destructive' });
      return;
    }
    if (!form.title.trim()) {
      toast({ title: 'Judul wajib diisi', variant: 'destructive' });
      return;
    }

    try {
      setSubmitting(true);
      await createActivity({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        activity_date: form.activity_date,
        join_deadline: form.join_deadline,
        location: form.location,
        max_participants: form.max_participants,
        fee: form.fee,
      });
      setShowCreateForm(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      console.error(err);
      toast({ title: 'Gagal membuat aktivitas', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (activityId: string) => {
    try {
      await joinActivity(activityId);
    } catch (err) {
      console.error(err);
      toast({ title: 'Gagal bergabung', variant: 'destructive' });
    }
  };

  const handleLeave = async (activityId: string) => {
    try {
      await leaveActivity(activityId);
    } catch (err) {
      console.error(err);
      toast({ title: 'Gagal keluar', variant: 'destructive' });
    }
  };

  // ── Loading skeleton ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center">
            <Users className="h-6 w-6 mr-2 text-purple-600" />
            Aktivitas Kelompok
          </h2>
        </div>
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Memuat aktivitas...</p>
        </div>
      </div>
    );
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Users className="h-6 w-6 mr-2 text-purple-600" />
            Aktivitas Kelompok
          </h2>
          <p className="text-muted-foreground">
            Bergabung dengan acara kelompok, perjalanan, dan kelompok belajar
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Menampilkan {filteredActivities.length} dari {totalInTab} aktivitas
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Buat Aktivitas
          </Button>
        </div>
      </div>

      {/* Filters */}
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
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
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
                  <SelectItem value="all">Semua Status</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all">
            Semua Aktivitas ({activities.length})
          </TabsTrigger>
          <TabsTrigger value="my-activities">
            Aktivitasku ({activities.filter((a) => a.is_my_activity).length})
          </TabsTrigger>
        </TabsList>

        {(['all', 'my-activities'] as const).map((tab) => (
          <TabsContent key={tab} value={tab} className="space-y-4">
            {filteredActivities.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {tab === 'my-activities'
                    ? 'Kamu belum membuat aktivitas.'
                    : 'Tidak ada aktivitas ditemukan. Jadilah yang pertama membuat!'}
                </p>
                <Button onClick={() => setShowCreateForm(true)} className="mt-4">
                  Buat Aktivitas
                </Button>
              </div>
            ) : (
              filteredActivities.map((activity) => (
                <Card
                  key={activity.id}
                  className={`hover:shadow-lg transition-shadow ${
                    activity.is_my_activity ? 'border-blue-200 bg-blue-50/30' : ''
                  }`}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={activity.organizer_avatar || undefined} />
                          <AvatarFallback>
                            {getInitials(activity.organizer_name ?? 'U')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center space-x-2 flex-wrap gap-1">
                            <h3 className="font-semibold">{activity.title}</h3>
                            {activity.is_my_activity && (
                              <Badge variant="outline" className="text-xs">Kamu</Badge>
                            )}
                            {activity.is_joined && (
                              <Badge className="bg-green-100 text-green-800 text-xs">Bergabung</Badge>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <span>oleh {activity.organizer_name}</span>
                            <span>•</span>
                            <Clock className="h-3 w-3" />
                            <span>{formatTimeAgo(activity.created_at)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <Badge className={STATUS_COLORS[activity.status]}>
                          {STATUS_LABELS[activity.status]}
                        </Badge>
                        <Badge variant="outline" className={CATEGORY_COLORS[activity.category]}>
                          {CATEGORIES.find((c) => c.value === activity.category)?.label}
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
                        <span>{activity.current_participants}/{activity.max_participants} peserta</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {activity.fee === 0 ? 'Gratis' : formatRupiah(activity.fee)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-3 border-t">
                      <div className="flex items-center space-x-2">
                        {activity.is_my_activity ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/activity/${activity.id}`)}
                          >
                            Kelola Aktivitas
                          </Button>
                        ) : activity.is_joined ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLeave(activity.id)}
                            className="text-red-600 border-red-300 hover:bg-red-50"
                          >
                            Keluar
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleJoin(activity.id)}
                            disabled={activity.status !== 'open'}
                            className="bg-purple-600 hover:bg-purple-700"
                          >
                            Bergabung
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/activity/${activity.id}`)}
                        >
                          Lihat Detail
                        </Button>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Batas: {formatDate(activity.join_deadline)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Create Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateActivity}
            className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Buat Aktivitas Kelompok</h2>
                <Button type="button" variant="ghost" onClick={() => setShowCreateForm(false)}>✕</Button>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Judul Aktivitas</Label>
                  <Input
                    id="title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Cth: Hiking Gunung Gede Weekend"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea
                    id="description"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Ceritakan tentang aktivitas ini..."
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="category">Kategori</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Tanggal Aktivitas</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal mt-1">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {form.activity_date ? format(form.activity_date, 'PPP') : <span>Pilih tanggal</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={form.activity_date}
                          onSelect={(d) => setForm({ ...form, activity_date: d })}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label>Batas Pendaftaran</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal mt-1">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {form.join_deadline ? format(form.join_deadline, 'PPP') : <span>Pilih tanggal</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={form.join_deadline}
                          onSelect={(d) => setForm({ ...form, join_deadline: d })}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <div>
                  <Label htmlFor="location">Lokasi</Label>
                  <LocationSearch
                    value={form.location}
                    onChange={(v) => setForm({ ...form, location: v })}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="max_participants">Peserta Maksimal</Label>
                    <Input
                      id="max_participants"
                      type="number"
                      min={2}
                      value={form.max_participants}
                      onChange={(e) => setForm({ ...form, max_participants: parseInt(e.target.value) || 2 })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="fee">Biaya per Peserta (Rp)</Label>
                    <Input
                      id="fee"
                      type="number"
                      min={0}
                      value={form.fee}
                      onChange={(e) => setForm({ ...form, fee: parseInt(e.target.value) || 0 })}
                      required
                    />
                    <p className="text-xs text-muted-foreground mt-1">Isi 0 jika gratis.</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-6">
                <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Buat Aktivitas
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}