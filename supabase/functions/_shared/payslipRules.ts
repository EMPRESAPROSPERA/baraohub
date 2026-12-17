// Fonte única das regras do holerite: usada pela edge function rh-payslip e pelo app.

export type PayslipStatus = "pending" | "viewed" | "contested" | "signed" | "replaced" | "cancelled";
export type PayslipKind = "mensal" | "adiantamento" | "decimo_terceiro" | "ferias" | "rescisao";

export const PAYSLIP_STATUS_LABELS: Record<PayslipStatus, string> = {
  pending: "Aguardando funcionário",
  viewed: "Visualizado",
  contested: "Contestado",
  signed: "Assinado",
  replaced: "Substituído",
  cancelled: "Cancelado",
};

export const PAYSLIP_KIND_LABELS: Record<PayslipKind, string> = {
  mensal: "Mensal",
  adiantamento: "Adiantamento",
  decimo_terceiro: "13º salário",
  ferias: "Férias",
  rescisao: "Rescisão",
};

export const PAYSLIP_EVENT_LABELS: Record<string, string> = {
  uploaded: "Holerite enviado",
  viewed: "Holerite aberto",
  contested: "Contestação",
  answered: "Resposta do gestor",
  signed: "Assinatura",
  replaced: "Substituído por nova versão",
  cancelled: "Cancelado",
};

export const MAX_PAYSLIP_BYTES = 5 * 1024 * 1024;
export const MIN_MESSAGE_LENGTH = 10;

/** Só assina quem já abriu o documento e não tem contestação em aberto. */
export function canSign(status: string): boolean {
  return status === "viewed";
}

/** Contestar exige ter aberto o documento; assinado, substituído ou cancelado não aceita. */
export function canContest(status: string): boolean {
  return status === "viewed";
}

/** O gestor só responde quando existe contestação em aberto. */
export function canAnswer(status: string): boolean {
  return status === "contested";
}

/** Assinado nunca é substituído nem cancelado; encerrados também não. */
export function canReplaceOrCancel(status: string): boolean {
  return status === "pending" || status === "viewed" || status === "contested";
}

/** O funcionário abre qualquer holerite dele que não esteja cancelado. */
export function canOpen(status: string): boolean {
  return status !== "cancelled";
}

export function isValidMessage(text: unknown): text is string {
  return typeof text === "string" && text.trim().length >= MIN_MESSAGE_LENGTH && text.length <= 2000;
}

/** "2026-12" ou "2026-12-01" -> "2026-12-01"; inválido -> null. */
export function normalizeReferenceMonth(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = value.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  return `${m[1]}-${m[2]}-01`;
}

export function formatReferenceMonth(value: string): string {
  const [year, month] = String(value).split("-");
  return `${month}/${year}`;
}

/** Caminho do arquivo precisa estar na pasta da empresa e do funcionário. */
export function isValidPayslipPath(path: unknown, companyId: string, employeeId: string): path is string {
  return typeof path === "string" && new RegExp(`^${companyId}/${employeeId}/[0-9a-f-]{36}\\.pdf$`, "i").test(path);
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Código curto de conferência da assinatura: HOL-XXXX-XXXX-XXXX-XXXX. */
export function formatSignatureCode(hashHex: string): string {
  const core = hashHex.slice(0, 16).toUpperCase();
  return `HOL-${core.match(/.{4}/g)!.join("-")}`;
}
