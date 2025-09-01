import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { SessionActions } from "@/components/SessionActions";
import { formatRupiah } from '@/lib/utils';

interface StudySession {
  id: string;
  subject: string;
  status: string;
  scheduled_at: string | null;
  helper_id: string;
  requester_id: string;
  price_type: string;
  price_amount: number | null;
  proposed_by: string | null;
  negotiation_log?: unknown;
  meeting_type: string;
  description: string | null;
  duration_minutes: number | null;
  location_address: string | null;
}

const StudySessions = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) fetchSessions();
    // eslint-disable-next-line
  }, [user]);

  const fetchSessions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('study_sessions')
      .select('id, subject, status, scheduled_at, helper_id, requester_id, created_at, price_type, price_amount, proposed_by, negotiation_log, meeting_type, description, duration_minutes, location_address')
      .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`)
      .order('created_at', { ascending: false });
    if (!error && data) setSessions(data);
    setLoading(false);
  };

  const handleApprove = async (sessionId: string) => {
    await supabase
      .from('study_sessions')
      .update({ status: 'accepted' })
      .eq('id', sessionId);
    fetchSessions();
  };

  const handleReject = async (sessionId: string) => {
    await supabase
      .from('study_sessions')
      .update({ status: 'cancelled' })
      .eq('id', sessionId);
    fetchSessions();
  };

  const handleCounterOffer = async (e: React.FormEvent, session: StudySession) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const price = parseInt((form.counter_price as HTMLInputElement).value);
    if (!price || price < 1000) return;
    
    // Parse existing negotiation log
    let existingLog = [];
    try {
      if (session.negotiation_log) {
        existingLog = typeof session.negotiation_log === 'string' 
          ? JSON.parse(session.negotiation_log) 
          : session.negotiation_log;
      }
    } catch (e) {
      existingLog = [];
    }
    
    const newLog = [
      ...existingLog,
      { by: user?.id, price_type: 'custom', price_amount: price, time: new Date().toISOString() }
    ];
    
    await supabase
      .from('study_sessions')
      .update({
        price_type: 'custom',
        price_amount: price,
        proposed_by: user?.id,
        negotiation_log: JSON.stringify(newLog),
        status: 'pending',
      })
      .eq('id', session.id);
    fetchSessions();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              ← Back to Dashboard
            </Button>
            <h1 className="text-2xl font-bold text-primary">Study Sessions</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Button className="mb-4" onClick={() => navigate('/browse-students')}>
          + Create New Session
        </Button>
        {loading ? (
          <div className="flex items-center justify-center min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">No sessions found.</p>
            <Button onClick={() => navigate('/browse-students')}>
              Browse Students to Start
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {sessions.map(session => (
              <Card key={session.id}>
              <CardHeader>
                <CardTitle>{session.subject}</CardTitle>
                <CardDescription>
                  Status: 
                  <span style={{
                    color: session.status === 'accepted' ? 'green' :
                           session.status === 'cancelled' ? 'red' :
                           session.status === 'pending' ? 'orange' : 'black',
                    fontWeight: 'bold',
                    marginLeft: 4
                  }}>
                    {session.status}
                  </span>
                  {session.status === 'accepted' && session.requester_id === user?.id && (
                    <span> - Your invitation was accepted!</span>
                  )}
                  {session.status === 'cancelled' && session.requester_id === user?.id && (
                    <span> - Your invitation was declined.</span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div><span className="font-medium">Subject:</span> {session.subject}</div>
                  <div><span className="font-medium">Date:</span> {session.scheduled_at ? new Date(session.scheduled_at).toLocaleString() : 'TBD'}</div>
                  <div><span className="font-medium">Price:</span> {session.price_type === 'free' ? 'Free' : `${formatRupiah(session.price_amount)}/hour`}</div>
                  <div><span className="font-medium">Meeting Type:</span> {session.meeting_type === 'in_person' ? 'In Person' : session.meeting_type === 'virtual' ? 'Virtual' : 'Both'}</div>
                  {session.description && (
                    <div><span className="font-medium">Description:</span> {session.description}</div>
                  )}
                  {session.duration_minutes && (
                    <div><span className="font-medium">Duration:</span> {session.duration_minutes} minutes</div>
                  )}
                  {session.location_address && (
                    <div><span className="font-medium">Location:</span> {session.location_address}</div>
                  )}
                </div>
                
                {(() => {
                  try {
                    const negotiationLog = typeof session.negotiation_log === 'string' 
                      ? JSON.parse(session.negotiation_log) 
                      : session.negotiation_log;
                    
                    return negotiationLog && Array.isArray(negotiationLog) && negotiationLog.length > 0 && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Negotiation History:
                        <ul>
                          {negotiationLog.map((log: { by: string; price_type: string; price_amount: number; time: string }, idx: number) => (
                            <li key={idx}>{log.by === user?.id ? 'You' : 'Partner'} proposed {log.price_type === 'free' ? 'Free' : `${formatRupiah(log.price_amount)}/hour`} ({new Date(log.time).toLocaleString()})</li>
                          ))}
                        </ul>
                      </div>
                    );
                  } catch (e) {
                    return null;
                  }
                })()}

                <div className="mt-4 border-t pt-4">
                  <SessionActions
                    session={session}
                    currentUserId={user?.id || ''}
                    onUpdate={fetchSessions}
                  />
                </div>

                {/* Legacy counter offer form for helpers */}
                {session.status === "pending" && session.helper_id === user?.id && (
                  <div className="mt-2 border-t pt-2">
                    <form onSubmit={e => handleCounterOffer(e, session)} className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={1000}
                        placeholder="Counter price"
                        name="counter_price"
                        style={{ width: 120 }}
                      />
                      <Button type="submit" size="sm" variant="secondary">Counter</Button>
                    </form>
                  </div>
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

export default StudySessions; 