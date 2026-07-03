// Edge Function: reset-password-temp
// Gera uma senha temporária aleatória para o usuário, marca must_change_password=true
// no core.profiles e envia por email via Resend.
// Público (verify_jwt=false). Responde sempre 200 sem confirmar existência do email
// para evitar user enumeration.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { renderPasswordTemp, sendEmail } from "../_shared/emailSender.ts";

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

function generateTempPassword(length = 14): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) out += chars[bytes[i] % chars.length];
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const email = (body?.email ?? "").toString().trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(400, { success: false, error: "Email inválido" });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Localizar usuário por email (paginado — admin.listUsers não filtra por email)
    let userId: string | null = null;
    let userName: string | null = null;
    let page = 1;
    const perPage = 200;
    // Limita a 10 páginas (2000 usuários) — suficiente para o projeto
    for (let i = 0; i < 10; i++) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
      if (error) break;
      const found = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
      if (found) {
        userId = found.id;
        userName = (found.user_metadata?.name as string | undefined) ??
                   (found.user_metadata?.full_name as string | undefined) ??
                   null;
        break;
      }
      if (data.users.length < perPage) break;
      page++;
    }

    if (!userId) {
      // Resposta genérica — não confirmar se existe
      console.log(JSON.stringify({ evt: "reset_temp_no_user", email }));
      return json(200, { success: true });
    }

    // Verificar status do profile: só permitir para usuários aprovados
    const { data: profile } = await supabase
      .from("vw_core_profiles")
      .select("status, first_name, last_name")
      .eq("user_id", userId)
      .maybeSingle();

    if (profile?.status && profile.status !== "approved") {
      console.log(JSON.stringify({ evt: "reset_temp_not_approved", email, status: profile.status }));
      return json(200, { success: true });
    }
    if (!userName && profile) {
      userName = [profile.first_name, profile.last_name].filter(Boolean).join(" ") || null;
    }

    // Gerar senha temporária e atualizar via admin
    const tempPassword = generateTempPassword(14);
    const { error: updErr } = await supabase.auth.admin.updateUserById(userId, {
      password: tempPassword,
    });
    if (updErr) {
      console.error("[reset-password-temp] updateUserById failed:", updErr);
      return json(500, { success: false, error: "Falha ao gerar senha temporária" });
    }

    // Marcar must_change_password=true no profile (schema core acessado via service role)
    const { error: flagErr } = await supabase
      .schema("core")
      .from("profiles")
      .update({ must_change_password: true })
      .eq("user_id", userId);
    if (flagErr) {
      console.error("[reset-password-temp] set must_change_password failed:", flagErr);
      // Não abortar — senha já foi trocada; log para diagnóstico
    }

    // Enviar email
    const { subject, html } = renderPasswordTemp({
      name: userName ?? undefined,
      tempPassword,
    });
    const sendResult = await sendEmail({
      to: email,
      subject,
      html,
      templateName: "password-temp",
      metadata: { user_id: userId },
    });

    if (!sendResult.success) {
      console.error("[reset-password-temp] sendEmail failed:", sendResult.error);
      return json(500, { success: false, error: "Falha ao enviar email" });
    }

    return json(200, { success: true });
  } catch (err) {
    console.error("[reset-password-temp] exception:", err);
    return json(500, { success: false, error: "Erro interno" });
  }
});
