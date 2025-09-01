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
    const webhookData = await req.json();
    
    console.log('Received Midtrans webhook:', webhookData);

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const orderId = webhookData.order_id;
    const transactionStatus = webhookData.transaction_status;
    const fraudStatus = webhookData.fraud_status;
    const transactionId = webhookData.transaction_id;
    const paymentType = webhookData.payment_type;

    // Find the payment transaction
    const { data: transaction, error: findError } = await supabaseClient
      .from('payment_transactions')
      .select('*')
      .eq('midtrans_order_id', orderId)
      .single();

    if (findError || !transaction) {
      console.error('Transaction not found:', orderId);
      return new Response(JSON.stringify({ error: 'Transaction not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let paymentStatus = transaction.payment_status;
    const updateData: Record<string, unknown> = {
      midtrans_transaction_id: transactionId,
      payment_method: paymentType,
    };

    // Handle different transaction statuses
    if (transactionStatus === 'capture') {
      if (fraudStatus === 'accept') {
        paymentStatus = 'paid';
        updateData.paid_at = new Date().toISOString();
      }
    } else if (transactionStatus === 'settlement') {
      paymentStatus = 'paid';
      updateData.paid_at = new Date().toISOString();
    } else if (transactionStatus === 'pending') {
      paymentStatus = 'pending';
    } else if (transactionStatus === 'deny' || transactionStatus === 'cancel' || transactionStatus === 'expire') {
      paymentStatus = 'failed';
    } else if (transactionStatus === 'refund') {
      paymentStatus = 'refunded';
      updateData.refunded_at = new Date().toISOString();
    }

    // Update payment transaction
    updateData.payment_status = paymentStatus;
    
    const { error: updateError } = await supabaseClient
      .from('payment_transactions')
      .update(updateData)
      .eq('id', transaction.id);

    if (updateError) {
      console.error('Failed to update transaction:', updateError);
      throw new Error('Failed to update transaction');
    }

    // If payment is successful, create escrow entry
    if (paymentStatus === 'paid') {
      const { error: escrowError } = await supabaseClient
        .from('escrow_payments')
        .insert({
          transaction_id: transaction.id,
          amount_held: transaction.amount,
          status: 'holding',
        });

      if (escrowError) {
        console.error('Failed to create escrow entry:', escrowError);
      }

      // Update session status to confirmed (payment received)
      const { error: sessionUpdateError } = await supabaseClient
        .from('study_sessions')
        .update({ status: 'accepted' })
        .eq('id', transaction.session_id);

      if (sessionUpdateError) {
        console.error('Failed to update session status:', sessionUpdateError);
      }

      // Update payee (helper) profile revenue fields
      // Fetch current values
      const { data: payeeProfile, error: payeeProfileError } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('user_id', transaction.payee_id)
        .single();
      if (!payeeProfileError && payeeProfile) {
        const newTotalEarnings = (payeeProfile.total_earnings || 0) + transaction.amount;
        const newTotalPlatformFees = (payeeProfile.total_platform_fees || 0) + transaction.platform_fee;
        const newNetEarnings = newTotalEarnings - newTotalPlatformFees;
        const newTotalTransactions = (payeeProfile.total_transactions || 0) + 1;
        // For monthly_earnings, just increment for now (real impl: check month)
        const newMonthlyEarnings = (payeeProfile.monthly_earnings || 0) + transaction.amount;
        await supabaseClient
          .from('profiles')
          .update({
            total_earnings: newTotalEarnings,
            total_platform_fees: newTotalPlatformFees,
            net_earnings: newNetEarnings,
            total_transactions: newTotalTransactions,
            monthly_earnings: newMonthlyEarnings
          })
          .eq('user_id', transaction.payee_id);
      }
    }

    return new Response(JSON.stringify({ status: 'success' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error handling webhook:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});