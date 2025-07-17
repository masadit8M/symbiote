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
    const { sessionId, amount } = await req.json();
    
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

    // Get session details
    const { data: session, error: sessionError } = await supabaseClient
      .from('study_sessions')
      .select('*, requester:profiles!requester_id(*), helper:profiles!helper_id(*)')
      .eq('id', sessionId)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found");
    }

    // Calculate platform fee (5%)
    const platformFee = Math.floor(amount * 0.05);
    const totalAmount = amount + platformFee;

    // Create unique order ID
    const orderId = `session-${sessionId}-${Date.now()}`;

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
          name: "Platform Fee (5%)",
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
        'Authorization': `Basic ${btoa(Deno.env.get('MIDTRANS_SERVER_KEY') + ':')}`,
      },
      body: JSON.stringify(transactionData),
    });

    const midtransData = await midtransResponse.json();
    
    if (!midtransResponse.ok) {
      console.error('Midtrans error:', midtransData);
      throw new Error(midtransData.error_messages?.join(', ') || 'Failed to create payment');
    }

    // Create payment transaction record
    const { error: transactionError } = await supabaseClient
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
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});