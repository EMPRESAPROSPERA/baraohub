// Edge Function: resend-employee-credentials
// Reenvia credenciais (link de recuperação ou senha temporária) para um funcionário.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const body = await req.json().catch(() => ({}));
    const { userId, email } = body as { userId?: string; email?: string };

    let targetEmail = email ?? null;
    let targetUserId = userId ?? null;

    if (!targetEmail && targetUserId) {
      const { data: prof } = await supabase
        .from("vw_core_profiles")
        .select("email")
        .eq("user_id", targetUserId)
        .maybeSingle();
      targetEmail = prof?.email ?? null;
    }

    if (!targetEmail) {
      return json(400, {
        success: false,
        error: "Informe userId ou email do funcionário",
      });
    }

    // Gera link de reset de senha (Supabase enviará e-mail conforme template configurado)
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: targetEmail,
    });

    if (error) {
      console.error("[resend-employee-credentials] generateLink:", error);
      return json(500, { success: false, error: error.message });
    }

    return json(200, {
      success: true,
      email: targetEmail,
      action_link: data?.properties?.action_link ?? null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[resend-employee-credentials] exception:", err);
    return json(500, { success: false, error: message });
  }
});
