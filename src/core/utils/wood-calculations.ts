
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
