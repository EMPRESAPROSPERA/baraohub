// Regras puras do ponto facial (RH Barão das Madeiras).
// Fonte única: usado pelas edge functions e pelo frontend (reexportado em
// src/modules/gestao/rh/nicho/madereira/utils/punchRules.ts). Sem imports.

export type PunchType = "in" | "break_start" | "break_end" | "out";

export const PUNCH_SEQUENCE: PunchType[] = ["in", "break_start", "break_end", "out"];
export const MAX_PUNCHES_PER_DAY = 4;
export const MIN_SECONDS_BETWEEN_PUNCHES = 60;
export const MATCH_THRESHOLD = 0.5;
export const MATCH_MARGIN = 0.05;
export const DESCRIPTOR_SIZE = 128;
export const DEFAULT_DAILY_HOURS = 8;
export const DEFAULT_LATE_TOLERANCE_MIN = 10;
export const BRAZIL_TZ = "America/Sao_Paulo";

export const PUNCH_LABELS: Record<PunchType, string> = {
  in: "Entrada",
  break_start: "Início do intervalo",
  break_end: "Fim do intervalo",
  out: "Saída",
};

/** Próxima batida do dia, na ordem fixa. null = dia completo (5ª tentativa recusada). */
export function nextPunchType(done: string[]): PunchType | null {
  const set = new Set(done);
  for (const type of PUNCH_SEQUENCE) {
    if (!set.has(type)) return type;
  }
  return null;
}

export function isTooSoon(lastPunchAt: Date | string | null | undefined, now: Date): boolean {
  if (!lastPunchAt) return false;
  const last = new Date(lastPunchAt).getTime();
  return (now.getTime() - last) / 1000 < MIN_SECONDS_BETWEEN_PUNCHES;
}

export function isValidDescriptor(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === DESCRIPTOR_SIZE && value.every((n) => typeof n === "number" && Number.isFinite(n));
}

export function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export interface FaceCandidate {
  employeeId: string;
  descriptors: number[][];
}

export interface FaceMatch {
  employeeId: string;
  distance: number;
  /** menor distância do segundo funcionário mais parecido (Infinity se não houver) */
  secondDistance: number;
}

/** Menor distância por funcionário; devolve o melhor e a distância do segundo colocado. */
export function findBestMatch(probe: number[], candidates: FaceCandidate[]): FaceMatch | null {
  const ranked = candidates
    .map((c) => ({
      employeeId: c.employeeId,
      distance: Math.min(...c.descriptors.filter(isValidDescriptor).map((d) => euclideanDistance(probe, d))),
    }))
    .filter((c) => Number.isFinite(c.distance))
    .sort((a, b) => a.distance - b.distance);
  if (ranked.length === 0) return null;
  return {
    employeeId: ranked[0].employeeId,
    distance: ranked[0].distance,
    secondDistance: ranked.length > 1 ? ranked[1].distance : Infinity,
  };
}

/**
 * Aceita o rosto quando a distância fica abaixo do limiar. Na identificação
 * entre vários (tablet) também exige folga para o segundo mais parecido.
 */
export function isAcceptedMatch(match: FaceMatch | null, requireMargin: boolean): boolean {
  if (!match) return false;
  if (match.distance >= MATCH_THRESHOLD) return false;
  if (requireMargin && match.secondDistance - match.distance < MATCH_MARGIN) return false;
  return true;
}

/** Data (YYYY-MM-DD) e hora (HH:MM:SS) no horário de Brasília. */
export function brazilDateTime(now: Date): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL_TZ,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}:${get("second")}`,
  };
}

export function todayInBrazil(now: Date = new Date()): string {
  return brazilDateTime(now).date;
}

function toMinutes(time?: string | null): number | null {
  if (!time) return null;
  const [h, m, s] = String(time).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m + (Number.isFinite(s) ? s / 60 : 0);
}

export interface DayTimes {
  check_in_time?: string | null;
  break_start_time?: string | null;
  break_end_time?: string | null;
  check_out_time?: string | null;
}

/** Horas trabalhadas (descontando intervalo) e hora extra acima da jornada do funcionário. */
export function computeDayHours(times: DayTimes, dailyHours: number = DEFAULT_DAILY_HOURS): { total: number; overtime: number } {
  const start = toMinutes(times.check_in_time);
  const end = toMinutes(times.check_out_time);
  if (start == null || end == null) return { total: 0, overtime: 0 };
  let worked = end - start;
  const bs = toMinutes(times.break_start_time);
  const be = toMinutes(times.break_end_time);
  if (bs != null && be != null && be > bs) worked -= be - bs;
  const total = Math.max(0, Math.round((worked / 60) * 100) / 100);
  const overtime = Math.max(0, Math.round((total - dailyHours) * 100) / 100);
  return { total, overtime };
}

/** Atrasado quando a entrada passa do horário previsto + tolerância. Sem horário previsto, nunca é atraso. */
export function isLate(checkIn?: string | null, startTime?: string | null, toleranceMin: number = DEFAULT_LATE_TOLERANCE_MIN): boolean {
  const inMin = toMinutes(checkIn);
  const startMin = toMinutes(startTime);
  if (inMin == null || startMin == null) return false;
  return inMin > startMin + toleranceMin;
}

export function isMoveisCompany(code?: string | null): boolean {
  return String(code || "").toUpperCase().includes("MOV");
}
