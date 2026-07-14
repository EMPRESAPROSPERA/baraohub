export const toFiniteNumber = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatKpiNumber = (value: unknown, fractionDigits = 0): string =>
  toFiniteNumber(value).toFixed(fractionDigits);
