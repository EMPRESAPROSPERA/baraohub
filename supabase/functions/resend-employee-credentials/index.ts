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
    if (req.method !== "POST") {
      return json(405, { success: false, error: "Método não permitido" });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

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
        .select("email, user_id")
        .eq("id", targetEmployeeId);

      if (targetCompanyId) {
        employeeQuery = employeeQuery.eq("hub_company_id", targetCompanyId);
      }

      const { data: emp, error: employeeLookupError } =
        await employeeQuery.maybeSingle();

      if (employeeLookupError) {
        console.error(
          JSON.stringify({
            evt: "employee_lookup_failed",
            employeeId: targetEmployeeId,
            companyId: targetCompanyId,
            err: employeeLookupError.message,
            code: employeeLookupError.code,
          }),
        );
        return json(500, {
          success: false,
          error:
            "Falha ao localizar o cadastro do funcionário para reenviar credenciais",
        });
      }

      targetEmail = targetEmail ?? emp?.email ?? null;
      targetUserId = targetUserId ?? emp?.user_id ?? null;
    }

    if (!targetEmail) {
      return json(400, {
        success: false,
        error: "Não foi possível identificar um e-mail válido para este funcionário",
      });
    }

    const siteUrl =
      Deno.env.get("SITE_URL") ?? "https://app.grupoobarao.com.br";
    const redirectTo = `${siteUrl.replace(/\/$/, "")}/reset-password`;
    const startedAt = Date.now();

    const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
      redirectTo,
    });

    if (error) {
      console.error(
        JSON.stringify({
          evt: "resend_failed",
          email: targetEmail,
          userId: targetUserId,
          err: error.message,
          name: (error as any).name,
          status: (error as any).status,
          code: (error as any).code,
          full: JSON.stringify(error, Object.getOwnPropertyNames(error)),
        }),
      );
      return json(500, {
        success: false,
        error: error.message || "Falha desconhecida ao enviar email",
        details: { status: (error as any).status, code: (error as any).code },
      });
    }

    console.log(
      JSON.stringify({
        evt: "resend_sent",
        email: targetEmail,
        userId: targetUserId,
        action: "recovered",
        elapsedMs: Date.now() - startedAt,
      }),
    );

    return json(200, {
      success: true,
      email: targetEmail,
      user_id: targetUserId,
      action: "recovered",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[resend-employee-credentials] exception:", err);
    return json(500, { success: false, error: message });
  }
});
