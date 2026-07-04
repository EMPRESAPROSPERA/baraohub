// Edge Function: notify-admin-new-signup
// Notifica todos os admins (superadmin, admin_grupo) por email quando um novo
// usuário se auto-cadastra e fica pendente de aprovação.
// Público (verify_jwt=false) — invocado após signup no /auth.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { renderSignupRequestAdmin, sendEmail } from "../_shared/emailSender.ts";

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
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const requesterEmail = (body?.requesterEmail ?? "").toString().trim().toLowerCase();
    const requesterName = body?.requesterName ? String(body.requesterName) : undefined;
    const companyCode = body?.companyCode ? String(body.companyCode) : undefined;

    if (!requesterEmail) {
      return json(400, { success: false, error: "requesterEmail obrigatório" });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Buscar emails de admins/superadmins via vw_core_profiles
    const { data: admins, error: adminsErr } = await supabase
      .from("vw_core_profiles")
      .select("email, role, status")
      .in("role", ["superadmin", "admin", "admin_grupo"])
      .eq("status", "approved");

    if (adminsErr) {
      console.error("[notify-admin-new-signup] admins lookup failed:", adminsErr);
      return json(500, { success: false, error: "Falha ao localizar administradores" });
    }

    const recipients = Array.from(
      new Set(
        (admins ?? [])
          .map((a: any) => (a.email ?? "").toString().trim().toLowerCase())
          .filter((e: string) => !!e),
      ),
    );

    if (recipients.length === 0) {
      console.log("[notify-admin-new-signup] no admin recipients");
      return json(200, { success: true, delivered: 0 });
    }

    const { subject, html } = renderSignupRequestAdmin({
      requesterName,
      requesterEmail,
      companyCode,
    });

    let delivered = 0;
    for (const to of recipients) {
      const r = await sendEmail({
        to,
        subject,
        html,
        templateName: "signup-request-admin",
        metadata: { requesterEmail, companyCode },
      });
      if (r.success) delivered++;
    }

    return json(200, { success: true, delivered });
  } catch (err) {
    console.error("[notify-admin-new-signup] exception:", err);
    return json(500, { success: false, error: "Erro interno" });
  }
});
