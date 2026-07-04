// Edge Function: create-employee-user
// Cria (ou vincula) usuário de autenticação para um funcionário cadastrado no RH.
//
// Body: { email, name, companyId, role }
// Response: { success: true, user_id } | { success: false, error }
//
// IMPORTANTE: o schema `core` NÃO está exposto no PostgREST remoto.
// Toda interação com profiles/vínculos passa pelas views públicas
// `vw_core_profiles` e `vw_core_user_companies` (auto-updatable, com RLS).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Mapeia roles legados para os 4 core roles oficiais (enum core_user_role).
function mapToCoreRole(role: string | undefined | null): string {
  const r = (role ?? "").toLowerCase().trim();
  if (!r) return "user";
  if (["superadmin", "super_admin", "owner"].includes(r)) return "superadmin";
  if (
    [
      "admin",
      "administrator",
      "administrador",
      "admin_grupo",
      "diretoria_loja",
      "diretoria_madereira",
    ].includes(r)
  )
    return "admin";
  if (
    [
      "manager",
      "gestor",
      "gerente",
      "gerente_geral",
      "gerente_comercial",
      "gerente_financeiro",
      "gerente_rh",
      "gerente_operacoes",
      "gerente_logistica",
      "gerente_producao",
      "gerente_marketing",
      "supervisor",
      "coordenador",
      "lider",
      "líder",
    ].includes(r)
  )
    return "manager";
  return "user";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { success: false, error: "Method not allowed" });
  }

  let body: { email?: string; name?: string; companyId?: string; role?: string };
  try {
    body = await req.json();
  } catch {
    return json(400, { success: false, error: "Body JSON inválido" });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const name = (body.name ?? "").trim();
  const companyId = (body.companyId ?? "").trim();
  const coreRole = mapToCoreRole(body.role);
  const [firstName, ...lastNameParts] = name.split(/\s+/).filter(Boolean);
  const lastName = lastNameParts.join(" ") || null;

  if (!email || !name || !companyId) {
    return json(400, {
      success: false,
      error: "Campos obrigatórios: email, name, companyId",
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  try {
    // 1) Convidar usuário por e-mail (cria em auth.users E dispara template "Invite user")
    const redirectTo = `${Deno.env.get("SITE_URL") ?? "https://app.grupoobarao.com.br"}/reset-password`;
    let userId: string | null = null;
    let action: "invited" | "recovered" = "invited";
    const startedAt = Date.now();

    const { data: created, error: createErr } =
      await supabase.auth.admin.inviteUserByEmail(email, {
        data: { name },
        redirectTo,
      });

    if (createErr) {
      const msg = createErr.message ?? "";
      const exists =
        msg.includes("already been registered") ||
        msg.includes("already registered") ||
        msg.toLowerCase().includes("email_exists") ||
        msg.toLowerCase().includes("user already") ||
        (createErr as { status?: number }).status === 422;

      if (!exists) {
        console.error(
          JSON.stringify({
            evt: "invite_failed",
            email,
            companyId,
            err: createErr.message,
          }),
        );
        return json(400, { success: false, error: createErr.message });
      }

      // Email já existe — buscar perfil em vw_core_profiles
      console.log(
        JSON.stringify({ evt: "email_exists_lookup", email, companyId }),
      );

      const { data: existing, error: findErr } = await supabase
        .from("vw_core_profiles")
        .select("user_id, hub_company_id")
        .eq("email", email)
        .maybeSingle();

      if (findErr) {
        console.error(
          JSON.stringify({
            evt: "profile_lookup_failed",
            email,
            err: findErr.message,
          }),
        );
        return json(500, { success: false, error: findErr.message });
      }

      if (!existing?.user_id) {
        return json(409, {
          success: false,
          error:
            "E-mail já registrado em auth, mas sem perfil em core.profiles. Contate o suporte.",
        });
      }

      userId = existing.user_id;
      action = "recovered";

      // Como o usuário já existia, dispara link de recovery para ele poder (re)definir senha
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email,
        { redirectTo },
      );
      if (resetErr) {
        console.warn(
          JSON.stringify({
            evt: "recover_failed",
            email,
            err: resetErr.message,
          }),
        );
      } else {
        console.log(JSON.stringify({ evt: "recover_sent", email, userId }));
      }
    } else {
      userId = created?.user?.id ?? null;
      console.log(
        JSON.stringify({ evt: "invite_sent", email, userId, companyId }),
      );
    }

    if (!userId) {
      return json(500, {
        success: false,
        error: "Falha ao obter ID do usuário",
      });
    }

    // 2) Atualizar/garantir perfil em vw_core_profiles.
    // A view não possui coluna `name`; gravar first_name/last_name evita deixar
    // o perfil como pending após o trigger inicial de auth.users.
    const { error: profErr } = await supabase
      .from("vw_core_profiles")
      .update({
        first_name: firstName || name,
        last_name: lastName,
        email,
        hub_company_id: companyId,
        role: coreRole,
        status: "approved",
        is_active: true,
      })
      .eq("user_id", userId);

    if (profErr) {
      console.error(
        "❌ update vw_core_profiles:",
        JSON.stringify(profErr, Object.getOwnPropertyNames(profErr)),
      );
      return json(500, {
        success: false,
        error: `Falha ao atualizar perfil do usuário: ${profErr.message}`,
      });
    }

    // 3) Vincular usuário à empresa em vw_core_user_companies (multi-tenant)
    const { error: linkErr } = await supabase
      .from("vw_core_user_companies")
      .upsert(
        { user_id: userId, company_id: companyId, is_default: true },
        { onConflict: "user_id,company_id" },
      );

    if (linkErr) {
      console.error(
        "❌ upsert vw_core_user_companies:",
        JSON.stringify(linkErr, Object.getOwnPropertyNames(linkErr)),
      );
      return json(500, {
        success: false,
        error: `Falha ao vincular empresa: ${linkErr.message}`,
      });
    }

    console.log(
      JSON.stringify({
        evt: "create_employee_done",
        email,
        userId,
        companyId,
        action,
        elapsedMs: Date.now() - startedAt,
      }),
    );

    return json(200, { success: true, user_id: userId, action });
  } catch (err) {
    const detail =
      err instanceof Error
        ? JSON.stringify(err, Object.getOwnPropertyNames(err))
        : String(err);
    console.error("❌ create-employee-user exception:", detail);
    const message = err instanceof Error ? err.message : "Erro inesperado";
    return json(500, { success: false, error: message });
  }
});
