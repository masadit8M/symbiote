import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

interface ProfileData {
  full_name: string | null;
  age: number | null;
  gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null;
  location_address: string | null;
  bio: string | null;
  avatar_url: string | null;
  university: string | null;
  major: string | null;
  year_of_study: number | null;
  expertise_areas: string[];
  preferred_meeting_type: 'in_person' | 'virtual' | 'both' | null;
  payment_account_type: string | null;
  payment_account_number: string | null;
  payment_account_name: string | null;
  pricing_type: string | null;
  pricing_amount: number | null;
  // Revenue and platform fee fields
  platform_fee_percentage?: number | null;
  enable_dynamic_pricing?: boolean | null;
  premium_features?: boolean | null;
  total_earnings?: number | null;
  total_platform_fees?: number | null;
  net_earnings?: number | null;
  total_transactions?: number | null;
  monthly_earnings?: number | null;
  auto_withdraw?: boolean | null;
  withdraw_threshold?: number | null;
  tax_deduction?: boolean | null;
  invoice_generation?: boolean | null;
}

// Global state to share profile data across components
let globalProfile: ProfileData | null = null;
let globalProfileListeners: Array<(profile: ProfileData | null) => void> = [];

const notifyProfileListeners = (profile: ProfileData | null) => {
  globalProfileListeners.forEach(listener => listener(profile));
};

export const useProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(globalProfile);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      globalProfile = null;
      notifyProfileListeners(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching profile for user:', user.id);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error);
        setProfile(null);
        globalProfile = null;
        notifyProfileListeners(null);
      } else {
        console.log('Profile data fetched from database:', data);
        console.log('Profile full_name:', data?.full_name);
        setProfile(data);
        globalProfile = data;
        notifyProfileListeners(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
      globalProfile = null;
      notifyProfileListeners(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const refreshProfile = useCallback(() => {
    console.log('Refreshing profile...');
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    // Add listener to global profile updates
    const listener = (newProfile: ProfileData | null) => {
      setProfile(newProfile);
    };
    
    globalProfileListeners.push(listener);
    
    // Initial fetch if we don't have global data
    if (!globalProfile && user) {
      fetchProfile();
    } else if (globalProfile) {
      setProfile(globalProfile);
      setLoading(false);
    }

    return () => {
      globalProfileListeners = globalProfileListeners.filter(l => l !== listener);
    };
  }, [user, fetchProfile]);

  return {
    profile,
    loading,
    refreshProfile,
  };
}; 