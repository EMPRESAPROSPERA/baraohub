// Edge Function: user-management
// Atualizada: usa views públicas (vw_core_*) e RPC public.delete_user_full
// para contornar o fato de que os schemas core/mod_rh não estão expostos no PostgREST remoto.
//
// Actions suportadas:
//   - approve_user / reject_user  → atualiza status em vw_core_profiles
//   - create / create_user        → cria usuário auth e atualiza perfil/vínculo
//   - set_temporary_password      → redefine acesso local sem depender de e-mail
//   - update_user_access           → atualiza função e empresas pelo servidor
//   - delete_user                 → chama RPC delete_user_full + auth.admin.deleteUser

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  MIN_PASSWORD_LENGTH,
  canAssignCoreRole,
  canManageTargetCoreRole,
  isSupportedOfficialProfileType,
  isValidTemporaryPassword,
} from "./policy.ts";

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

type CallerProfile = {
  user_id: string;
  role: string | null;
  status: string | null;
  hub_company_id: string | null;
};

type AuthorizedCaller = {
  userId: string;
  profile: CallerProfile;
  companyIds: Set<string>;
};

const ADMIN_ROLES = new Set(["superadmin", "admin", "admin_grupo"]);

const PROFILE_TYPES_BY_ROLE: Record<string, string> = {
  vendedor: "vendedor",
  colaborador: "colaborador",
  gerente_comercial: "gerente_comercial",
  gerente_financeiro: "gerente_financeiro",
  gerente_rh: "gerente_rh",
  gerente_producao: "gerente_producao",
  gerente_logistica: "gerente_logistica",
  gerente_marketing: "gerente_marketing",
  gerente_geral: "gerente_geral",
  admin_grupo: "admin_grupo",
  superadmin: "superadmin",
};

function mapToCoreRole(role: string | undefined | null): string {
  const r = (role ?? "").toLowerCase().trim();
  if (!r) return "user";
  if (["superadmin", "super_admin", "owner"].includes(r)) return "superadmin";
  if (["admin", "administrator", "administrador", "admin_grupo"].includes(r)) {
    return "admin";
  }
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
  ) {
    return "manager";
  }
  return "user";
}

function splitName(name: string | undefined | null) {
  const clean = (name ?? "").trim();
  const [firstName, ...lastNameParts] = clean.split(/\s+/).filter(Boolean);
  return {
    first_name: firstName || null,
    last_name: lastNameParts.join(" ") || null,
  };
}

const DEFAULT_TEMPORARY_PASSWORD = "12345678";

function generateTemporaryPassword() {
  // Senha provisória padrão do sistema. O usuário é obrigado a trocar no 1º acesso.
  return DEFAULT_TEMPORARY_PASSWORD;
}

function profileTypeForRole(role: string | undefined | null) {
  const normalized = (role ?? "colaborador").toLowerCase().trim();
  return PROFILE_TYPES_BY_ROLE[normalized] ?? normalized;
}

function permissionsForRole(role: string | undefined | null) {
  const normalized = (role ?? "colaborador").toLowerCase().trim();
  if (normalized === "vendedor" || normalized === "colaborador") {
    return {
      can_access_crm: true,
      can_access_proposals: true,
      can_see_all_deals: false,
      can_see_financial: false,
      can_import_leads: false,
      can_see_reports: false,
    };
  }
  if (normalized === "admin_grupo" || normalized === "superadmin") {
    return {
      can_access_crm: true,
      can_access_proposals: true,
      can_see_all_deals: true,
      can_see_financial: true,
      can_import_leads: true,
      can_see_reports: true,
    };
  }
  return {
    can_access_crm: normalized.includes("comercial") || normalized.includes("gerente_geral"),
    can_access_proposals: normalized.includes("comercial") || normalized.includes("gerente_geral"),
    can_see_all_deals: normalized === "gerente_geral",
    can_see_financial: normalized.includes("financeiro") || normalized === "gerente_geral",
    can_import_leads: normalized.includes("comercial"),
    can_see_reports: normalized.startsWith("gerente_") || normalized === "admin_grupo" || normalized === "superadmin",
  };
}

const getBearerToken = (req: Request) => {
  const authHeader = req.headers.get("Authorization") ?? "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
};

const isApprovedCaller = (profile: CallerProfile) =>
  profile.role === "superadmin" || profile.status === "approved";

const canAccessCompanyId = (
  caller: AuthorizedCaller,
  targetCompanyId: string | null | undefined,
) => {
  if (caller.profile.role === "superadmin") return true;
  if (!targetCompanyId) return false;
  return caller.companyIds.has(targetCompanyId);
};

const canAccessAllTargetCompanies = (
  caller: AuthorizedCaller,
  targetCompanyIds: string[],
) => {
  if (caller.profile.role === "superadmin") return true;
  if (targetCompanyIds.length === 0) return false;
  return targetCompanyIds.every((companyId) => caller.companyIds.has(companyId));
};

const loadProfileByUserId = async (
  supabase: ReturnType<typeof createClient>,
  userId: string,
) => {
  const { data, error } = await supabase
    .from("vw_core_profiles")
    .select("user_id, role, status, hub_company_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data as CallerProfile | null;
};

const loadCompanyIdsByUserId = async (
  supabase: ReturnType<typeof createClient>,
  userId: string,
) => {
  const { data, error } = await supabase
    .from("vw_core_user_companies")
    .select("company_id")
    .eq("user_id", userId);

  if (error) throw error;

  return [
    ...new Set(
      (data ?? [])
        .map((row: { company_id?: string | null }) => row.company_id)
        .filter((companyId): companyId is string => Boolean(companyId)),
    ),
  ];
};

const authorizeRequest = async (
  req: Request,
  supabase: ReturnType<typeof createClient>,
) => {
  const token = getBearerToken(req);
  if (!token) {
    return {
      error: json(401, { success: false, error: "Unauthorized" }),
      userId: null,
      profile: null,
    };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const user = userData?.user;

  if (userError || !user) {
    return {
      error: json(401, { success: false, error: "Unauthorized" }),
      userId: null,
      profile: null,
    };
  }

  const profile = await loadProfileByUserId(supabase, user.id);

  if (
    !profile ||
    !profile.role ||
    !ADMIN_ROLES.has(profile.role) ||
    !isApprovedCaller(profile)
  ) {
    return {
      error: json(403, { success: false, error: "Forbidden" }),
      userId: null,
      profile: null,
    };
  }

  const companyIds = await loadCompanyIdsByUserId(supabase, user.id);

  return {
    error: null,
    caller: {
      userId: user.id,
      profile,
      companyIds: new Set(companyIds),
    },
  };
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
    );

    const auth = await authorizeRequest(req, supabase);
    if (auth.error) return auth.error;

    const { action, userId, profileData, userData } = await req.json();
    const caller = auth.caller as AuthorizedCaller;
    const callerId = caller.userId;

    switch (action) {
      case "approve_user": {
        if (!userId) {
          return json(400, { success: false, error: "userId é obrigatório" });
        }

        const targetCompanyIds = await loadCompanyIdsByUserId(supabase, userId);
        if (!canAccessAllTargetCompanies(caller, targetCompanyIds)) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const targetProfile = await loadProfileByUserId(supabase, userId);
        if (!targetProfile) return json(404, { success: false, error: "Colaborador não encontrado" });
        const temporaryPassword = generateTemporaryPassword();
        const { error: authError } = await supabase.auth.admin.updateUserById(userId, {
          password: temporaryPassword,
          email_confirm: true,
        });
        if (authError) return json(400, { success: false, error: "Não foi possível emitir a senha provisória" });

        const { error } = await supabase
          .from("vw_core_profiles")
          .update({
            status: "approved",
            is_active: true,
            must_change_password: true,
            approved_by: callerId,
            approved_at: new Date().toISOString(),
          })
          .eq("user_id", userId);
        if (error) throw error;
        await supabase.schema("core").from("audit_logs").insert({
          user_id: callerId,
          action: "approve_user",
          resource_type: "profile",
          resource_id: userId,
          details: { result: "issued", first_access_change_required: true },
        });
        return json(200, { success: true, status: "issued", temporaryPassword, mustChangePassword: true });
      }

      case "reject_user": {
        if (!userId) {
          return json(400, { success: false, error: "userId é obrigatório" });
        }

        const targetCompanyIds = await loadCompanyIdsByUserId(supabase, userId);
        if (!canAccessAllTargetCompanies(caller, targetCompanyIds)) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const { error } = await supabase
          .from("vw_core_profiles")
          .update({
            status: "rejected",
            is_active: false,
            approved_by: callerId,
            approved_at: new Date().toISOString(),
            rejection_reason: profileData?.rejection_reason ?? null,
          })
          .eq("user_id", userId);
        if (error) throw error;
        return json(200, { success: true });
      }

      case "release_access": {
        if (!userId) {
          return json(400, { success: false, error: "userId é obrigatório" });
        }

        const targetCompanyIds = await loadCompanyIdsByUserId(supabase, userId);
        const requestedCompanyIds = Array.isArray(profileData?.company_ids)
          ? profileData.company_ids.filter((value: unknown): value is string => typeof value === "string")
          : targetCompanyIds;
        if (requestedCompanyIds.length === 0 || !canAccessAllTargetCompanies(caller, requestedCompanyIds)) {
          return json(403, { success: false, error: "Empresa fora do escopo do administrador" });
        }

        const targetProfile = await loadProfileByUserId(supabase, userId);
        if (!targetProfile) {
          return json(404, { success: false, error: "Colaborador não encontrado" });
        }

        const requestedRole = String(profileData?.role ?? "colaborador").toLowerCase().trim();
        const normalizedRole = mapToCoreRole(requestedRole);
        if (normalizedRole === "superadmin" && caller.profile.role !== "superadmin") {
          return json(403, { success: false, error: "Perfil não autorizado" });
        }

        const temporaryPassword = String(profileData?.temporary_password ?? "").trim() || generateTemporaryPassword();
        if (temporaryPassword.length < 8) {
          return json(400, { success: false, error: "A senha provisória deve ter pelo menos 8 caracteres" });
        }

        const { error: authError } = await supabase.auth.admin.updateUserById(userId, {
          password: temporaryPassword,
          email_confirm: true,
        });
        if (authError) {
          return json(400, { success: false, error: "Não foi possível emitir a senha provisória" });
        }

        const { error: profileError } = await supabase
          .from("vw_core_profiles")
          .update({
            role: normalizedRole,
            profile_type: profileTypeForRole(requestedRole),
            status: "approved",
            is_active: true,
            hub_company_id: requestedCompanyIds[0],
            must_change_password: true,
            approved_by: callerId,
            approved_at: new Date().toISOString(),
            ...permissionsForRole(requestedRole),
          })
          .eq("user_id", userId);
        if (profileError) {
          return json(500, { success: false, error: "Não foi possível atualizar o acesso" });
        }

        const core = supabase.schema("core");
        // O schema `core` não está exposto no PostgREST: usar a view pública.
        const { error: deleteLinksError } = await supabase
          .from("vw_core_user_companies")
          .delete()
          .eq("user_id", userId);
        if (deleteLinksError) {
          console.error("delete vw_core_user_companies:", deleteLinksError.message);
          return json(500, { success: false, error: `Não foi possível atualizar o vínculo empresarial: ${deleteLinksError.message}` });
        }
        const { error: linkError } = await supabase.from("vw_core_user_companies").insert(
          requestedCompanyIds.map((companyId: string, index: number) => ({
            user_id: userId,
            company_id: companyId,
            is_default: index === 0,
          })),
        );
        if (linkError) {
          console.error("insert vw_core_user_companies:", linkError.message);
          return json(500, { success: false, error: `Não foi possível atualizar o vínculo empresarial: ${linkError.message}` });
        }


        await core.from("audit_logs").insert({
          user_id: callerId,
          action: "release_access",
          resource_type: "profile",
          resource_id: userId,
          details: {
            result: "issued",
            target_company_id: requestedCompanyIds[0],
            role: requestedRole,
            first_access_change_required: true,
          },
        });

        return json(200, {
          success: true,
          status: "issued",
          userId,
          temporaryPassword,
          mustChangePassword: true,
        });
      }

      case "create":
      case "create_user": {
        const payload = userData ?? profileData ?? {};
        const { email, password, name, company_id, role, allow_existing } =
          payload;
        const normalizedEmail = String(email ?? "").trim().toLowerCase();

        if (!email || !company_id) {
          return json(400, {
            success: false,
            error: "Campos obrigatórios: email, company_id",
          });
        }

        if (!isValidTemporaryPassword(password)) {
          return json(400, {
            success: false,
            error: `A senha temporária deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres`,
          });
        }

        if (!canAccessCompanyId(caller, company_id)) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const tempPassword = password ?? DEFAULT_TEMPORARY_PASSWORD;
        const normalizedRole = mapToCoreRole(role);
        const nameParts = splitName(name);

        let createdUserId: string | null = null;
        const { data: created, error: authErr } =
          await supabase.auth.admin.createUser({
            email: normalizedEmail,
            password: tempPassword,
            email_confirm: true,
            user_metadata: {
              name,
              requested_role: role ?? "user",
              must_change_password: true,
            },
          });

        if (authErr) {
          const exists =
            authErr.message?.includes("already") ||
            (authErr as { status?: number }).status === 422;
          if (!exists) {
            console.error("[user-management] createUser:", authErr);
            return json(400, { success: false, error: authErr.message });
          }
          if (allow_existing !== true) {
            return json(409, {
              success: false,
              error: "Este identificador já está em uso. Abra o usuário existente para redefinir a senha.",
            });
          }

          const { data: existing } = await supabase
            .from("vw_core_profiles")
            .select("user_id")
            .eq("email", normalizedEmail)
            .maybeSingle();
          if (!existing?.user_id) {
            return json(409, {
              success: false,
              error:
                "E-mail já registrado em auth, mas sem perfil em core.profiles.",
            });
          }
          createdUserId = existing.user_id;

          const existingProfile = await loadProfileByUserId(
            supabase,
            createdUserId,
          );
          if (
            !existingProfile ||
            !canManageTargetCoreRole(caller.profile.role, existingProfile.role)
          ) {
            return json(403, { success: false, error: "Forbidden" });
          }

          const targetCompanyIds = await loadCompanyIdsByUserId(
            supabase,
            createdUserId,
          );
          if (!canAccessAllTargetCompanies(caller, targetCompanyIds)) {
            return json(403, { success: false, error: "Forbidden" });
          }

          const { error: passwordError } =
            await supabase.auth.admin.updateUserById(createdUserId, {
              password: tempPassword,
              email_confirm: true,
              user_metadata: {
                name,
                requested_role: role ?? "user",
                must_change_password: true,
              },
            });
          if (passwordError) {
            console.error("[user-management] update existing password:", passwordError);
            return json(500, {
              success: false,
              error: `Falha ao definir senha local: ${passwordError.message}`,
            });
          }
        } else {
          createdUserId = created?.user?.id ?? null;
        }

        if (!createdUserId) {
          return json(500, {
            success: false,
            error: "Falha ao obter ID do usuário",
          });
        }

        const { error: profErr } = await supabase
          .from("vw_core_profiles")
          .update({
            ...nameParts,
            email,
            hub_company_id: company_id,
            role: normalizedRole,
            profile_type: profileTypeForRole(role),
            status: "pending",
            is_active: true,
            must_change_password: true,
          })
          .eq("user_id", createdUserId);
        if (profErr) {
          console.error("[user-management] update profile:", profErr);
          return json(500, {
            success: false,
            error: `Falha ao atualizar perfil do usuário: ${profErr.message}`,
          });
        }

        const { error: linkErr } = await supabase
          .from("vw_core_user_companies")
          .upsert(
            { user_id: createdUserId, company_id, is_default: true },
            { onConflict: "user_id,company_id" },
          );
        if (linkErr) {
          console.error("[user-management] link company:", linkErr);
          return json(500, { success: false, error: linkErr.message });
        }

        return json(200, { success: true, userId: createdUserId });
      }

      case "set_temporary_password": {
        const payload = userData ?? profileData ?? {};
        const targetUserId = userId ?? payload.user_id;
        const password = payload.password;

        if (!targetUserId) {
          return json(400, { success: false, error: "userId é obrigatório" });
        }
        if (!isValidTemporaryPassword(password)) {
          return json(400, {
            success: false,
            error: `A senha temporária deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres`,
          });
        }

        const targetCompanyIds = await loadCompanyIdsByUserId(
          supabase,
          targetUserId,
        );
        if (!canAccessAllTargetCompanies(caller, targetCompanyIds)) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const targetProfile = await loadProfileByUserId(supabase, targetUserId);
        if (
          !targetProfile ||
          !canManageTargetCoreRole(caller.profile.role, targetProfile.role)
        ) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const { error: passwordError } =
          await supabase.auth.admin.updateUserById(targetUserId, {
            password,
            email_confirm: true,
            user_metadata: { must_change_password: true },
          });
        if (passwordError) {
          console.error("[user-management] set temporary password:", passwordError);
          return json(500, {
            success: false,
            error: `Falha ao definir senha temporária: ${passwordError.message}`,
          });
        }

        const { error: profileError } = await supabase
          .from("vw_core_profiles")
          .update({
            status: "approved",
            is_active: true,
          })
          .eq("user_id", targetUserId);
        if (profileError) {
          console.error("[user-management] flag temporary password:", profileError);
          return json(500, {
            success: false,
            error: `Senha atualizada, mas o perfil não pôde ser liberado: ${profileError.message}`,
          });
        }

        return json(200, { success: true, userId: targetUserId });
      }

      case "update_user_access": {
        const payload = userData ?? profileData ?? {};
        const targetUserId = userId ?? payload.user_id;
        const requestedRole = typeof payload.role === "string"
          ? payload.role.trim().toLowerCase()
          : "";
        const requestedCompanyIds = Array.isArray(payload.company_ids)
          ? [...new Set(payload.company_ids.filter((id: unknown): id is string =>
            typeof id === "string" && id.length > 0
          ))]
          : [];

        if (!targetUserId || !isSupportedOfficialProfileType(requestedRole)) {
          return json(400, {
            success: false,
            error: "Usuário e função válida são obrigatórios",
          });
        }
        if (requestedCompanyIds.length === 0) {
          return json(400, {
            success: false,
            error: "Selecione ao menos uma empresa para o colaborador",
          });
        }

        const targetProfile = await loadProfileByUserId(supabase, targetUserId);
        const currentCompanyIds = await loadCompanyIdsByUserId(supabase, targetUserId);
        const normalizedRole = mapToCoreRole(requestedRole);

        if (
          !targetProfile ||
          !canManageTargetCoreRole(caller.profile.role, targetProfile.role) ||
          !canAssignCoreRole(caller.profile.role, normalizedRole) ||
          !canAccessAllTargetCompanies(caller, currentCompanyIds) ||
          !canAccessAllTargetCompanies(caller, requestedCompanyIds)
        ) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const { error: updateError } = await supabase.rpc(
          "update_user_access_atomic",
          {
            p_user_id: targetUserId,
            p_role: normalizedRole,
            p_profile_type: requestedRole,
            p_company_ids: requestedCompanyIds,
          },
        );
        if (updateError) throw updateError;

        return json(200, { success: true, userId: targetUserId });
      }

      case "delete_user": {
        if (!userId) {
          return json(400, { success: false, error: "userId é obrigatório" });
        }

        // Segurança: impedir auto-deleção
        const authHeader = req.headers.get("Authorization") ?? "";
        const accessToken = authHeader.replace(/^Bearer\s+/i, "");
        if (accessToken) {
          const { data: me } = await supabase.auth.getUser(accessToken);
          if (me?.user?.id === userId) {
            return json(400, {
              success: false,
              error: "Não é possível deletar seu próprio usuário",
            });
          }
        }

        // Limpeza atômica via RPC security definer
        const targetCompanyIds = await loadCompanyIdsByUserId(supabase, userId);
        if (!canAccessAllTargetCompanies(caller, targetCompanyIds)) {
          return json(403, { success: false, error: "Forbidden" });
        }

        const { data: rpcRes, error: rpcErr } = await supabase.rpc(
          "delete_user_full",
          { p_user_id: userId },
        );
        if (rpcErr) {
          console.error("[user-management] rpc delete_user_full:", rpcErr);
          return json(500, { success: false, error: rpcErr.message });
        }
        if (rpcRes && rpcRes.success === false) {
          return json(400, { success: false, error: rpcRes.error });
        }

        const { error: delAuthErr } = await supabase.auth.admin.deleteUser(
          userId,
        );
        if (delAuthErr) {
          console.error(
            "[user-management] auth.admin.deleteUser:",
            delAuthErr,
          );
          return json(500, {
            success: false,
            error: `Falha ao remover usuário do auth: ${delAuthErr.message}`,
          });
        }

        return json(200, { success: true });
      }

      default:
        return json(400, { success: false, error: "Invalid action" });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[user-management] exception:", err);
    return json(500, { success: false, error: message });
  }
});
