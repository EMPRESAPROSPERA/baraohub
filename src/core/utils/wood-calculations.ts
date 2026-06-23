
/**
 * Utility functions for wood volume calculations
 */

export interface WoodVolumeParams {
  unitOfMeasure: string;
  woodCaliber?: string;
  woodLength?: number;
  quantity: number;
  width?: number; // Explicit width (cm)
  height?: number; // Explicit height (cm)
}

const DEFAULT_DECK_THICKNESS_M = 0.025; // 2.5cm standard for Deck/Forro

/**
 * Calculates cubic meters for a given wood product quantity
 * @returns Volume in cubic meters (m³) or 0 if calculation not possible
 */
export function calculateWoodVolume({
  unitOfMeasure,
  woodCaliber,
  woodLength,
  quantity,
  width,
  height
}: WoodVolumeParams): number {
  if (quantity <= 0) return 0;

  // For products sold by m² (Deck, Forro) - already square meters
  if (unitOfMeasure === 'm2') {
    // Convert m² to m³ assuming standard thickness
    // This is an estimation used in the dashboard
    return quantity * DEFAULT_DECK_THICKNESS_M;
  }
  
  // For traditional products with caliber and length
  const caliberRaw = (woodCaliber || '').toString();
  // Extract numbers (accepts "5 X 5 X 6.50", comma/dot, spaces)
  const nums = caliberRaw.replace(/,/g, '.').match(/\d+(?:[.,]\d+)?/g) || [];

  // width/height in cm, length in m
  // Use explicit props if provided (and non-zero), otherwise parse from caliber
  const widthCm = (width && width > 0) ? width : (nums[0] ? parseFloat(nums[0]) : undefined);
  const heightCm = (height && height > 0) ? height : (nums[1] ? parseFloat(nums[1]) : undefined);
  
  // Use provided length or try to find 3rd number in caliber string
  let lengthM = typeof woodLength === 'number' ? woodLength : undefined;
  if (!lengthM && nums[2]) lengthM = parseFloat(nums[2]);

  if (widthCm && heightCm && lengthM) {
    const widthM = widthCm / 100;   // cm -> m
    const heightM = heightCm / 100; // cm -> m
    const length = lengthM;        // already in meters
    
    return widthM * heightM * length * quantity;
  }

  return 0;
}

/**
 * Heurística de conversão para metros (Madeiras).
 * - hint='cm': v/100  | hint='mm': v/1000
 * - sem hint: v>1000 → mm; v>50 → cm; senão metros.
 */
function toMeters(v: number | undefined | null, hint?: 'cm' | 'mm'): number {
  if (v === undefined || v === null) return 0;
  const n = Number(v);
  if (!isFinite(n) || isNaN(n) || n <= 0) return 0;
  if (hint === 'cm') return n / 100;
  if (hint === 'mm') return n / 1000;
  if (n > 1000) return n / 1000;
  if (n > 50) return n / 100;
  return n;
}

export interface ItemM3Params {
  is_wood?: boolean;
  uom_code?: string;
  unit?: string;
  length?: number | null;
  width?: number | null;       // bitola — cm
  thickness?: number | null;   // bitola — cm
  height?: number | null;      // fallback de espessura
  quantity?: number | null;
  selectedLength?: number | null;
}

/**
 * Cálculo unificado de m³ por item de orçamento (Madeiras).
 * - Retorna 0 para produto comum (is_wood=false).
 * - uom_code='m3' → volume = quantity (já vendido em m³).
 * - uom_code='m2' → converte área em m³ quando houver espessura/altura.
 * - Caso contrário, calcula L×W×T×qty com conversão automática cm→m.
 * - Sempre retorna número finito (nunca NaN).
 */
export function calculateItemM3(item: ItemM3Params): number {
  if (!item || item.is_wood === false) return 0;
  const qty = Number(item.quantity ?? 0);
  if (!(qty > 0)) return 0;

  const uom = String(item.uom_code || item.unit || '').toLowerCase();

  if (uom === 'm3' || uom === 'm³') {
    return Math.round(qty * 1000) / 1000;
  }
  if (uom === 'm2' || uom === 'm²') {
    const T = toMeters(item.thickness ?? item.height ?? null, 'cm');
    if (!(T > 0)) return 0;
    const vol = qty * T;
    if (!isFinite(vol) || isNaN(vol)) return 0;
    return Math.round(vol * 1000) / 1000;
  }

  const L = toMeters(item.length ?? item.selectedLength ?? null);
  const W = toMeters(item.width ?? null, 'cm');
  const T = toMeters(item.thickness ?? item.height ?? null, 'cm');

  if (!(L > 0 && W > 0 && T > 0)) return 0;

  const vol = L * W * T * qty;
  if (!isFinite(vol) || isNaN(vol)) return 0;
  return Math.round(vol * 1000) / 1000;
}
