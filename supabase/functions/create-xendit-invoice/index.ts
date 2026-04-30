// Supabase Edge Function: create-xendit-invoice
// File: supabase/functions/create-xendit-invoice/index.ts
//
// Dipanggil dari client untuk membuat invoice Xendit.
// Env var wajib: XENDIT_SECRET_KEY

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InvoiceRequest {
  session_id: string;     // UUID dari payment_sessions
  unique_code: string;
  amount: number;
  payer_name: string;
  payer_email: string;
  description: string;
  success_redirect_url?: string;
  failure_redirect_url?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ── Auth check ──────────────────────────────────────────────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verifikasi JWT via Supabase
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Parse request body ───────────────────────────────────────────────────
    const body: InvoiceRequest = await req.json();
    const {
      session_id,
      unique_code,
      amount,
      payer_name,
      payer_email,
      description,
      success_redirect_url = `${Deno.env.get("APP_URL") ?? "http://localhost:8080"}/#payments-pending`,
      failure_redirect_url = `${Deno.env.get("APP_URL") ?? "http://localhost:8080"}/#payments-pending`,
    } = body;

    if (!session_id || !amount || !payer_email) {
      return new Response(
        JSON.stringify({ error: "session_id, amount, dan payer_email wajib diisi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Xendit Invoice API ────────────────────────────────────────────────────
    const xenditKey = Deno.env.get("XENDIT_SECRET_KEY");
    if (!xenditKey) {
      throw new Error("XENDIT_SECRET_KEY belum di-set di environment");
    }

    const externalId = `sym_${session_id}_${Date.now()}`;

    const xenditPayload = {
      external_id: externalId,
      amount,
      payer_email,
      description: description || `Pembayaran Symbiote - ${unique_code}`,
      customer: {
        given_names: payer_name,
        email: payer_email,
      },
      currency: "IDR",
      success_redirect_url,
      failure_redirect_url,
      // Webhook akan dipanggil oleh Xendit saat pembayaran selesai
      // Set via Xendit dashboard → Webhook → Invoice
    };

    const xenditResponse = await fetch("https://api.xendit.co/v2/invoices", {
      method: "POST",
      headers: {
        "Authorization": `Basic ${btoa(xenditKey + ":")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(xenditPayload),
    });

    if (!xenditResponse.ok) {
      const xenditError = await xenditResponse.json();
      console.error("[create-xendit-invoice] Xendit error:", xenditError);
      return new Response(
        JSON.stringify({ error: "Gagal membuat invoice Xendit", details: xenditError }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const invoice = await xenditResponse.json();

    // ── Update payment_sessions di DB ────────────────────────────────────────
    // Gunakan service role key untuk bypass RLS (update from server)
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { error: updateError } = await supabaseAdmin
      .from("payment_sessions")
      .update({
        xendit_invoice_id: invoice.id,
        xendit_invoice_url: invoice.invoice_url,
        status: "awaiting_payment",
      })
      .eq("id", session_id);

    if (updateError) {
      console.error("[create-xendit-invoice] DB update error:", updateError);
      // Masih return success ke client — invoice sudah dibuat, hanya update DB gagal
    }

    // ── Return hasil ke client ────────────────────────────────────────────────
    return new Response(
      JSON.stringify({
        invoice_id: invoice.id,
        invoice_url: invoice.invoice_url,
        external_id: externalId,
        amount: invoice.amount,
        status: invoice.status,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[create-xendit-invoice] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", message: String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
