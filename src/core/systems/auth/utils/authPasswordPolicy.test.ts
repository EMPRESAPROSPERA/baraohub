import { describe, expect, it } from "vitest";
import { requiresPasswordChange } from "./authPasswordPolicy";

describe("requiresPasswordChange", () => {
  it("exige troca quando a senha foi definida pelo painel administrativo", () => {
    expect(requiresPasswordChange({ must_change_password: true }, false)).toBe(true);
  });

  it("preserva o fluxo legado baseado no perfil", () => {
    expect(requiresPasswordChange({}, true)).toBe(true);
  });

  it("libera o acesso depois que as duas flags foram limpas", () => {
    expect(requiresPasswordChange({ must_change_password: false }, false)).toBe(false);
  });
});
