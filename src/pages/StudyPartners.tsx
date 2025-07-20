import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

interface PartnerProfile {
  user_id: string;
  full_name: string;
}

const StudyPartners = () => {
  const { user } = useAuth();
  const [partners, setPartners] = useState<PartnerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) fetchPartners();
    // eslint-disable-next-line
  }, [user]);

  const fetchPartners = async () => {
    setLoading(true);
    // Get accepted sessions
    const { data: sessions } = await supabase
      .from('study_sessions')
      .select('requester_id, helper_id, status')
      .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`)
      .eq('status', 'accepted');
    if (!sessions) { setLoading(false); return; }
    // Get unique partner IDs (exclude self)
    const partnerIds = Array.from(new Set(sessions.map((s: { requester_id: string; helper_id: string }) => s.requester_id === user.id ? s.helper_id : s.requester_id)))
      .filter((id) => id !== user.id);
    if (partnerIds.length === 0) { setPartners([]); setLoading(false); return; }
    // Fetch partner profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name')
      .in('user_id', partnerIds);
    setPartners(profiles || []);
    setLoading(false);
  };

  const handleMessage = (userId: string) => {
    navigate(`/messages?partner=${userId}`);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Study Partners</h1>
      {loading ? (
        <div>Loading...</div>
      ) : partners.length === 0 ? (
        <div>No study partners found.</div>
      ) : (
        <Card className="p-4">
          <ul>
            {partners.map(partner => (
              <li key={partner.user_id} className="mb-2">
                <button
                  className="text-primary underline hover:text-primary/80"
                  onClick={() => handleMessage(partner.user_id)}
                >
                  {partner.full_name}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

export default StudyPartners; 