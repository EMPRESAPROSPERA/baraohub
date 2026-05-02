// Edge Function: user-management
// Atualizada para o schema atual (core.*, mod_rh.*) — substitui o legado em public.profiles/user_companies/user_roles.
//
// Actions suportadas:
//   - approve_user / reject_user  → atualiza status em core.profiles
//   - create / create_user        → cria usuário auth e atualiza core.profiles
//   - delete_user                 → remove vínculos e usuário do auth (ordem de FK respeitada)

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
    const core = supabase.schema("core");
    // mod_rh requer schema dedicado; fallback para a view pública se necessário.
    const modRh = supabase.schema("mod_rh");

    const { action, userId, profileData, userData } = await req.json();

    switch (action) {
      case "approve_user": {
        const { error } = await core
          .from("profiles")
          .update({
            status: "approved",
            approved_by: profileData?.approved_by ?? null,
            approved_at: new Date().toISOString(),
          })
          .eq("user_id", userId);
        if (error) throw error;
        return json(200, { success: true });
      }

      case "reject_user": {
        const { error } = await core
          .from("profiles")
          .update({
            status: "rejected",
            approved_by: profileData?.approved_by ?? null,
            approved_at: new Date().toISOString(),
            rejection_reason: profileData?.rejection_reason ?? null,
          })
          .eq("user_id", userId);
        if (error) throw error;
        return json(200, { success: true });
      }

      case "create":
      case "create_user": {
        const payload = userData ?? profileData ?? {};
        const { email, password, name, company_id, role, status = "approved" } =
          payload;

        if (!email || !company_id) {
          return json(400, {
            success: false,
            error: "Campos obrigatórios: email, company_id",
          });
        }

        const tempPassword = password ?? `Temp${crypto.randomUUID().slice(0, 12)}!`;

        let createdUserId: string | null = null;
        const { data: created, error: authErr } =
          await supabase.auth.admin.createUser({
            email,
            password: tempPassword,
            email_confirm: true,
            user_metadata: { name },
          });

        if (authErr) {
          const exists =
            authErr.message?.includes("already") ||
            (authErr as { status?: number }).status === 422;
          if (!exists) {
            console.error("[user-management] createUser:", authErr);
            return json(400, { success: false, error: authErr.message });
          }
          const { data: existing } = await core
            .from("profiles")
            .select("user_id")
            .eq("email", email)
            .maybeSingle();
          if (!existing?.user_id) {
            return json(409, {
              success: false,
              error:
                "E-mail já registrado em auth, mas sem perfil em core.profiles.",
            });
          }
          createdUserId = existing.user_id;
        } else {
          createdUserId = created?.user?.id ?? null;
        }

        if (!createdUserId) {
          return json(500, {
            success: false,
            error: "Falha ao obter ID do usuário",
          });
        }

        const { error: profErr } = await core
          .from("profiles")
          .update({
            email,
            hub_company_id: company_id,
            role,
            status,
          })
          .eq("user_id", createdUserId);
        if (profErr) {
          console.error("[user-management] update profile:", profErr);
        }

        const { error: linkErr } = await core
          .from("core_user_companies")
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

        // Segurança: proteger superadmin fixo
        const { data: profCheck } = await core
          .from("profiles")
          .select("email, role")
          .eq("user_id", userId)
          .maybeSingle();
        if (profCheck?.email === "gutorazevedo@gmail.com") {
          return json(400, {
            success: false,
            error: "Não é possível deletar o superadmin",
          });
        }

        // Limpeza ordenada (FKs reais do schema atual)
        const steps: Array<[string, () => Promise<{ error: unknown }>]> = [
          [
            "core.profiles.approved_by → null",
            () =>
              core
                .from("profiles")
                .update({ approved_by: null })
                .eq("approved_by", userId),
          ],
          [
            "delete core.core_user_companies",
            () =>
              core
                .from("core_user_companies")
                .delete()
                .eq("user_id", userId),
          ],
          [
            "delete core.user_roles_legacy",
            () =>
              core
                .from("user_roles_legacy")
                .delete()
                .eq("user_id", userId),
          ],
          [
            "delete mod_rh.employees",
            () =>
              modRh.from("employees").delete().eq("user_id", userId),
          ],
          [
            "delete core.profiles",
            () => core.from("profiles").delete().eq("user_id", userId),
          ],
        ];

        for (const [label, run] of steps) {
          const { error } = await run();
          if (error) {
            // Best-effort: não aborta limpeza, mas registra
            console.warn(`[user-management] step "${label}" falhou:`, error);
          }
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
