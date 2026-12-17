import { describe, expect, it } from "vitest";
import {
  brazilDateTime, computeDayHours, findBestMatch, isAcceptedMatch, isLate, isMoveisCompany, isTooSoon,
  MATCH_THRESHOLD, nextPunchType,
} from "./punchRules";

const vec = (value: number) => Array.from({ length: 128 }, () => value);

describe("sequência das batidas do dia", () => {
  it("segue Entrada, Início do intervalo, Fim do intervalo, Saída", () => {
    expect(nextPunchType([])).toBe("in");
    expect(nextPunchType(["in"])).toBe("break_start");
    expect(nextPunchType(["in", "break_start"])).toBe("break_end");
    expect(nextPunchType(["in", "break_start", "break_end"])).toBe("out");
  });

  it("recusa a quinta batida do dia", () => {
    expect(nextPunchType(["in", "break_start", "break_end", "out"])).toBeNull();
  });

  it("bloqueia batida repetida em menos de 1 minuto", () => {
    const now = new Date("2026-12-17T12:00:00Z");
    expect(isTooSoon("2026-12-17T11:59:30Z", now)).toBe(true);
    expect(isTooSoon("2026-12-17T11:59:00Z", now)).toBe(false);
    expect(isTooSoon(null, now)).toBe(false);
  });
});

describe("reconhecimento do rosto", () => {
  it("usa limiar de semelhança 0,5", () => {
    expect(MATCH_THRESHOLD).toBe(0.5);
    // distância = 0.04 * sqrt(128) ≈ 0.45 (aceita) e 0.05 * sqrt(128) ≈ 0.57 (recusa)
    const near = findBestMatch(vec(0.04), [{ employeeId: "a", descriptors: [vec(0)] }]);
    const far = findBestMatch(vec(0.05), [{ employeeId: "a", descriptors: [vec(0)] }]);
    expect(isAcceptedMatch(near, false)).toBe(true);
    expect(isAcceptedMatch(far, false)).toBe(false);
    expect(isAcceptedMatch(null, false)).toBe(false);
  });

  it("no tablet recusa quando dois funcionários ficam parecidos demais", () => {
    const candidates = [
      { employeeId: "a", descriptors: [vec(0)] },
      { employeeId: "b", descriptors: [vec(0.001)] },
    ];
    const match = findBestMatch(vec(0.0005), candidates);
    expect(isAcceptedMatch(match, true)).toBe(false);
    expect(isAcceptedMatch(match, false)).toBe(true);
  });

  it("identifica o funcionário com o rosto mais próximo", () => {
    const match = findBestMatch(vec(0.01), [
      { employeeId: "longe", descriptors: [vec(0.2)] },
      { employeeId: "perto", descriptors: [vec(0.3), vec(0.012)] },
    ]);
    expect(match?.employeeId).toBe("perto");
    expect(isAcceptedMatch(match, true)).toBe(true);
  });
});

describe("horário e horas do dia", () => {
  it("usa o horário de Brasília, não o de Londres", () => {
    // 01:30 UTC do dia 18 ainda é 22:30 do dia 17 em Brasília
    expect(brazilDateTime(new Date("2026-12-18T01:30:00Z"))).toEqual({ date: "2026-12-17", time: "22:30:00" });
  });

  it("desconta o intervalo e calcula hora extra pela jornada do funcionário", () => {
    const times = { check_in_time: "07:00:00", break_start_time: "12:00:00", break_end_time: "13:00:00", check_out_time: "17:30:00" };
    expect(computeDayHours(times, 8)).toEqual({ total: 9.5, overtime: 1.5 });
    expect(computeDayHours(times, 10)).toEqual({ total: 9.5, overtime: 0 });
    expect(computeDayHours({ check_in_time: "07:00:00" }, 8)).toEqual({ total: 0, overtime: 0 });
  });

  it("marca atraso só depois da tolerância (padrão 10 minutos)", () => {
    expect(isLate("07:40:00", "07:30:00")).toBe(false);
    expect(isLate("07:41:00", "07:30:00")).toBe(true);
    expect(isLate("09:00:00", null)).toBe(false);
  });
});

describe("escopo", () => {
  it("ponto facial não vale para Móveis", () => {
    expect(isMoveisCompany("MOVEIS")).toBe(true);
    expect(isMoveisCompany("MADEIRAS")).toBe(false);
  });
});
