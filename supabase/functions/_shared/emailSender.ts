// Shared Resend email sender + branded HTML templates
// Usado por reset-password-temp, notify-admin-new-signup, notify-user-approved.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const SENDER_DOMAIN = "notify.app.grupoobarao.com.br";
const DEFAULT_FROM = `Grupo Barão <no-reply@${SENDER_DOMAIN}>`;
const APP_URL = Deno.env.get("SITE_URL") ?? "https://app.grupoobarao.com.br";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  templateName: string;
  metadata?: Record<string, unknown>;
  from?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

function admin() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const supabase = admin();

  // 1. Log pending
  const { data: logRow } = await supabase
    .from("email_send_log")
    .insert({
      recipient_email: input.to,
      template_name: input.templateName,
      subject: input.subject,
      status: "pending",
      provider: "resend",
      metadata: input.metadata ?? {},
    })
    .select("id")
    .single();

  const logId = logRow?.id;

  if (!apiKey) {
    const errMsg = "RESEND_API_KEY não configurada em Project Settings → Secrets";
    if (logId) {
      await supabase.from("email_send_log").update({
        status: "failed",
        error_message: errMsg,
      }).eq("id", logId);
    }
    return { success: false, error: errMsg };
  }

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: input.from ?? DEFAULT_FROM,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg = body?.message || `Resend HTTP ${res.status}`;
      if (logId) {
        await supabase.from("email_send_log").update({
          status: "failed",
          error_message: errMsg,
        }).eq("id", logId);
      }
      return { success: false, error: errMsg };
    }

    const messageId = body?.id ?? null;
    if (logId) {
      await supabase.from("email_send_log").update({
        status: "sent",
        provider_message_id: messageId,
      }).eq("id", logId);
    }

    return { success: true, messageId };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unknown Resend error";
    if (logId) {
      await supabase.from("email_send_log").update({
        status: "failed",
        error_message: errMsg,
      }).eq("id", logId);
    }
    return { success: false, error: errMsg };
  }
}

// ------------------- Templates -------------------

function baseLayout(title: string, bodyHtml: string, accent: "green" | "blue" = "green"): string {
  const accentColor = accent === "green" ? "#16a34a" : "#2563eb";
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
          <tr>
            <td style="background:${accentColor};padding:20px 28px;color:#ffffff;font-size:18px;font-weight:700;">
              Grupo Barão
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#f9fafb;color:#6b7280;font-size:12px;text-align:center;">
              Esta mensagem foi enviada automaticamente pelo sistema do Grupo Barão.<br />
              <a href="${APP_URL}" style="color:${accentColor};text-decoration:none;">${APP_URL}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escape(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!
  ));
}

export function renderPasswordTemp(params: { name?: string; tempPassword: string }): { subject: string; html: string } {
  const name = params.name ? escape(params.name) : "";
  const pwd = escape(params.tempPassword);
  const html = baseLayout(
    "Sua senha temporária",
    `
      <h1 style="margin:0 0 16px;font-size:22px;color:#111827;">Nova senha temporária</h1>
      <p style="margin:0 0 12px;line-height:1.5;">${name ? `Olá, ${name}.` : "Olá."}</p>
      <p style="margin:0 0 16px;line-height:1.5;">Recebemos um pedido de recuperação da sua senha. Use a senha temporária abaixo para entrar no sistema:</p>
      <div style="margin:20px 0;padding:16px;background:#f3f4f6;border-radius:8px;text-align:center;font-family:'Menlo','Courier New',monospace;font-size:18px;font-weight:700;letter-spacing:1px;">
        ${pwd}
      </div>
      <p style="margin:0 0 12px;line-height:1.5;"><strong>Por segurança, você será obrigado a trocar essa senha no primeiro login.</strong></p>
      <p style="margin:24px 0 0;">
        <a href="${APP_URL}/auth" style="display:inline-block;background:#16a34a;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Entrar no sistema</a>
      </p>
      <p style="margin:24px 0 0;color:#6b7280;font-size:13px;line-height:1.5;">Se você não solicitou essa recuperação, ignore este email — ninguém teve acesso à sua conta.</p>
    `,
  );
  return { subject: "Sua nova senha temporária — Grupo Barão", html };
}

export function renderSignupRequestAdmin(params: { requesterName?: string; requesterEmail: string; companyCode?: string }): { subject: string; html: string } {
  const html = baseLayout(
    "Novo pedido de acesso",
    `
      <h1 style="margin:0 0 16px;font-size:22px;color:#111827;">Novo pedido de acesso</h1>
      <p style="margin:0 0 12px;line-height:1.5;">Um novo usuário solicitou acesso ao sistema e está aguardando aprovação:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr>
          <td style="padding:8px 0;color:#6b7280;width:120px;">Nome:</td>
          <td style="padding:8px 0;font-weight:600;">${params.requesterName ? escape(params.requesterName) : "(não informado)"}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#6b7280;">Email:</td>
          <td style="padding:8px 0;font-weight:600;">${escape(params.requesterEmail)}</td>
        </tr>
        ${params.companyCode ? `<tr>
          <td style="padding:8px 0;color:#6b7280;">Empresa:</td>
          <td style="padding:8px 0;font-weight:600;">${escape(params.companyCode)}</td>
        </tr>` : ""}
      </table>
      <p style="margin:24px 0 0;">
        <a href="${APP_URL}/gestao/usuarios" style="display:inline-block;background:#16a34a;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Aprovar acesso</a>
      </p>
    `,
  );
  return { subject: `Novo pedido de acesso — ${params.requesterEmail}`, html };
}

export function renderAccessApproved(params: { name?: string; roleLabel: string }): { subject: string; html: string } {
  const html = baseLayout(
    "Seu acesso foi aprovado",
    `
      <h1 style="margin:0 0 16px;font-size:22px;color:#111827;">Acesso liberado 🎉</h1>
      <p style="margin:0 0 12px;line-height:1.5;">${params.name ? `Olá, ${escape(params.name)}.` : "Olá."}</p>
      <p style="margin:0 0 12px;line-height:1.5;">O administrador aprovou sua solicitação de acesso ao sistema do Grupo Barão.</p>
      <p style="margin:0 0 12px;line-height:1.5;">Perfil atribuído: <strong>${escape(params.roleLabel)}</strong>.</p>
      <p style="margin:24px 0 0;">
        <a href="${APP_URL}/auth" style="display:inline-block;background:#16a34a;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Fazer login</a>
      </p>
    `,
  );
  return { subject: "Seu acesso ao Grupo Barão foi aprovado", html };
}
