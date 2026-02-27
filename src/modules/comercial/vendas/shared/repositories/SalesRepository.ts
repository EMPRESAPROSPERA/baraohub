import { api } from "@/services/api";
import { PaginatedResponse, PaginationParams } from "@/core/types/api";

export interface SalesItem {
  id?: string;
  quote_id?: string;
  product_id?: string;
  product_name: string;
  product_code: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit: string;
  description?: string;
  dof_lote_id?: string;
  calc_snapshot?: unknown;
}

export interface Quotation {
  id: string;
  number: string;
  customer_id: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  status: string;
  total: number;
  gross_amount?: number;
  discount_amount?: number;
  notes?: string;
  quote_type: string;
  payment_terms?: string;
  payment_method_id?: string;
  valid_until?: string;
  delivery_forecast?: string;
  salesperson_id?: string;
  created_at: string;
  quote_items: SalesItem[];
}

export class SalesRepository {
  private static readonly ENDPOINT = '/sales';

  static async list(params: PaginationParams & { type?: string; search?: string; companyId?: string }): Promise<PaginatedResponse<Quotation>> {
    const { data } = await api.get<PaginatedResponse<Quotation>>(this.ENDPOINT, { params });
    return data;
  }

  static async getById(id: string, companyId?: string): Promise<Quotation> {
    const { data } = await api.get<Quotation>(`${this.ENDPOINT}/${id}`, {
      params: { companyId }
    });
    return data;
  }

  static async create(payload: Partial<Quotation>, companyId?: string): Promise<Quotation> {
    const { data } = await api.post<Quotation>(this.ENDPOINT, payload, {
      params: { companyId }
    });
    return data;
  }

  static async update(id: string, payload: Partial<Quotation>, companyId?: string): Promise<Quotation> {
    const { data } = await api.patch<Quotation>(`${this.ENDPOINT}/${id}`, payload, {
      params: { companyId }
    });
    return data;
  }

  static async delete(id: string, companyId?: string): Promise<{ success: boolean }> {
    const { data } = await api.delete(`${this.ENDPOINT}/${id}`, {
      params: { companyId }
    });
    return data;
  }
}
