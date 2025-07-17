import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { sessionId } = await req.json();
    console.log('Complete session called with sessionId:', sessionId);
    
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Get authenticated user
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    
    console.log('Authenticated user:', user?.id);
    
    if (!user) {
      console.log('No authenticated user found');
      throw new Error("User not authenticated");
    }

    // Get session details to verify user is part of the session
    const { data: session, error: sessionError } = await supabaseClient
      .from('study_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found");
    }

    // Check if user is part of the session
    if (session.requester_id !== user.id && session.helper_id !== user.id) {
      throw new Error("Unauthorized to complete this session");
    }

    // Update session status to completed
    const { error: updateError } = await supabaseClient
      .from('study_sessions')
      .update({ 
        status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (updateError) {
      throw new Error('Failed to update session status');
    }

    // Find the payment transaction for this session
    const { data: transaction, error: transactionError } = await supabaseClient
      .from('payment_transactions')
      .select('*')
      .eq('session_id', sessionId)
      .eq('payment_status', 'paid')
      .single();

    if (transaction) {
      // Release funds from escrow
      const supabaseService = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      const { error: escrowError } = await supabaseService
        .from('escrow_payments')
        .update({
          status: 'released',
          amount_released: transaction.amount,
          release_reason: 'session_completed',
        })
        .eq('transaction_id', transaction.id);

      if (escrowError) {
        console.error('Failed to release escrow funds:', escrowError);
      }

      // Update transaction status
      const { error: releaseError } = await supabaseService
        .from('payment_transactions')
        .update({
          released_at: new Date().toISOString()
        })
        .eq('id', transaction.id);

      if (releaseError) {
        console.error('Failed to update transaction release time:', releaseError);
      }
    }

    return new Response(JSON.stringify({ 
      success: true,
      message: 'Session completed and funds released'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error completing session:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});