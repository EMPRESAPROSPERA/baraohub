import { describe, expect, it } from "vitest";
import { formatKpiNumber, toFiniteNumber } from "./dashboardValues";
import { formatBRL, monthLabel } from "../hooks/useMissaoGrupo";

describe("dashboard value guards", () => {
  it("normalizes missing and invalid KPI values to zero", () => {
    expect(toFiniteNumber(undefined)).toBe(0);
    expect(toFiniteNumber(Number.NaN)).toBe(0);
    expect(formatKpiNumber(undefined, 1)).toBe("0.0");
  });

  it("preserves valid numeric KPI values", () => {
    expect(formatKpiNumber("12.34", 1)).toBe("12.3");
  });

  it("never renders an invalid mission month", () => {
    expect(monthLabel("")).toBe("Mês atual");
    expect(monthLabel("invalid")).toBe("Mês atual");
    expect(monthLabel("2026-07-01")).toMatch(/julho.*2026/i);
  });

  it("normalizes invalid currency inputs", () => {
    expect(formatBRL(Number.NaN)).not.toContain("NaN");
  });
});
