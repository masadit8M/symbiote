import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export function usePendingSessionRequests() {
  const { user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchPending = async () => {
      const { count } = await supabase
        .from('study_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('helper_id', user.id)
        .eq('status', 'pending');
      setPendingCount(count || 0);
    };
    fetchPending();
  }, [user]);

  return pendingCount;
} 