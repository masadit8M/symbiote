import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook untuk cek apakah user yang sedang login adalah admin.
 * Baca dari profiles.role di DB — tidak pernah dari localStorage.
 */
export function useIsAdmin() {
    const { user, loading: authLoading } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);
    const [isModerator, setIsModerator] = useState(false);
    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
        if (authLoading) return;

        if (!user) {
            setIsAdmin(false);
            setIsModerator(false);
            setIsChecking(false);
            return;
        }

        const checkRole = async () => {
            try {
                setIsChecking(true);
                const { data, error } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('user_id', user.id)
                    .maybeSingle();

                if (error) throw error;

                const role = data?.role ?? 'user';
                setIsAdmin(role === 'admin');
                setIsModerator(role === 'admin' || role === 'moderator');
            } catch (err) {
                console.error('[useIsAdmin] error:', err);
                setIsAdmin(false);
                setIsModerator(false);
            } finally {
                setIsChecking(false);
            }
        };

        checkRole();
    }, [authLoading, user]);

    return { isAdmin, isModerator, isChecking };
}
