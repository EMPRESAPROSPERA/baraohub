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

export const extractFurnitureFinish = (
  raw: Record<string, unknown>,
  parsed: Record<string, unknown> | null
): string | undefined => {
  const candidates = [
    parsed?.furniture_finish,
    parsed?.acabamento,
    parsed?.finish,
    parsed?.species_name,
    raw.furniture_finish,
    raw.acabamento,
    raw.finish,
    raw.species_name,
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  return undefined;
};

export const composeReadableDescription = (
  raw: Record<string, unknown>,
  parsed: Record<string, unknown> | null,
  productName?: string
): string | undefined => {
  // Regra Móveis: NOME DO ITEM - ACABAMENTO
  const finish = extractFurnitureFinish(raw, parsed);
  if (productName && finish) {
    return `${productName} - ${finish}`;
  }
  if (finish && !productName) {
    return finish;
  }

  if (!parsed) {
    const desc = raw.description;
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
  const category = (parsed.category as string | undefined) || (parsed.categoryName as string | undefined);

  // Só adiciona categoria se for diferente do nome do produto para evitar duplicidade visual no PDF
  if (category && category.trim().toUpperCase() !== productName?.trim().toUpperCase()) {
    segments.push(category);
  }

  if (!segments.length) {
    const fallback = raw.description;
    if (typeof fallback === 'string' && fallback.trim().startsWith('{')) return undefined;
    return (fallback as string | undefined) || undefined;
  }
  return segments.join(' • ');
};

/**
 * Shape canônico de item de orçamento do nicho MOVEIS.
 * Único contrato consumido por QuotationModule, QuotationViewDialog e useQuotationPDF
 * para garantir que unidade/preço/código/descrição cheguem consistentes em render e PDF.
 */
export interface NormalizedFurnitureQuoteItem {
  id?: string;
  product_sku?: string;
  product_code?: string;
  product_name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  description?: string;
  measurement?: string;
  image_url?: string;
  furniture_specs: Record<string, unknown>;
  // Campos legados preservados para consumidores que ainda esperam aliases:
  price: number;
  total: number;
  code?: string;
}

const toSafeNumber = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const normalized = Number(value.replace(/\./g, '').replace(',', '.'));
    if (Number.isFinite(normalized)) return normalized;
  }
  const fallback = Number(value);
  return Number.isFinite(fallback) ? fallback : 0;
};

/**
 * Normaliza um item de orçamento do MOVEIS para shape canônico.
 *
 * Contrato canônico aplicado:
 *  - unit  ← uom_code | unit | uom (sem fallback silencioso para 'un' aqui;
 *            se vier vazio, mantém vazio para que o consumidor decida)
 *  - unit_price ← unit_price | price | sale_price
 *  - product_code ← product_code | product_sku | code (alias da view)
 *  - description é sempre texto legível, NUNCA JSON cru
 *  - furniture_specs guarda o JSON parseado de description (finish, doors, etc.)
 */
export const normalizeFurnitureQuoteItem = (
  item: unknown
): NormalizedFurnitureQuoteItem => {
  const raw = (item || {}) as Record<string, unknown>;
  const parsed = parseDescriptionPayload(raw.description);
  const measure = composeMeasurement(raw, parsed);

  const product_code =
    (raw.product_code as string | undefined) ||
    (raw.product_sku as string | undefined) ||
    (raw.code as string | undefined) ||
    undefined;

  const product_sku =
    (raw.product_sku as string | undefined) ||
    (raw.product_code as string | undefined) ||
    undefined;

  const rawProductName =
    (raw.product_name as string | undefined) ||
    (raw.name as string | undefined) ||
    (raw.productName as string | undefined) ||
    (raw.custom_name as string | undefined) ||
    (raw.item_name as string | undefined) ||
    (parsed?.productName as string | undefined) ||
    (parsed?.name as string | undefined) ||
    (parsed?.custom_name as string | undefined) ||
    (parsed?.item_name as string | undefined) ||
    (parsed?.descricao as string | undefined) ||
    (raw.furniture_type as string | undefined) ||
    (parsed?.furniture_type as string | undefined);

  const looksLikeSku =
    !!rawProductName &&
    !!product_code &&
    (rawProductName.trim().toUpperCase() === String(product_code).trim().toUpperCase() ||
     rawProductName.trim().toUpperCase() === String(product_sku).trim().toUpperCase());

  const fallbackName =
    (parsed?.productName as string | undefined) ||
    (parsed?.name as string | undefined) ||
    (parsed?.custom_name as string | undefined) ||
    (parsed?.item_name as string | undefined) ||
    (raw.custom_name as string | undefined) ||
    (raw.item_name as string | undefined) ||
    (raw.description_manual as string | undefined) ||
    (parsed?.description_manual as string | undefined) ||
    (raw.furniture_type as string | undefined) ||
    (parsed?.furniture_type as string | undefined) ||
    (parsed?.category as string | undefined) ||
    (parsed?.categoryName as string | undefined) ||
    (parsed?.descricao as string | undefined);

  const isGenericName = (n?: string) => {
    if (!n) return true;
    const u = n.trim().toUpperCase();
    return u === 'ITEM' || u === 'ITEM PERSONALIZADO' || u === 'PERSONALIZADO';
  };

  let product_name: string;
  if (looksLikeSku) {
    product_name = fallbackName && !isGenericName(fallbackName)
      ? fallbackName
      : (rawProductName && !String(rawProductName).startsWith('SOB-') ? rawProductName : (fallbackName || 'Produto'));
  } else if (!rawProductName || isGenericName(rawProductName)) {
    product_name = fallbackName && !isGenericName(fallbackName) ? fallbackName : (rawProductName || 'Produto');
  } else {
    product_name = rawProductName;
  }

  const readableDesc = composeReadableDescription(raw, parsed, product_name);

  const quantity = toSafeNumber(raw.quantity);
  const unit_price = toSafeNumber(
    (raw.unit_price as unknown) ??
      (raw.price as unknown) ??
      (raw.sale_price as unknown)
  );
  const total_price =
    toSafeNumber((raw.total_price as unknown) ?? (raw.total as unknown)) ||
    quantity * unit_price;

  const unit =
    (raw.uom_code as string | undefined) ||
    (raw.unit as string | undefined) ||
    (raw.uom as string | undefined) ||
    '';

  return {
    id: (raw.id as string | undefined) || undefined,
    product_sku,
    product_code,
    code: product_code,
    product_name,
    quantity,
    unit,
    unit_price,
    price: unit_price,
    total_price,
    total: total_price,
    description: readableDesc || undefined,
    measurement: measure || undefined,
    image_url:
      (raw.image_url as string | undefined) ||
      (raw.product_image as string | undefined) ||
      (parsed?.image_url as string | undefined) ||
      undefined,
    furniture_specs: parsed || {},
  };
};
