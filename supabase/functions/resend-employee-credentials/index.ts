// Edge Function: resend-employee-credentials
// Reenvia credenciais (link de recuperação ou senha temporária) para um funcionário.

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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    if (req.method !== "POST") {
      return json(405, { success: false, error: "Método não permitido" });
    }

    const body = await req.json().catch(() => ({}));
    const { userId, email, employeeId, companyId } = body as {
      userId?: string;
      email?: string;
      employeeId?: string;
      companyId?: string;
    };

    const clean = (value?: string) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : null;
    };

    let targetEmail = clean(email);
    let targetUserId = clean(userId);
    const targetEmployeeId = clean(employeeId);
    const targetCompanyId = clean(companyId);

    if (!targetEmail && targetUserId) {
      const { data: prof } = await supabase
        .from("vw_core_profiles")
        .select("email")
        .eq("user_id", targetUserId)
        .maybeSingle();
      targetEmail = prof?.email ?? null;
    }

    if ((!targetEmail || !targetUserId) && targetEmployeeId) {
      let employeeQuery = supabase
        .from("vw_mod_rh_funcionarios")
        .select("email,user_id")
        .eq("id", targetEmployeeId);

      if (targetCompanyId) {
        employeeQuery = employeeQuery.eq("hub_company_id", targetCompanyId);
      }

      const { data: employee, error: employeeError } =
        await employeeQuery.maybeSingle();

      if (employeeError) {
        console.error(
          "[resend-employee-credentials] employee lookup:",
          employeeError,
        );
        return json(500, { success: false, error: employeeError.message });
      }

      targetEmail = targetEmail ?? employee?.email ?? null;
      targetUserId = targetUserId ?? employee?.user_id ?? null;
    }

    if (!targetEmail) {
      return json(400, {
        success: false,
        error: "Informe employeeId, userId ou email do funcionário",
      });
    }

    const siteUrl =
      Deno.env.get("SITE_URL") ?? "https://app.grupoobarao.com.br";
    const redirectTo = `${siteUrl.replace(/\/$/, "")}/reset-password`;

    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: targetEmail,
      options: { redirectTo },
    });

    if (error) {
      console.error("[resend-employee-credentials] generateLink:", error);
      return json(500, { success: false, error: error.message });
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      targetEmail,
      { redirectTo },
    );

    if (resetError) {
      console.error("[resend-employee-credentials] resetPassword:", resetError);
      return json(500, { success: false, error: resetError.message });
    }

    return json(200, {
      success: true,
      email: targetEmail,
      user_id: targetUserId,
      action_link: data?.properties?.action_link ?? null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[resend-employee-credentials] exception:", err);
    return json(500, { success: false, error: message });
  }
});
