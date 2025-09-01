import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { sessionId, amount } = await req.json();
    
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    // Two clients: one for auth (anon), one for DB (service role)
    const supabaseAuth = createClient(SUPABASE_URL, ANON_KEY);
    const supabaseService = createClient(SUPABASE_URL, SERVICE_KEY);

    // Get authenticated user
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseAuth.auth.getUser(token);
    const user = data.user;
    
    if (!user) {
      throw new Error("User not authenticated");
    }

    // Get session details
    const { data: session, error: sessionError } = await supabaseService
      .from('study_sessions')
      .select('*, requester:profiles!requester_id(*), helper:profiles!helper_id(*)')
      .eq('id', sessionId)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found");
    }

    // Fetch payee (helper) profile to determine platform fee tier
    const { data: helperProfile, error: helperProfileError } = await supabaseService
      .from('profiles')
      .select('*')
      .eq('user_id', session.helper_id)
      .single();

    if (helperProfileError || !helperProfile) {
      throw new Error("Helper profile not found");
    }

    // Determine platform fee percentage
    let platformFeePercent = 5;
    if (helperProfile.premium_features) {
      platformFeePercent = 3;
    } else if (helperProfile.total_transactions && helperProfile.total_transactions >= 50) {
      platformFeePercent = 2;
    } else if (helperProfile.platform_fee_percentage) {
      platformFeePercent = helperProfile.platform_fee_percentage;
    }

    // Calculate platform fee
    const platformFee = Math.floor(amount * (platformFeePercent / 100));
    const totalAmount = amount + platformFee;

    // Create unique order ID
    const orderId = `session-${sessionId}-${Date.now()}`;

    // Validate Midtrans server key
    const midtransServerKey = Deno.env.get('MIDTRANS_SERVER_KEY');
    if (!midtransServerKey) {
      return new Response(JSON.stringify({ error: 'Missing MIDTRANS_SERVER_KEY in function environment' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Prepare Midtrans transaction data
    const transactionData = {
      transaction_details: {
        order_id: orderId,
        gross_amount: totalAmount,
      },
      credit_card: {
        secure: true,
      },
      customer_details: {
        first_name: user.user_metadata?.full_name || user.email,
        email: user.email,
      },
      item_details: [
        {
          id: "study_session",
          price: amount,
          quantity: 1,
          name: `Study Session: ${session.subject}`,
        },
        {
          id: "platform_fee",
          price: platformFee,
          quantity: 1,
          name: `Platform Fee (${platformFeePercent}%)`,
        },
      ],
    };

    console.log('Creating Midtrans transaction:', transactionData);

    // Create Midtrans transaction
    const midtransResponse = await fetch('https://app.midtrans.com/snap/v1/transactions', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(midtransServerKey + ':')}`,
      },
      body: JSON.stringify(transactionData),
    });

    const midtransData = await midtransResponse.json();
    
    if (!midtransResponse.ok) {
      console.error('Midtrans error:', midtransData);
      return new Response(JSON.stringify({ error: 'Midtrans error', details: midtransData }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create payment transaction record
    const { error: transactionError } = await supabaseService
      .from('payment_transactions')
      .insert({
        session_id: sessionId,
        payer_id: user.id,
        payee_id: session.helper_id,
        amount: amount,
        platform_fee: platformFee,
        total_amount: totalAmount,
        midtrans_order_id: orderId,
        payment_status: 'pending',
        // Optionally store platformFeePercent for analytics
        platform_fee_percent: platformFeePercent,
      });

    if (transactionError) {
      console.error('Failed to create transaction record:', transactionError);
      throw new Error('Failed to create payment record');
    }

    return new Response(JSON.stringify({
      token: midtransData.token,
      redirect_url: midtransData.redirect_url,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error creating payment:', error);
    return new Response(JSON.stringify({ error: (error as Error).message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});