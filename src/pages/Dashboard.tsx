import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, MessageSquare, Calendar, Gavel, HandHeart, Users, BookOpen, Settings, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MessageNotification from "@/components/MessageNotification";
import { usePendingSessionRequests } from "@/hooks/usePendingSessionRequests";
import { supabase } from "@/integrations/supabase/client";
import HelperRequesterFeed from "@/components/HelperRequesterFeed";
import BookmarkList from "@/components/BookmarkList";
import HelperRequesterSetup from "@/components/HelperRequesterSetup";
import AssignmentMentoring from "@/components/AssignmentMentoring";
import GroupActivities from "@/components/GroupActivities";
import PersonalPaymentDashboard from "@/components/PersonalPaymentDashboard";
// Removed PaymentSettings from dashboard navigation to simplify UX


const Dashboard = () => {
  const { user, signOut } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const navigate = useNavigate();
  const pendingSessionCount = usePendingSessionRequests();
  const [showSetup, setShowSetup] = useState(false);
  const [activeFeature, setActiveFeature] = useState<'timeline' | 'assignments' | 'activities' | 'payments'>('timeline');

  useEffect(() => {
    // Refresh profile data when component mounts or user changes
    if (user) {
      refreshProfile();
    }
  }, [user, refreshProfile]);

  // Debug logging to see what profile data we have
  useEffect(() => {
    console.log('Dashboard - Profile data:', profile);
    console.log('Dashboard - User auth data:', user?.user_metadata);
  }, [profile, user]);

  // Activate payments view when hash indicates payments
  useEffect(() => {
    const applyHashRoute = () => {
      const hash = window.location.hash || '';
      if (hash.includes('payments')) {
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
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  // Navigation handlers for each card
  const goToSessions = () => navigate("/sessions");
  const goToPartners = () => navigate("/partners");
  const goToMessages = () => navigate("/messages");
  const goToRatings = () => navigate("/ratings");

  // Handler for clicking the badge
  const goToPendingRequests = () => {
    navigate("/sessions#pending");
    // Optionally, you can implement scrolling to the pending section in StudySessions.tsx
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-primary">Symbiote</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Avatar>
              <AvatarImage src={profile?.avatar_url || undefined} alt="Profile picture" />
              <AvatarFallback className="bg-primary text-primary-foreground">
                {getInitials(profile?.full_name || user?.user_metadata?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden md:block cursor-pointer hover:bg-muted/50 p-2 rounded-md transition-colors" onClick={() => navigate("/profile")}>
              <p className="font-medium">{profile?.full_name || user?.user_metadata?.full_name || "User"}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
              <p className="text-xs text-orange-600">Lengkapi Profil Anda</p>
            </div>

            <div className="relative cursor-pointer hover:bg-muted/50 p-2 rounded-md transition-colors" onClick={() => navigate("/messages")}>
              <MessageSquare className="h-5 w-5 text-primary" />
              <MessageNotification />
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Keluar
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold mb-2">
            Selamat datang kembali, {(profile?.full_name || user?.user_metadata?.full_name)?.split(" ")[0] || "kamu"}!
          </h2>
          <p className="text-muted-foreground">
            Siap untuk menawarkan bantuan atau mencari seseorang yang dapat membantu Anda?
          </p>
        </div>



        {/* Feature Navigation */}
        <div className="mb-6">
          <div className="flex space-x-2">
            <Button
              variant={activeFeature === 'timeline' ? 'default' : 'outline'}
              onClick={() => setActiveFeature('timeline')}
              className="flex items-center"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Helper/Requester
            </Button>
            <Button
              variant={activeFeature === 'assignments' ? 'default' : 'outline'}
              onClick={() => setActiveFeature('assignments')}
              className="flex items-center"
            >
              <BookOpen className="h-4 w-4 mr-2" />
              Bimbingan Tugas
            </Button>
            <Button
              variant={activeFeature === 'activities' ? 'default' : 'outline'}
              onClick={() => setActiveFeature('activities')}
              className="flex items-center"
            >
              <Users className="h-4 w-4 mr-2" />
              Aktivitas Kelompok
            </Button>
            <Button
              variant={activeFeature === 'payments' ? 'default' : 'outline'}
              onClick={() => setActiveFeature('payments')}
              className="flex items-center"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Payment Dashboard
            </Button>
            {/* Payment Settings button removed; Payment Dashboard is the single entry point */}

          </div>
        </div>

        {/* Active Feature Content */}
        {activeFeature === 'timeline' && (
          <>
            {/* Helper/Requester Feed */}
            <div className="mb-8">
              <HelperRequesterFeed />
            </div>
            {/* Bookmark Lists */}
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

        {/* Payment Settings view removed from dashboard */}



        {/* Helper/Requester Setup Modal */}
        {showSetup && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Atur Profil Anda</h2>
                  <Button 
                    variant="ghost" 
                    onClick={() => setShowSetup(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </Button>
                </div>
                <HelperRequesterSetup 
                  onComplete={() => {
                    setShowSetup(false);
                    // Refresh the profile data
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