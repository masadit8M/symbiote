import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  LogOut,
  MessageSquare,
  BookOpen,
  Users,
  CreditCard,
  Briefcase,
  HandHeart,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import MessageNotification from "@/components/MessageNotification";
import { usePendingSessionRequests } from "@/hooks/usePendingSessionRequests";
import HelperRequesterFeed from "@/components/HelperRequesterFeed";
import BookmarkList from "@/components/BookmarkList";
import HelperRequesterSetup from "@/components/HelperRequesterSetup";
import AssignmentMentoring from "@/components/AssignmentMentoring";
import GroupActivities from "@/components/GroupActivities";
import PersonalPaymentDashboard from "@/components/PersonalPaymentDashboard";
import { useModeStore } from "@/lib/modeStore";

type ActiveFeature = 'timeline' | 'assignments' | 'activities' | 'payments';

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const navigate = useNavigate();
  const pendingSessionCount = usePendingSessionRequests();
  const [showSetup, setShowSetup] = useState(false);
  const [activeFeature, setActiveFeature] = useState<ActiveFeature>('timeline');

  // Dual-role store
  const { activeMode, toggleMode } = useModeStore();

  useEffect(() => {
    if (user) refreshProfile();
  }, [user, refreshProfile]);

  // Hash-based routing untuk deep-link ke payments
  useEffect(() => {
    const applyHashRoute = () => {
      if (window.location.hash.includes('payments')) {
        setActiveFeature('payments');
      }
    };
    applyHashRoute();
    window.addEventListener('hashchange', applyHashRoute);
    return () => window.removeEventListener('hashchange', applyHashRoute);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const getInitials = (name: string | undefined) => {
    if (!name) return "U";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase();
  };

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || "Kamu";
  const firstName = displayName.split(" ")[0];

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="border-b bg-card sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <h1 className="text-xl font-bold text-primary">Symbiote</h1>
          </div>

          {/* ── Dual-role toggle ─────────────────────────────────────────── */}
          <div className="flex items-center gap-1 bg-muted rounded-full p-1">
            <button
              onClick={() => useModeStore.getState().setMode('helper')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeMode === 'helper'
                  ? 'bg-background shadow text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <HandHeart className="h-3.5 w-3.5" />
              Mode Helper
            </button>
            <button
              onClick={() => useModeStore.getState().setMode('requester')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeMode === 'requester'
                  ? 'bg-background shadow text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Mode Requester
            </button>
          </div>

          {/* Right section */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div
              className="relative cursor-pointer hover:bg-muted/50 p-2 rounded-md transition-colors"
              onClick={() => navigate("/messages")}
            >
              <MessageSquare className="h-5 w-5 text-primary" />
              <MessageNotification />
            </div>

            <div
              className="hidden md:flex items-center gap-2 cursor-pointer hover:bg-muted/50 px-2 py-1 rounded-md transition-colors"
              onClick={() => navigate("/profile")}
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {getInitials(displayName)}
                </AvatarFallback>
              </Avatar>
              <div className="leading-none">
                <p className="text-sm font-medium">{displayName}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>

            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-1" />
              Keluar
            </Button>
          </div>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 py-8">

        {/* Welcome */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold">
            Selamat datang, {firstName}!{" "}
            <span className="text-base font-normal text-muted-foreground">
              ({activeMode === 'helper' ? '🤝 Mode Helper aktif' : '🔍 Mode Requester aktif'})
            </span>
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            {activeMode === 'helper'
              ? 'Tampilkan keahlianmu dan terima permintaan dari orang yang membutuhkan.'
              : 'Temukan helper yang tepat atau buat permintaan baru.'}
          </p>
        </div>

        {/* ── Mode-aware context banner ─────────────────────────────────── */}
        {pendingSessionCount > 0 && (
          <div
            className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center justify-between cursor-pointer hover:bg-orange-100 transition-colors"
            onClick={() => navigate('/sessions#pending')}
          >
            <span className="text-sm text-orange-700">
              🔔 Ada <strong>{pendingSessionCount}</strong> permintaan sesi yang menunggu respons kamu
            </span>
            <Badge className="bg-orange-500 text-white">{pendingSessionCount}</Badge>
          </div>
        )}

        {/* ── Feature Navigation ────────────────────────────────────────── */}
        <div className="mb-6 flex flex-wrap gap-2">
          <Button
            variant={activeFeature === 'timeline' ? 'default' : 'outline'}
            onClick={() => setActiveFeature('timeline')}
            size="sm"
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            {activeMode === 'helper' ? 'Tawarkan Layanan' : 'Temukan Helper'}
          </Button>
          <Button
            variant={activeFeature === 'assignments' ? 'default' : 'outline'}
            onClick={() => setActiveFeature('assignments')}
            size="sm"
          >
            <BookOpen className="h-4 w-4 mr-2" />
            Tugas & Proyek
          </Button>
          <Button
            variant={activeFeature === 'activities' ? 'default' : 'outline'}
            onClick={() => setActiveFeature('activities')}
            size="sm"
          >
            <Users className="h-4 w-4 mr-2" />
            Aktivitas Kelompok
          </Button>
          <Button
            variant={activeFeature === 'payments' ? 'default' : 'outline'}
            onClick={() => setActiveFeature('payments')}
            size="sm"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Pembayaran
          </Button>
        </div>

        {/* ── Feature Content ───────────────────────────────────────────── */}
        {activeFeature === 'timeline' && (
          <>
            <div className="mb-8">
              <HelperRequesterFeed />
            </div>
            <BookmarkList />
          </>
        )}

        {activeFeature === 'assignments' && (
          <div className="mb-8">
            <AssignmentMentoring />
          </div>
        )}

        {activeFeature === 'activities' && (
          <div className="mb-8">
            <GroupActivities />
          </div>
        )}

        {activeFeature === 'payments' && (
          <div className="mb-8">
            <PersonalPaymentDashboard />
          </div>
        )}

        {/* Setup Modal */}
        {showSetup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Atur Profilmu</h2>
                  <Button variant="ghost" onClick={() => setShowSetup(false)}>✕</Button>
                </div>
                <HelperRequesterSetup
                  onComplete={() => {
                    setShowSetup(false);
                    refreshProfile();
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;