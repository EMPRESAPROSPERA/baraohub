/**
 * Quotation Types
 * Centralized type definitions for wood quotation system
 */

export type QuotationStatus = 'draft' | 'pending' | 'sent' | 'approved' | 'won' | 'rejected' | 'lost' | 'deleted';

export interface QuoteWithDetails {
  id: string;
  customer_id?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  customer_bairro?: string;
  customer_cep?: string;
  customer_cidade?: string;
  customer_document?: string;
  total_price: number;
  total?: number;
  total_value?: number;
  status: QuotationStatus;
  created_at: string;
  valid_until?: string;
  payment_condition?: string;
  payment_terms?: string;
  payment_method_id?: string;
  notes?: string;
  quote_items?: unknown[];
  mod_comercial_orcamentos_itens?: unknown[];
  document_number?: string;
  quote_number?: string;
  order_number?: string;
  number?: string;
  delivery_forecast?: string;
}

export interface WoodQuotationModuleProps {
  quotes?: QuoteWithDetails[];
  searchTerm?: string;
  onEdit?: (quote: QuoteWithDetails) => void;
  isLoading?: boolean;
  onAdd?: () => void;
}

export interface QuotationTableRow extends QuoteWithDetails {
  selected?: boolean;
}

export interface StatusBadgeConfig {
  label: string;
  variant: 'default' | 'secondary' | 'success' | 'destructive' | 'outline';
}

export interface QuotationAction {
  label: string;
  icon: React.ComponentType<unknown>;
  onClick: () => void | Promise<void>;
  show?: boolean;
  className?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'ghost';
  confirmRequired?: boolean;
}

export interface QuotationModalStates {
  isCreateOpen: boolean;
  isPreviewOpen: boolean;
  isApprovalOpen: boolean;
  isDeleteOpen: boolean;
  isSearchOpen: boolean;
}

export interface QuotationFilters {
  searchTerm: string;
  statusFilter?: QuotationStatus[];
  dateFrom?: string;
  dateTo?: string;
  customerFilter?: string;
}
