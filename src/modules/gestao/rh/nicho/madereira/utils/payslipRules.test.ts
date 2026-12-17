import { describe, expect, it } from "vitest";
import {
  canAnswer, canContest, canOpen, canReplaceOrCancel, canSign, formatSignatureCode, isValidMessage, isValidPayslipPath, normalizeReferenceMonth,
} from "./payslipRules";

const company = "ca5a72d0-55af-4367-bb99-255b2c43c580";
const employee = "11111111-2222-3333-4444-555555555555";

describe("regras do holerite", () => {
  it("o funcionário só assina depois de abrir o holerite", () => {
    expect(canSign("pending")).toBe(false);
    expect(canSign("viewed")).toBe(true);
  });

  it("não assina com contestação em aberto nem depois de assinado, substituído ou cancelado", () => {
    for (const status of ["contested", "signed", "replaced", "cancelled"]) expect(canSign(status)).toBe(false);
  });

  it("só contesta depois de abrir e antes de assinar", () => {
    expect(canContest("viewed")).toBe(true);
    for (const status of ["pending", "contested", "signed", "replaced", "cancelled"]) expect(canContest(status)).toBe(false);
  });

  it("o gestor só responde quando há contestação em aberto", () => {
    expect(canAnswer("contested")).toBe(true);
    expect(canAnswer("viewed")).toBe(false);
  });

  it("holerite assinado não pode ser substituído nem cancelado", () => {
    expect(canReplaceOrCancel("signed")).toBe(false);
    expect(canReplaceOrCancel("contested")).toBe(true);
    expect(canReplaceOrCancel("pending")).toBe(true);
  });

  it("holerite cancelado não abre para o funcionário", () => {
    expect(canOpen("cancelled")).toBe(false);
    expect(canOpen("signed")).toBe(true);
  });

  it("contestação e resposta precisam de texto com pelo menos 10 caracteres", () => {
    expect(isValidMessage("errado")).toBe(false);
    expect(isValidMessage("   curto   ")).toBe(false);
    expect(isValidMessage("Faltou a hora extra do dia 12.")).toBe(true);
  });

  it("normaliza o mês de referência e recusa valores inválidos", () => {
    expect(normalizeReferenceMonth("2026-12")).toBe("2026-12-01");
    expect(normalizeReferenceMonth("2026-12-17")).toBe("2026-12-01");
    expect(normalizeReferenceMonth("2026-13")).toBeNull();
    expect(normalizeReferenceMonth("12/2026")).toBeNull();
  });

  it("o arquivo precisa estar na pasta da empresa e do funcionário", () => {
    const file = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.pdf";
    expect(isValidPayslipPath(`${company}/${employee}/${file}`, company, employee)).toBe(true);
    expect(isValidPayslipPath(`${company}/outro/${file}`, company, employee)).toBe(false);
    expect(isValidPayslipPath(`${company}/${employee}/../x.pdf`, company, employee)).toBe(false);
  });

  it("gera o código de conferência da assinatura", () => {
    expect(formatSignatureCode("0123456789abcdef0000")).toBe("HOL-0123-4567-89AB-CDEF");
  });
});
