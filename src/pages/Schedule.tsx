import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ArrowLeft, Clock, MapPin, Video, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface StudySession {
  id: string;
  subject: string;
  description: string | null;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled';
  scheduled_at: string | null;
  duration_minutes: number | null;
  meeting_type: 'in_person' | 'virtual' | 'both';
  location_address: string | null;
  virtual_meeting_url: string | null;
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

const Schedule = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchSessions();
    }
  }, [user]);

  const fetchSessions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('study_sessions')
        .select(`
          *,
          requester_profile:profiles!study_sessions_requester_id_fkey(full_name, university, major),
          helper_profile:profiles!study_sessions_helper_id_fkey(full_name, university, major)
        `)
        .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`)
        .not('scheduled_at', 'is', null)
        .order('scheduled_at', { ascending: true });

      if (error) throw error;
      setSessions((data || []) as unknown as StudySession[]);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast({
        title: "Error",
        description: "Failed to load schedule",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSession = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('study_sessions')
        .update({ status: 'completed' })
        .eq('id', sessionId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Session marked as completed",
      });

      fetchSessions(); // Refresh the list
    } catch (error) {
      console.error('Error completing session:', error);
      toast({
        title: "Error",
        description: "Failed to complete session",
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
  const isPastSession = (scheduledAt: string) => new Date(scheduledAt) < new Date();

  const upcomingSessions = sessions.filter(s => !isPastSession(s.scheduled_at!));
  const pastSessions = sessions.filter(s => isPastSession(s.scheduled_at!));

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
            <h1 className="text-2xl font-bold text-primary">My Schedule</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Upcoming Sessions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Upcoming Sessions</h2>
          
          {upcomingSessions.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">No upcoming sessions</h3>
                <p className="text-muted-foreground mb-4">
                  Schedule new study sessions to see them here
                </p>
                <Button onClick={() => navigate("/browse-students")}>
                  Find Study Partners
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {upcomingSessions.map((session) => (
                <Card key={session.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{session.subject}</CardTitle>
                        <CardDescription>
                          {isUserHelper(session) ? (
                            <>Helping <strong>{session.requester_profile?.full_name}</strong></>
                          ) : (
                            <>Session with <strong>{session.helper_profile?.full_name}</strong></>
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
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                        {new Date(session.scheduled_at!).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </div>
                      
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                        {new Date(session.scheduled_at!).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                        {session.duration_minutes && ` (${session.duration_minutes} minutes)`}
                      </div>

                      {session.meeting_type === 'virtual' && session.virtual_meeting_url && (
                        <div className="flex items-center">
                          <Video className="h-4 w-4 mr-2 text-muted-foreground" />
                          <a 
                            href={session.virtual_meeting_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            Join Virtual Meeting
                          </a>
                        </div>
                      )}

                      {session.meeting_type === 'in_person' && session.location_address && (
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                          {session.location_address}
                        </div>
                      )}

                      {session.meeting_type === 'both' && (
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                          Flexible (In-person or Virtual)
                        </div>
                      )}
                    </div>

                    {session.status === 'accepted' && (
                      <div className="mt-4 pt-4 border-t">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleCompleteSession(session.id)}
                        >
                          Mark as Completed
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Past Sessions */}
        {pastSessions.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Past Sessions</h2>
            <div className="grid gap-4">
              {pastSessions.map((session) => (
                <Card key={session.id} className="opacity-75">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{session.subject}</CardTitle>
                        <CardDescription>
                          {isUserHelper(session) ? (
                            <>Helped <strong>{session.requester_profile?.full_name}</strong></>
                          ) : (
                            <>Session with <strong>{session.helper_profile?.full_name}</strong></>
                          )}
                        </CardDescription>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(session.status)}`}>
                        {session.status}
                      </span>
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4 mr-2" />
                      {new Date(session.scheduled_at!).toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Schedule;