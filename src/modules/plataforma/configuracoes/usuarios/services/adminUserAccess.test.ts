import { describe, expect, it } from "vitest";
import {
  buildCreatePanelUserRequest,
  buildTemporaryPasswordRequest,
  buildUpdatePanelUserAccessRequest,
  createInternalLoginIdentifier,
} from "./adminUserAccess";
import {
  canAssignCoreRole,
  canManageTargetCoreRole,
  isSupportedOfficialProfileType,
  isValidTemporaryPassword,
} from "../../../../../../supabase/functions/user-management/policy";

describe("adminUserAccess", () => {
  it("normaliza e libera o colaborador sem fluxo de e-mail", () => {
    expect(
      buildCreatePanelUserRequest({
        name: "  Thalia Vendas  ",
        email: "  THALIA@EXEMPLO.COM.BR ",
        password: "SenhaTemp#2026",
        companyId: "moveis-id",
        role: "vendedor",
      }),
    ).toEqual({
      action: "create_user",
      userData: {
        name: "Thalia Vendas",
        email: "thalia@exemplo.com.br",
        password: "SenhaTemp#2026",
        company_id: "moveis-id",
        role: "vendedor",
        status: "approved",
        allow_existing: false,
      },
    });
  });

  it("rejeita senha temporária curta no cadastro e na recuperação", () => {
    expect(() =>
      buildCreatePanelUserRequest({
        name: "Vendedora",
        email: "vendedora@exemplo.com",
        password: "1234567",
        companyId: "moveis-id",
        role: "vendedor",
      }),
    ).toThrow("ao menos 8 caracteres");

    expect(() => buildTemporaryPasswordRequest("user-id", "1234567")).toThrow(
      "ao menos 8 caracteres",
    );
  });

  it("monta a redefinição sem incluir e-mail ou outros dados do perfil", () => {
    expect(buildTemporaryPasswordRequest("user-id", "NovaSenha#2026")).toEqual({
      action: "set_temporary_password",
      userId: "user-id",
      userData: { password: "NovaSenha#2026" },
    });
  });

  it("centraliza edição de função e empresas no serviço administrativo", () => {
    expect(buildUpdatePanelUserAccessRequest({
      userId: "user-id",
      role: "vendedor",
      companyIds: ["moveis-id", "moveis-id"],
    })).toEqual({
      action: "update_user_access",
      userId: "user-id",
      userData: { role: "vendedor", company_ids: ["moveis-id"] },
    });
    expect(() => buildUpdatePanelUserAccessRequest({
      userId: "user-id", role: "vendedor", companyIds: [],
    })).toThrow("ao menos uma empresa");
  });

  it("gera identificador interno quando o colaborador não possui e-mail", () => {
    expect(createInternalLoginIdentifier("Thália de Vendas", "A1B2")).toBe(
      "thalia.de.vendas.a1b2@acesso.grupoobarao.com.br",
    );
  });

  it("mantém a política administrativa também no servidor", () => {
    expect(isValidTemporaryPassword("1234567")).toBe(false);
    expect(isValidTemporaryPassword("12345678")).toBe(true);
    expect(canAssignCoreRole("admin", "superadmin")).toBe(false);
    expect(canAssignCoreRole("admin", "user")).toBe(true);
    expect(canAssignCoreRole("superadmin", "admin")).toBe(true);
    expect(canManageTargetCoreRole("admin", "superadmin")).toBe(false);
    expect(canManageTargetCoreRole("admin", "manager")).toBe(true);
    expect(canManageTargetCoreRole("superadmin", "superadmin")).toBe(true);
    expect(isSupportedOfficialProfileType("vendedor")).toBe(true);
    expect(isSupportedOfficialProfileType("admin")).toBe(false);
  });
});
