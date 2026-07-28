/**
 * Financial Module Types
 * Centralized type definitions for Financeiro module
 */

export interface CashEntryForm {
  type: 'in' | 'out';
  chart_account_id: string;
  cost_center_id: string;
  bank_account_id?: string;
  payment_method_id: string;
  payment_rule_id: string;
  card_brand_id?: string;
  amount: number;
  description?: string;
  date: string;
  payment_date?: string;
  status: string;
  document_number?: string;
  customer_supplier_id?: string;
  installments?: number;
  installment_interval_days?: number;
}

export interface BankAccountForm {
  bank_name: string;
  account_number: string;
  account_type: string;
  initial_balance: number;
  bank_code?: string;
  agency?: string;
}

export interface CashEntry {
  id: string;
  type: 'in' | 'out' | 'receita' | 'despesa';
  chart_account_id?: string | null;
  cost_center_id: string;
  bank_account_id?: string;
  payment_method_id: string;
  amount: number;
  description: string;
  account?: string | null;
  date: string;
  payment_date?: string;
  status: 'pendente' | 'pago' | 'cancelado';
  document_number?: string;
  customer_supplier_id?: string;
  source_ref?: string | null;
}

export interface ChartOfAccount {
  id: string;
  code: string;
  name: string;
  category: string;
  account_type: 'receita' | 'despesa' | 'ativo' | 'passivo';
}

export interface CostCenter {
  id: string;
  code: string;
  name: string;
  description?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  code?: string;
}

export interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_type: 'corrente' | 'poupanca' | 'investimento';
  agency?: string;
  initial_balance: number;
  current_balance: number;
}

export interface PaymentRule {
  id: string;
  name: string;
  installments: number;
  days_interval: number;
}

export interface CardBrand {
  id: string;
  name: string;
  code?: string;
}

export interface PaymentConfig {
  id: string;
  payment_method_id: string;
  payment_rule_id: string;
  card_brand_id?: string;
  interest_rate: number;
  anticipation_rate: number;
  interest_allocation: 'internal' | 'customer';
}

export interface Supplier {
  id: string;
  name: string;
  document?: string;
}

export interface FinancialTotals {
  receitas: number;
  despesas: number;
  saldo: number;
}

export interface FinancialFilters {
  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  reconciliationFilter: 'all' | 'reconciled' | 'unreconciled';
}
