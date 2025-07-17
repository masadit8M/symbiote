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
    const { sessionId, reason } = await req.json();
    
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Get authenticated user
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    
    if (!user) {
      throw new Error("User not authenticated");
    }

    // Get session and payment details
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
      throw new Error("Unauthorized to refund this session");
    }

    // Find the payment transaction
    const { data: transaction, error: transactionError } = await supabaseClient
      .from('payment_transactions')
      .select('*')
      .eq('session_id', sessionId)
      .eq('payment_status', 'paid')
      .single();

    if (transactionError || !transaction) {
      throw new Error("No paid transaction found for this session");
    }

    // Process refund through Midtrans
    const refundData = {
      refund_key: `refund-${transaction.id}-${Date.now()}`,
      amount: transaction.total_amount,
      reason: reason || 'Session cancelled',
    };

    const midtransResponse = await fetch(`https://api.midtrans.com/v2/${transaction.midtrans_order_id}/refund`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(Deno.env.get('MIDTRANS_SERVER_KEY') + ':')}`,
      },
      body: JSON.stringify(refundData),
    });

    const midtransData = await midtransResponse.json();
    
    if (!midtransResponse.ok) {
      console.error('Midtrans refund error:', midtransData);
      throw new Error(midtransData.error_messages?.join(', ') || 'Failed to process refund');
    }

    // Update payment transaction
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { error: updateError } = await supabaseService
      .from('payment_transactions')
      .update({
        payment_status: 'refunded',
        refunded_at: new Date().toISOString()
      })
      .eq('id', transaction.id);

    if (updateError) {
      console.error('Failed to update transaction:', updateError);
    }

    // Update escrow status
    const { error: escrowError } = await supabaseService
      .from('escrow_payments')
      .update({
        status: 'refunded',
        release_reason: reason || 'session_cancelled'
      })
      .eq('transaction_id', transaction.id);

    if (escrowError) {
      console.error('Failed to update escrow:', escrowError);
    }

    // Update session status to cancelled
    const { error: sessionUpdateError } = await supabaseService
      .from('study_sessions')
      .update({ status: 'cancelled' })
      .eq('id', sessionId);

    if (sessionUpdateError) {
      console.error('Failed to update session status:', sessionUpdateError);
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Refund processed successfully',
      refund_id: midtransData.refund_key
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error processing refund:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});