import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isMoveisCompany } from "./punchRules.ts";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RhContext {
  admin: ReturnType<typeof createClient>;
  userId: string;
  canManage: boolean;
  employeeId: string | null;
  email: string | null;
  userName: string;
}

/** Valida o usuário logado e a empresa (somente Barão das Madeiras). */
export async function resolveRhContext(req: Request, companyId: unknown): Promise<RhContext | Response> {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { success: false, error: "Não autenticado" });
  if (typeof companyId !== "string" || !UUID_RE.test(companyId)) {
    return json(400, { success: false, error: "Empresa inválida" });
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) return json(401, { success: false, error: "Sessão inválida" });

  const { data: ctx, error: ctxError } = await admin.rpc("rh_face_context", { _user: userData.user.id, _company: companyId });
  if (ctxError) {
    console.error("[rh-face] contexto:", ctxError);
    return json(500, { success: false, error: "Falha ao validar acesso" });
  }
  const info = (ctx ?? {}) as { company_code?: string; can_manage?: boolean; employee_id?: string | null };
  if (!info.company_code) return json(400, { success: false, error: "Empresa não encontrada" });
  if (isMoveisCompany(info.company_code)) {
    return json(403, { success: false, error: "Ponto facial disponível apenas para o Barão das Madeiras" });
  }
  const meta = (userData.user.user_metadata ?? {}) as Record<string, unknown>;
  const userName = String(meta.full_name || meta.name || userData.user.email || "Usuário");
  return {
    admin, userId: userData.user.id, canManage: !!info.can_manage, employeeId: info.employee_id ?? null,
    email: userData.user.email ?? null, userName,
  };
}

export function decodeJpeg(base64: unknown): Uint8Array | null {
  if (typeof base64 !== "string" || base64.length < 100) return null;
  const clean = base64.replace(/^data:image\/jpeg;base64,/, "");
  if (clean.length > 2_700_000) return null; // ~2 MB
  try {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    return bytes;
  } catch {
    return null;
  }
}
