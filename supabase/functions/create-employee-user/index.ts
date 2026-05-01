// Edge Function: create-employee-user
// Cria (ou vincula) usuário de autenticação para um funcionário cadastrado no RH.
// Chamada por src/modules/gestao/rh/.../EmployeeForm.tsx
//
// Body: { email, name, companyId, role }
// Response: { success: true, user_id } | { success: false, error }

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

// Mapeia roles legados para os 10 core roles oficiais do sistema.
function mapToCoreRole(role: string | undefined | null): string {
  const r = (role ?? "").toLowerCase().trim();
  if (!r) return "user";
  if (["superadmin", "super_admin", "owner"].includes(r)) return "superadmin";
  if (["admin", "administrator", "administrador"].includes(r)) return "admin";
  if (
    [
      "manager",
      "gestor",
      "gerente",
      "supervisor",
      "coordenador",
      "lider",
      "líder",
    ].includes(r)
  )
    return "manager";
  // tudo o mais (colaborador, funcionario, vendedor, atendente, etc.) cai em "user"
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
        msg.includes("email_exists") ||
        (createErr as { status?: number }).status === 422;

      if (!exists) {
        console.error("❌ auth.admin.createUser:", createErr);
        return json(400, {
          success: false,
          error: createErr.message,
        });
      }

      // Email já existe — buscar perfil para reaproveitar
      console.log("⚠️ Email já existe em auth, buscando perfil:", email);

      // Tenta core_profiles primeiro, depois profiles legado
      let existing: {
        user_id: string;
        company_id?: string | null;
        hub_company_id?: string | null;
      } | null = null;

      const tryTables = ["core_profiles", "profiles"];
      for (const tbl of tryTables) {
        const { data } = await supabase
          .from(tbl)
          .select("user_id, company_id, hub_company_id")
          .eq("email", email)
          .maybeSingle();
        if (data?.user_id) {
          existing = data as typeof existing;
          break;
        }
      }

      if (!existing) {
        return json(409, {
          success: false,
          error:
            "E-mail já registrado em auth, mas sem perfil. Contate o suporte.",
        });
      }

      const existingCompany =
        existing.hub_company_id ?? existing.company_id ?? null;

      if (existingCompany && existingCompany !== companyId) {
        return json(409, {
          success: false,
          error:
            "Este e-mail já pertence a outra empresa. Use outro e-mail ou cadastre o funcionário sem e-mail.",
        });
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

    // 2) Atualizar/garantir perfil com company_id, role e status approved
    //    Tenta nas tabelas de perfil disponíveis (core_profiles e profiles legado)
    const profilePayload: Record<string, unknown> = {
      name,
      email,
      company_id: companyId,
      hub_company_id: companyId,
      role: coreRole,
      status: "approved",
    };

    for (const tbl of ["core_profiles", "profiles"]) {
      const { error: updErr } = await supabase
        .from(tbl)
        .update(profilePayload)
        .eq("user_id", userId);
      if (updErr) {
        console.warn(`⚠️ update ${tbl} falhou (pode não existir):`, updErr.message);
      }
    }

    // 3) Sincronizar role na tabela user_roles (RLS unificada)
    const { error: roleErr } = await supabase
      .from("user_roles")
      .upsert(
        { user_id: userId, role: coreRole },
        { onConflict: "user_id,role" },
      );
    if (roleErr) {
      console.warn("⚠️ upsert user_roles falhou:", roleErr.message);
    }

    return json(200, { success: true, user_id: userId });
  } catch (err) {
    console.error("❌ create-employee-user exception:", err);
    const message = err instanceof Error ? err.message : "Erro inesperado";
    return json(500, { success: false, error: message });
  }
});
