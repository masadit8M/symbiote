import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, MessageSquare, Calendar, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Chat from "@/components/Chat";
import MessageNotification from "@/components/MessageNotification";

interface StudySession {
  id: string;
  subject: string;
  description: string | null;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled';
  scheduled_at: string | null;
  meeting_type: 'in_person' | 'virtual' | 'both';
  requester_id: string;
  helper_id: string;
  created_at: string;
  requester_profile?: {
    full_name: string;
    university: string;
    major: string;
  } | null;
  helper_profile?: {
    full_name: string;
    university: string;
    major: string;
  } | null;
}

const Messages = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChatSession, setActiveChatSession] = useState<StudySession | null>(null);

  useEffect(() => {
    if (user) {
      fetchSessions();
    }
  }, [user]);

  const fetchSessions = async () => {
    if (!user) return;

    try {
      // First fetch the study sessions
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('study_sessions')
        .select('*')
        .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (sessionsError) throw sessionsError;

      if (!sessionsData || sessionsData.length === 0) {
        setSessions([]);
        return;
      }

      // Get all unique user IDs
      const userIds = [...new Set([
        ...sessionsData.map(session => session.requester_id),
        ...sessionsData.map(session => session.helper_id)
      ])];

      // Fetch profiles for all users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, university, major')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // Create a map of user_id to profile for quick lookup
      const profileMap = new Map(profilesData?.map(profile => [profile.user_id, profile]) || []);

      // Combine sessions with profile data
      const sessionsWithProfiles = sessionsData.map(session => ({
        ...session,
        requester_profile: profileMap.get(session.requester_id) || null,
        helper_profile: profileMap.get(session.helper_id) || null
      }));

      setSessions(sessionsWithProfiles as StudySession[]);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast({
        title: "Error",
        description: "Failed to load study sessions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSessionAction = async (sessionId: string, action: 'accept' | 'decline') => {
    try {
      const status = action === 'accept' ? 'accepted' : 'cancelled';
      
      const { error } = await supabase
        .from('study_sessions')
        .update({ status })
        .eq('id', sessionId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Session ${action}ed successfully`,
      });

      fetchSessions(); // Refresh the list
    } catch (error) {
      console.error(`Error ${action}ing session:`, error);
      toast({
        title: "Error",
        description: `Failed to ${action} session`,
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isUserHelper = (session: StudySession) => session.helper_id === user?.id;

  const handleOpenChat = (session: StudySession) => {
    setActiveChatSession(session);
  };

  const handleCloseChat = () => {
    setActiveChatSession(null);
  };

  const getPartnerName = (session: StudySession) => {
    if (isUserHelper(session)) {
      return session.requester_profile?.full_name || "Unknown User";
    } else {
      return session.helper_profile?.full_name || "Unknown User";
    }
  };

  if (activeChatSession) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <h1 className="text-2xl font-bold text-primary">Messages & Sessions</h1>
          </div>
        </header>
        
        <div className="container mx-auto px-4 py-8">
          <Chat 
            sessionId={activeChatSession.id}
            partnerName={getPartnerName(activeChatSession)}
            onBack={handleCloseChat}
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <h1 className="text-2xl font-bold text-primary">Messages & Sessions</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <MessageNotification />
              <span className="text-sm text-muted-foreground">Notifications</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-2">Study Session Requests</h2>
          <p className="text-muted-foreground">
            Manage your study session requests and communications
          </p>
        </div>

        {sessions.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No messages yet</h3>
              <p className="text-muted-foreground mb-4">
                Start by browsing students and requesting study sessions
              </p>
              <Button onClick={() => navigate("/browse-students")}>
                Find Study Partners
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => (
              <Card key={session.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{session.subject}</CardTitle>
                      <CardDescription>
                        {isUserHelper(session) ? (
                          <>
                            Request from <strong>{session.requester_profile?.full_name}</strong>
                            <br />
                            {session.requester_profile?.major} at {session.requester_profile?.university}
                          </>
                        ) : (
                          <>
                            Session with <strong>{session.helper_profile?.full_name}</strong>
                            <br />
                            {session.helper_profile?.major} at {session.helper_profile?.university}
                          </>
                        )}
                      </CardDescription>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(session.status)}`}>
                      {session.status}
                    </span>
                  </div>
                </CardHeader>
                
                <CardContent>
                  {session.description && (
                    <p className="text-muted-foreground mb-4">{session.description}</p>
                  )}
                  
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground mb-4">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      {session.meeting_type.replace('_', ' ')}
                    </div>
                    {session.scheduled_at && (
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(session.scheduled_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {session.status === 'pending' && isUserHelper(session) && (
                    <div className="flex space-x-2">
                      <Button 
                        size="sm" 
                        onClick={() => handleSessionAction(session.id, 'accept')}
                      >
                        Accept Request
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleSessionAction(session.id, 'decline')}
                      >
                        Decline
                      </Button>
                    </div>
                  )}

                  {session.status === 'accepted' && (
                    <Button size="sm" variant="outline" onClick={() => handleOpenChat(session)}>
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Open Chat
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;