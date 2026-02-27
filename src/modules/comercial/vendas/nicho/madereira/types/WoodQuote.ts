export interface QuoteWithDetails {
  id: string;
  customer_id?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  total_price: number;
  total?: number;
  total_value?: number;
  status: string;
  created_at: string;
  valid_until?: string;
  payment_condition?: string;
  payment_terms?: string;
  payment_method_id?: string;
  notes?: string;
  quote_items?: unknown[];
  mod_comercial_orcamentos_itens?: unknown[];
  document_number?: string;
}
