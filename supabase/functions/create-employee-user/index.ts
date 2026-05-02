// Edge Function: create-employee-user
// Cria (ou vincula) usuário de autenticação para um funcionário cadastrado no RH.
// Chamada por src/modules/gestao/rh/.../EmployeeForm.tsx
//
// Body: { email, name, companyId, role }
// Response: { success: true, user_id } | { success: false, error }
//
// Schema real (multi-tenant Madeiras + Móveis):
//   - core.profiles            (user_id, email, name, hub_company_id, role::core_user_role, status, is_active)
//   - core.core_user_companies (user_id, company_id, is_default) — vínculo multi-empresa p/ RLS
//   - core.user_roles_legacy   (user_id, role::user_role) — best-effort para políticas legadas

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
      "supervisor",
      "coordenador",
      "lider",
      "líder",
    ].includes(r)
  )
    return "manager";
  return "user";
}

// Mapeia o coreRole de volta para o enum legado public.user_role usado em
// core.user_roles_legacy (best-effort, apenas para políticas antigas).
function mapToLegacyRole(coreRole: string): string {
  switch (coreRole) {
    case "superadmin":
      return "superadmin";
    case "admin":
      return "admin_grupo";
    case "manager":
      return "gerente_geral";
    default:
      return "colaborador";
  }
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
  const legacyRole = mapToLegacyRole(coreRole);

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
  // Cliente direcionado ao schema core (tabelas reais de profile/role).
  const core = supabase.schema("core");

  try {
    // 1) Tentar criar usuário em auth.users
    const tempPassword = `Temp${crypto.randomUUID().slice(0, 12)}!`;
    let userId: string | null = null;

    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { name },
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
          "❌ auth.admin.createUser:",
          JSON.stringify(createErr, Object.getOwnPropertyNames(createErr)),
        );
        return json(400, { success: false, error: createErr.message });
      }

      // Email já existe — buscar perfil em core.profiles
      console.log("⚠️ Email já existe em auth, buscando perfil:", email);

      const { data: existing, error: findErr } = await core
        .from("profiles")
        .select("user_id, hub_company_id")
        .eq("email", email)
        .maybeSingle();

      if (findErr) {
        console.error(
          "❌ buscar core.profiles:",
          JSON.stringify(findErr, Object.getOwnPropertyNames(findErr)),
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

      const existingCompany = existing.hub_company_id ?? null;
      if (existingCompany && existingCompany !== companyId) {
        // Permite vincular o mesmo usuário a outra empresa via core_user_companies,
        // mas não troca a empresa "casa" (hub_company_id) sem decisão explícita.
        console.log(
          "ℹ️ Usuário pertence à empresa",
          existingCompany,
          "→ adicionando vínculo extra em",
          companyId,
        );
      }

      userId = existing.user_id;
    } else {
      userId = created?.user?.id ?? null;
    }

    if (!userId) {
      return json(500, {
        success: false,
        error: "Falha ao obter ID do usuário",
      });
    }

    // 2) Atualizar/garantir perfil em core.profiles
    //    (NÃO existe coluna company_id aqui — apenas hub_company_id)
    const { error: profErr } = await core
      .from("profiles")
      .update({
        name,
        email,
        hub_company_id: companyId,
        role: coreRole,
        status: "approved",
        is_active: true,
      })
      .eq("user_id", userId);

    if (profErr) {
      console.error(
        "❌ update core.profiles:",
        JSON.stringify(profErr, Object.getOwnPropertyNames(profErr)),
      );
      // Não fatal se a linha ainda não existe (trigger handle_new_user pode estar atrasado);
      // continuamos para garantir o vínculo de empresa.
    }

    // 3) Vincular usuário à empresa em core.core_user_companies (multi-tenant)
    const { error: linkErr } = await core
      .from("core_user_companies")
      .upsert(
        { user_id: userId, company_id: companyId, is_default: true },
        { onConflict: "user_id,company_id" },
      );

    if (linkErr) {
      console.error(
        "❌ upsert core.core_user_companies:",
        JSON.stringify(linkErr, Object.getOwnPropertyNames(linkErr)),
      );
      return json(500, {
        success: false,
        error: `Falha ao vincular empresa: ${linkErr.message}`,
      });
    }

    // 4) Sincronizar role legado em core.user_roles_legacy (best-effort)
    const { error: legacyErr } = await core
      .from("user_roles_legacy")
      .upsert(
        { user_id: userId, role: legacyRole },
        { onConflict: "user_id,role" },
      );
    if (legacyErr) {
      console.warn(
        "⚠️ upsert core.user_roles_legacy (best-effort):",
        legacyErr.message,
      );
    }

    return json(200, { success: true, user_id: userId });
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
