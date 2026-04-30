// Supabase Edge Function: xendit-webhook
// File: supabase/functions/xendit-webhook/index.ts
//
// Menerima notifikasi dari Xendit saat invoice dibayar.
// Env var wajib: XENDIT_CALLBACK_TOKEN

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-callback-token",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ── Verifikasi Xendit Callback Token ──────────────────────────────────────
    const callbackToken = req.headers.get("x-callback-token");
    const expectedToken = Deno.env.get("XENDIT_CALLBACK_TOKEN");

    if (!expectedToken || callbackToken !== expectedToken) {
      console.error("[xendit-webhook] Invalid callback token");
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = await req.json();
    console.log("[xendit-webhook] Payload received:", JSON.stringify(payload));

    // Xendit invoice webhook structure
    const { id: xenditInvoiceId, status, external_id, amount, paid_at } = payload;

    if (!xenditInvoiceId || status !== "PAID") {
      // Bukan event yang kita tangani (bisa EXPIRED, dll)
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Update DB via service role ────────────────────────────────────────────
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Cari session berdasarkan xendit_invoice_id
    const { data: session, error: fetchError } = await supabase
      .from("payment_sessions")
      .select("*")
      .eq("xendit_invoice_id", xenditInvoiceId)
      .single();

    if (fetchError || !session) {
      console.error("[xendit-webhook] Session not found for invoice:", xenditInvoiceId);
      return new Response(JSON.stringify({ error: "Session not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update status → 'funded'
    const { error: updateError } = await supabase
      .from("payment_sessions")
      .update({
        status: "funded",
        funded_at: paid_at ?? new Date().toISOString(),
      })
      .eq("id", session.id);

    if (updateError) {
      console.error("[xendit-webhook] Update error:", updateError);
      throw updateError;
    }

    console.log(`[xendit-webhook] Session ${session.id} marked as funded`);

    return new Response(JSON.stringify({ success: true, session_id: session.id }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[xendit-webhook] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", message: String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
