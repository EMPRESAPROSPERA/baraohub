import { supabase } from "@/integrations/supabase/client";
import type { PayslipKind, PayslipStatus } from "../../utils/payslipRules";

export interface Payslip {
  id: string; hub_company_id: string; employee_id: string; employee_name: string; reference_month: string; kind: PayslipKind;
  file_path: string; file_name: string; file_sha256: string; file_size: number | null; notes: string | null; status: PayslipStatus;
  replaces_id: string | null; uploaded_by_name: string | null; viewed_at: string | null; contested_at: string | null;
  signed_at: string | null; cancel_reason: string | null; created_at: string;
  signature: { code: string; method: string; signer_name: string; signer_cpf: string | null; signer_email: string | null; ip: string | null; user_agent: string | null; file_sha256: string; statement: string } | null;
}

export interface PayslipEvent {
  id: string; payslip_id: string; event_type: string; actor_name: string | null; actor_role: string | null;
  message: string | null; ip: string | null; user_agent: string | null; created_at: string;
}

export interface PayslipResult { success: boolean; error?: string; reason?: string; url?: string; id?: string; code?: string; signedAt?: string }

/** Toda ação do holerite passa pela função protegida do servidor. */
export async function callPayslip(action: string, companyId: string, body: Record<string, unknown> = {}): Promise<PayslipResult> {
  const { data, error } = await supabase.functions.invoke("rh-payslip", { body: { action, companyId, ...body } });
  if (error) {
    let message = "Não foi possível concluir. Verifique a internet e tente de novo.";
    let reason: string | undefined;
    try {
      const payload = await (error as { context?: Response }).context?.json();
      if (payload?.error) message = payload.error;
      reason = payload?.reason;
    } catch { /* mantém mensagem padrão */ }
    return { success: false, error: message, reason };
  }
  return data as PayslipResult;
}

export const formatDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "-";

export const STATUS_VARIANT: Record<PayslipStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary", viewed: "outline", contested: "destructive", signed: "default", replaced: "secondary", cancelled: "secondary",
};
