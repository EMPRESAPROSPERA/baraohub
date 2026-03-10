/**
 * Common data shape interfaces for values that come as 'unknown' types
 * These are used for type narrowing and casting
 */

/**
 * Generic data object with any properties
 */
export type DataObject = Record<string, unknown>;

/**
 * Financial entry/transaction shape
 */
export interface FinancialEntry extends DataObject {
  id?: string;
  date?: string | Date;
  type?: 'in' | 'out';
  amount?: number | string;
  description?: string;
  category?: string;
  current_balance?: number | string;
}

/**
 * Product/Material shape
 */
export interface ProductData extends DataObject {
  id: string;
  name: string;
  description?: string;
  price?: number | string;
  cost_price?: number | string;
  sale_price?: number | string;
  width?: number | string;
  height?: number | string;
  thickness?: number | string;
  uom?: string;
  status?: string;
  hub_company_id?: string;
}

/**
 * User/Contact shape
 */
export interface UserData extends DataObject {
  id?: string;
  user_id?: string;
  email?: string;
  phone?: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  user_metadata?: Record<string, unknown>;
  company_id?: string;
}

/**
 * API Response shape
 */
export interface ApiResponse extends DataObject {
  status?: string;
  message?: string;
  data?: unknown;
  error?: string;
  errors?: unknown[];
  response?: unknown;
}

/**
 * Campaign/Marketing data
 */
export interface CampaignData extends DataObject {
  id?: string;
  content?: string;
  type?: string;
  platform?: string;
  performance?: number | string;
  engagement?: number | string;
  hook?: string;
  whyWorks?: string;
  referenceUrl?: string;
}

/**
 * Planning/5W2H data
 */
export interface PlanningData extends DataObject {
  id?: string;
  title?: string;
  who?: string;
  what?: string;
  when?: string;
  where?: string;
  why?: string;
  how?: string;
  how_much?: string;
  planing_surcharge_percent?: number | string;
}

/**
 * Helper function to safely cast unknown to a specific interface
 */
export function castAs<T extends DataObject>(value: unknown): T {
  return value as T;
}

/**
 * Helper function for null-safe property access
 */
export function getProperty<T = unknown>(
  obj: unknown,
  ...keys: string[]
): T | undefined {
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === 'object') {
      current = (current as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }
  return current as T | undefined;
}
