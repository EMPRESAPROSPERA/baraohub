import { api } from "@/services/api";
import { PaginationParams, PaginatedResponse } from "@/core/types/api";

export interface Customer {
  id: string;
  name: string;
  customer_type?: string;
  document_number?: string;
  email?: string;
  phone?: string;
  phone_secondary?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  is_active?: boolean;
  notes?: string;
  hub_company_id?: string;
}

export class CustomerRepository {
  private static readonly ENDPOINT = '/customers';

  static async list(params: PaginationParams & { search?: string }): Promise<PaginatedResponse<Customer>> {
    const { data } = await api.get<PaginatedResponse<Customer>>(this.ENDPOINT, { params });
    return data;
  }

  static async getById(id: string, companyId?: string): Promise<Customer> {
    const { data } = await api.get<Customer>(`${this.ENDPOINT}/${id}`, {
      params: { companyId }
    });
    return data;
  }

  static async create(payload: Partial<Customer>, companyId?: string): Promise<Customer> {
    const { data } = await api.post<Customer>(this.ENDPOINT, payload, {
      params: { companyId }
    });
    return data;
  }

  static async update(id: string, payload: Partial<Customer>, companyId?: string): Promise<Customer> {
    const { data } = await api.patch<Customer>(`${this.ENDPOINT}/${id}`, payload, {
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
