// Edge Function: notify-user-approved
// Envia um email ao usuário informando que o admin aprovou seu acesso.
// Requer JWT (verify_jwt=true) — chamado do painel admin após aprovação.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { renderAccessApproved, sendEmail } from "../_shared/emailSender.ts";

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
    const email = (body?.email ?? "").toString().trim().toLowerCase();
    const name = body?.name ? String(body.name) : undefined;
    const roleLabel = body?.roleLabel ? String(body.roleLabel) : "Colaborador";

    if (!email) {
      return json(400, { success: false, error: "email obrigatório" });
    }

    // Autenticar caller: precisa ser admin (superadmin/admin_grupo)
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return json(401, { success: false, error: "Não autenticado" });
    }

    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: userRes, error: userErr } = await anonClient.auth.getUser();
    if (userErr || !userRes?.user) {
      return json(401, { success: false, error: "Sessão inválida" });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: callerProfile } = await supabase
      .from("vw_core_profiles")
      .select("role")
      .eq("user_id", userRes.user.id)
      .maybeSingle();

    if (!callerProfile || !["superadmin", "admin", "admin_grupo"].includes(callerProfile.role)) {
      return json(403, { success: false, error: "Sem permissão" });
    }

    const { subject, html } = renderAccessApproved({ name, roleLabel });
    const r = await sendEmail({
      to: email,
      subject,
      html,
      templateName: "access-approved",
      metadata: { approvedBy: userRes.user.id },
    });

    if (!r.success) {
      return json(500, { success: false, error: r.error ?? "Falha ao enviar" });
    }

    return json(200, { success: true });
  } catch (err) {
    console.error("[notify-user-approved] exception:", err);
    return json(500, { success: false, error: "Erro interno" });
  }
});
