// Edge Function: rh-payslip
// Holerites do RH (somente Barão das Madeiras): o gestor envia, o funcionário abre, contesta ou assina.
// Toda mudança de situação passa por aqui e fica gravada no histórico com data, IP e aparelho.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json, resolveRhContext, UUID_RE, type RhContext } from "../_shared/rhFaceAuth.ts";
import {
  canAnswer, canContest, canOpen, canReplaceOrCancel, canSign, formatSignatureCode, isValidMessage, isValidPayslipPath,
  MAX_PAYSLIP_BYTES, normalizeReferenceMonth, PAYSLIP_KIND_LABELS, toHex,
} from "../_shared/payslipRules.ts";

const BUCKET = "hr-payslips";

interface Payslip {
  id: string; hub_company_id: string; employee_id: string; status: string; file_path: string; file_sha256: string;
  employee_user_id: string | null; employee_name: string; employee_cpf: string | null;
}

const sha256Hex = async (data: Uint8Array | string) => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
};

async function loadPayslip(ctx: RhContext, id: unknown, companyId: string): Promise<Payslip | Response> {
  if (typeof id !== "string" || !UUID_RE.test(id)) return json(400, { success: false, error: "Holerite inválido" });
  const { data, error } = await ctx.admin.rpc("rh_payslip_get", { _id: id });
  if (error) throw error;
  const row = data as Payslip | null;
  if (!row || row.hub_company_id !== companyId) return json(404, { success: false, error: "Holerite não encontrado" });
  return row;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Método não permitido" });

  try {
    const body = await req.json().catch(() => ({}));
    const { action, companyId } = body ?? {};
    const ctx = await resolveRhContext(req, companyId);
    if (ctx instanceof Response) return ctx;

    const trace = {
      ip: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null,
      user_agent: (req.headers.get("user-agent") || "").slice(0, 400) || null,
    };
    const apply = async (id: string, patch: Record<string, unknown>, event: Record<string, unknown> | null) => {
      const { data, error } = await ctx.admin.rpc("rh_payslip_apply", {
        _id: id, _patch: patch, _event: event ? { actor_id: ctx.userId, ...trace, ...event } : null,
      });
      if (error) throw error;
      return data;
    };

    // ---------------- Gestor: enviar holerite (ou nova versão) ----------------
    if (action === "publish") {
      if (!ctx.canManage) return json(403, { success: false, error: "Apenas gestores podem enviar holerites" });
      const { employeeId, referenceMonth, kind, filePath, fileName, notes, replacesId } = body;
      if (typeof employeeId !== "string" || !UUID_RE.test(employeeId)) return json(400, { success: false, error: "Funcionário inválido" });
      const month = normalizeReferenceMonth(referenceMonth);
      if (!month) return json(400, { success: false, error: "Mês de referência inválido" });
      if (typeof kind !== "string" || !(kind in PAYSLIP_KIND_LABELS)) return json(400, { success: false, error: "Tipo de holerite inválido" });
      if (!isValidPayslipPath(filePath, companyId, employeeId)) return json(400, { success: false, error: "Arquivo inválido" });
      if (replacesId != null && (typeof replacesId !== "string" || !UUID_RE.test(replacesId))) return json(400, { success: false, error: "Holerite anterior inválido" });
      if (notes != null && (typeof notes !== "string" || notes.length > 2000)) return json(400, { success: false, error: "Observação muito longa" });

      const { data: file, error: dlError } = await ctx.admin.storage.from(BUCKET).download(filePath);
      if (dlError || !file) return json(400, { success: false, error: "Arquivo não encontrado. Envie o PDF novamente." });
      const bytes = new Uint8Array(await file.arrayBuffer());
      const isPdf = bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
      if (!isPdf || bytes.length > MAX_PAYSLIP_BYTES) {
        await ctx.admin.storage.from(BUCKET).remove([filePath]);
        return json(400, { success: false, error: "O arquivo precisa ser um PDF de até 5 MB" });
      }

      const { data: id, error } = await ctx.admin.rpc("rh_payslip_publish", {
        _p: {
          company_id: companyId, employee_id: employeeId, reference_month: month, kind, file_path: filePath,
          file_name: String(fileName || "holerite.pdf").slice(0, 200), file_sha256: await sha256Hex(bytes), file_size: bytes.length,
          notes: notes ?? "", replaces_id: replacesId ?? "", actor_id: ctx.userId, actor_name: ctx.userName, ...trace,
        },
      });
      if (error) {
        await ctx.admin.storage.from(BUCKET).remove([filePath]);
        const msg = String(error.message || "");
        if (error.code === "23505") return json(409, { success: false, error: "Já existe um holerite deste tipo para o funcionário neste mês. Use \"Enviar nova versão\"." });
        if (msg.includes("EMPLOYEE_NOT_FOUND")) return json(400, { success: false, error: "Funcionário não pertence a esta empresa" });
        if (msg.includes("REPLACED_LOCKED")) return json(409, { success: false, error: "O holerite anterior já foi assinado ou encerrado e não pode ser substituído" });
        if (msg.includes("REPLACED_NOT_FOUND")) return json(400, { success: false, error: "Holerite anterior não encontrado" });
        throw error;
      }
      return json(200, { success: true, id });
    }

    const payslip = await loadPayslip(ctx, body.payslipId, companyId);
    if (payslip instanceof Response) return payslip;
    const isOwner = !!payslip.employee_user_id && payslip.employee_user_id === ctx.userId;

    // ---------------- Abrir o documento (gestor ou o próprio funcionário) ----------------
    if (action === "open") {
      if (!ctx.canManage && !(isOwner && canOpen(payslip.status))) return json(403, { success: false, error: "Sem acesso a este holerite" });
      if (isOwner && payslip.status === "pending") {
        await apply(payslip.id, { expected_status: "pending", status: "viewed", viewed_at: new Date().toISOString() },
          { event_type: "viewed", actor_name: payslip.employee_name, actor_role: "funcionario" });
      }
      const { data: signed, error } = await ctx.admin.storage.from(BUCKET).createSignedUrl(payslip.file_path, 300);
      if (error || !signed?.signedUrl) throw error ?? new Error("signed url");
      return json(200, { success: true, url: signed.signedUrl });
    }

    // ---------------- Funcionário: contestar ----------------
    if (action === "contest") {
      if (!isOwner) return json(403, { success: false, error: "Somente o próprio funcionário pode contestar" });
      if (!canContest(payslip.status)) return json(409, { success: false, error: "Abra o holerite antes de contestar. Holerites assinados ou encerrados não aceitam contestação." });
      if (!isValidMessage(body.message)) return json(400, { success: false, error: "Explique o motivo com pelo menos 10 caracteres" });
      await apply(payslip.id, { expected_status: payslip.status, status: "contested", contested_at: new Date().toISOString() },
        { event_type: "contested", actor_name: payslip.employee_name, actor_role: "funcionario", message: body.message.trim() });
      return json(200, { success: true });
    }

    // ---------------- Gestor: responder contestação ----------------
    if (action === "answer") {
      if (!ctx.canManage) return json(403, { success: false, error: "Apenas gestores podem responder" });
      if (!canAnswer(payslip.status)) return json(409, { success: false, error: "Este holerite não tem contestação em aberto" });
      if (!isValidMessage(body.message)) return json(400, { success: false, error: "Escreva a resposta com pelo menos 10 caracteres" });
      await apply(payslip.id, { expected_status: "contested", status: "viewed" },
        { event_type: "answered", actor_name: ctx.userName, actor_role: "gestor", message: body.message.trim() });
      return json(200, { success: true });
    }

    // ---------------- Gestor: cancelar ----------------
    if (action === "cancel") {
      if (!ctx.canManage) return json(403, { success: false, error: "Apenas gestores podem cancelar" });
      if (!canReplaceOrCancel(payslip.status)) return json(409, { success: false, error: "Holerite assinado ou encerrado não pode ser cancelado" });
      if (!isValidMessage(body.message)) return json(400, { success: false, error: "Informe o motivo com pelo menos 10 caracteres" });
      await apply(payslip.id, { expected_status: payslip.status, status: "cancelled", cancel_reason: body.message.trim() },
        { event_type: "cancelled", actor_name: ctx.userName, actor_role: "gestor", message: body.message.trim() });
      return json(200, { success: true });
    }

    // ---------------- Funcionário: assinar confirmando a senha ----------------
    if (action === "sign") {
      if (!isOwner) return json(403, { success: false, error: "Somente o próprio funcionário pode assinar" });
      if (!canSign(payslip.status)) {
        const reason = payslip.status === "pending" ? "Abra e confira o holerite antes de assinar"
          : payslip.status === "contested" ? "Há uma contestação em aberto. Aguarde a resposta do gestor."
          : "Este holerite não está disponível para assinatura";
        return json(409, { success: false, error: reason });
      }
      if (body.accepted !== true) return json(400, { success: false, error: "Confirme que leu e concorda com o holerite" });
      if (typeof body.password !== "string" || !body.password || body.password.length > 200 || !ctx.email) {
        return json(400, { success: false, error: "Digite a sua senha para assinar" });
      }
      const verifier = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "",
        { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: login, error: loginError } = await verifier.auth.signInWithPassword({ email: ctx.email, password: body.password });
      if (loginError || login?.user?.id !== ctx.userId) return json(401, { success: false, reason: "wrong_password", error: "Senha incorreta" });

      const signedAt = new Date().toISOString();
      const code = formatSignatureCode(await sha256Hex(`${payslip.id}|${ctx.userId}|${signedAt}|${payslip.file_sha256}`));
      const signature = {
        method: "senha", code, signer_name: payslip.employee_name, signer_cpf: payslip.employee_cpf, signer_email: ctx.email,
        signer_user_id: ctx.userId, file_sha256: payslip.file_sha256, ...trace,
        statement: "Declaro que li e conferi este holerite e concordo com os valores apresentados.",
      };
      await apply(payslip.id, { expected_status: "viewed", status: "signed", signed_at: signedAt, signature },
        { event_type: "signed", actor_name: payslip.employee_name, actor_role: "funcionario", message: `Código ${code}` });
      return json(200, { success: true, code, signedAt });
    }

    return json(400, { success: false, error: "Ação inválida" });
  } catch (error) {
    const msg = String((error as { message?: string })?.message || "");
    if (msg.includes("STATUS_CHANGED")) return json(409, { success: false, error: "A situação do holerite mudou. Atualize a tela e tente de novo." });
    console.error("[rh-payslip] erro:", error);
    return json(500, { success: false, error: "Não foi possível concluir a operação do holerite" });
  }
});
