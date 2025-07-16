import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";

interface StudySession {
  id: string;
  subject: string;
  status: string;
  scheduled_at: string | null;
  helper_id: string;
  requester_id: string;
  price_type?: 'free' | 'fixed' | 'custom';
  price_amount?: number;
  proposed_by?: string;
  negotiation_log?: any[];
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
      .select('id, subject, status, scheduled_at, helper_id, requester_id, created_at, price_type, price_amount, proposed_by, negotiation_log')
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
    const price = parseInt((form.counter_price as any).value);
    if (!price || price < 1000) return;
    const newLog = [
      ...(session.negotiation_log || []),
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
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Study Sessions</h1>
      <Button className="mb-4" onClick={() => navigate('/browse-students')}>
        + Create New Session
      </Button>
      {loading ? (
        <div>Loading...</div>
      ) : sessions.length === 0 ? (
        <div>No sessions found.</div>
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
                <div>Date: {session.scheduled_at ? new Date(session.scheduled_at).toLocaleString() : 'TBD'}</div>
                <div>Price: {session.price_type === 'free' ? 'Free' : `${session.price_amount?.toLocaleString()} Rupiah/hour`}</div>
                {session.negotiation_log && session.negotiation_log.length > 0 && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    Negotiation History:
                    <ul>
                      {session.negotiation_log.map((log, idx) => (
                        <li key={idx}>{log.by === user?.id ? 'You' : 'Partner'} proposed {log.price_type === 'free' ? 'Free' : `${log.price_amount?.toLocaleString()} Rupiah/hour`} ({new Date(log.time).toLocaleString()})</li>
                      ))}
                    </ul>
                  </div>
                )}
                {session.status === "pending" && session.helper_id === user?.id && (
                  <div className="mt-2 flex gap-2 items-center">
                    <Button onClick={() => handleApprove(session.id)}>Accept</Button>
                    <Button variant="outline" onClick={() => handleReject(session.id)}>Decline</Button>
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
  );
};

export default StudySessions; 