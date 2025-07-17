import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogOut, MessageSquare, Calendar, Gavel, HandHeart, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MessageNotification from "@/components/MessageNotification";
import { usePendingSessionRequests } from "@/hooks/usePendingSessionRequests";

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const pendingSessionCount = usePendingSessionRequests();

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
            <span className="text-muted-foreground">Study Together, Succeed Together</span>
          </div>
          <div className="flex items-center space-x-4">
            <Avatar>
              <AvatarFallback className="bg-primary text-primary-foreground">
                {getInitials(user?.user_metadata?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden md:block">
              <p className="font-medium">{user?.user_metadata?.full_name || "User"}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">
            Welcome back, {user?.user_metadata?.full_name?.split(" ")[0] || "there"}!
          </h2>
          <p className="text-muted-foreground">
            Ready to offer help or find someone who can assist you?
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={goToSessions}>
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Sessions</p>
                <p className="text-2xl font-bold">0</p>
              </div>
              <div className="relative">
                <Calendar className="h-8 w-8 text-primary" />
                {pendingSessionCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -8,
                      right: -8,
                      background: "red",
                      color: "white",
                      borderRadius: "50%",
                      padding: "2px 6px",
                      fontSize: "12px",
                      fontWeight: "bold",
                      minWidth: "20px",
                      textAlign: "center",
                      cursor: "pointer",
                      zIndex: 10,
                    }}
                    onClick={e => {
                      e.stopPropagation();
                      goToPendingRequests();
                    }}
                    title="View pending session requests"
                  >
                    {pendingSessionCount}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={goToMessages}>
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Messages</p>
                <p className="text-2xl font-bold">0</p>
              </div>
              <MessageSquare className="h-8 w-8 text-primary" />
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/marketplace")}>
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Helper Network</p>
                <p className="text-2xl font-bold">Browse</p>
              </div>
              <Users className="h-8 w-8 text-primary" />
            </CardContent>
          </Card>
        </div>

        {/* Restore large Messages card below stat cards */}
        <Card className="hover:shadow-lg transition-shadow mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <MessageSquare className="h-5 w-5 mr-2 text-primary" />
              Messages
              <span className="ml-2"><MessageNotification /></span>
              <Button size="sm" variant="outline" className="ml-2" onClick={goToMessages}>
                View Messages
              </Button>
            </CardTitle>
            <CardDescription>
              Check your conversations and study session requests
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Helper/Requester Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="bg-green-50 border-green-200 hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center text-green-800">
                <HandHeart className="h-5 w-5 mr-2" />
                Be a Helper
              </CardTitle>
              <CardDescription className="text-green-700">
                Earn money by offering your skills and expertise to help others with various tasks
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => navigate("/marketplace")}>
                Browse Helper Opportunities
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-orange-50 border-orange-200 hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center text-orange-800">
                <Users className="h-5 w-5 mr-2" />
                Need Help?
              </CardTitle>
              <CardDescription className="text-orange-700">
                Find qualified helpers who can assist you with tasks and projects you need support with
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-orange-600 hover:bg-orange-700" onClick={() => navigate("/marketplace")}>
                Find Helpers
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Assignment Auctions Section */}
        <div className="grid grid-cols-1 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Gavel className="h-5 w-5 mr-2 text-primary" />
                Assignment Auctions
              </CardTitle>
              <CardDescription>
                Post tasks or assignments and let helpers bid on them
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" onClick={() => navigate("/auctions")}>Browse Auctions</Button>
            </CardContent>
          </Card>
        </div>

        {/* Profile Completion Prompt */}
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="text-orange-800">Complete Your Profile</CardTitle>
            <CardDescription className="text-orange-700">
              Set up your profile to start helping others or finding help for your tasks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-sm text-orange-700">
                Add your skills, bio, pricing information, and payment details to get started
              </div>
              <Button onClick={() => navigate("/profile")}>Complete Profile</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;