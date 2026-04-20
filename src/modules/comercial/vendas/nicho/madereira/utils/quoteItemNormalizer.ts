/**
 * Quote Item Normalizer
 *
 * Centraliza a normalização de itens de orçamento que vêm com `description`
 * persistida como JSON serializado (medida, essência, acabamento etc.).
 * Mesma lógica usada em `QuotationModule.tsx` — exposta aqui para que o
 * `QuotationViewDialog.tsx` (caminho do PDF do dialog) também possa reaproveitar
 * e evitar JSON cru saindo na coluna DESCRIÇÃO do PDF.
 */

export const parseDescriptionPayload = (raw: unknown): Record<string, unknown> | null => {
  if (!raw) return null;
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export const composeMeasurement = (
  raw: Record<string, unknown>,
  parsed: Record<string, unknown> | null
): string | undefined => {
  const direct =
    (raw.measurement as string | undefined) ||
    (raw.medida as string | undefined) ||
    (raw.dimensions as string | undefined);
  if (direct) return String(direct);

  const parsedMeasurement =
    (parsed?.measurement as string | undefined) ||
    (parsed?.medida as string | undefined);
  if (parsedMeasurement) return String(parsedMeasurement);

  const dim = parsed?.furniture_dimensions as Record<string, unknown> | string | undefined;
  if (typeof dim === 'string' && dim.trim()) return dim;
  if (dim && typeof dim === 'object') {
    const w = (dim as Record<string, unknown>).width ?? (dim as Record<string, unknown>).largura;
    const h = (dim as Record<string, unknown>).height ?? (dim as Record<string, unknown>).altura;
    const d =
      (dim as Record<string, unknown>).depth ??
      (dim as Record<string, unknown>).length ??
      (dim as Record<string, unknown>).profundidade ??
      (dim as Record<string, unknown>).comprimento;
    const parts = [w, h, d].filter((p) => p !== undefined && p !== null && String(p).trim() !== '');
    if (parts.length) return parts.join(' x ');
  }

  const w = (raw.width as string | number | undefined) ?? (parsed?.width as string | number | undefined);
  const h = (raw.height as string | number | undefined) ?? (parsed?.height as string | number | undefined);
  const l = (raw.length as string | number | undefined) ?? (parsed?.length as string | number | undefined);
  const parts = [w, h, l].filter((p) => p !== undefined && p !== null && String(p).trim() !== '');
  if (parts.length) return parts.join(' x ');
  return undefined;
};

export const composeReadableDescription = (
  raw: Record<string, unknown>,
  parsed: Record<string, unknown> | null
): string | undefined => {
  if (!parsed) {
    const desc = raw.description;
    // Guard: nunca devolver JSON cru caso parse tenha falhado por algum motivo.
    if (typeof desc === 'string' && desc.trim().startsWith('{')) return undefined;
    return (desc as string | undefined) || undefined;
  }
  const segments: string[] = [];
  const manual =
    (parsed.description_manual as string | undefined) ||
    (parsed.descricao as string | undefined);
  if (manual) segments.push(manual);
  const essence = parsed.essence as string | undefined;
  if (essence) segments.push(`Essência: ${essence}`);
  const finish = parsed.furniture_finish as string | undefined;
  if (finish) segments.push(`Acabamento: ${finish}`);
  const category = (parsed.category as string | undefined) || (parsed.categoryName as string | undefined);
  if (category) segments.push(category);
  if (!segments.length) {
    const fallback = raw.description;
    if (typeof fallback === 'string' && fallback.trim().startsWith('{')) return undefined;
    return (fallback as string | undefined) || undefined;
  }
  return segments.join(' • ');
};
