/**
 * Quotation Formatters
 * Centralized formatting utilities for quotation display
 */

import type { QuoteWithDetails, StatusBadgeConfig } from '../types/quotation.types';

/**
 * Get status badge configuration
 * Maps quotation status to display label and variant
 */
export const getStatusBadge = (status: string): StatusBadgeConfig => {
  const statusMap: Record<string, StatusBadgeConfig> = {
    pending: { label: 'Pendente', variant: 'secondary' },
    approved: { label: 'Ganho', variant: 'default' },
    rejected: { label: 'Perdido', variant: 'destructive' },
    sent: { label: 'Enviado', variant: 'outline' },
    encomendar: { label: 'Encomendar', variant: 'destructive' },
    draft: { label: 'Rascunho', variant: 'secondary' },
  };
  return statusMap[status] || statusMap.pending;
};

/**
 * Check if quotation has insufficient stock
 */
export const checkInsufficientStock = (
  quote: QuoteWithDetails,
  allWoodProducts: Array<{ id: string; stock_quantity: number }>
): boolean => {
  const items = quote.quote_items || quote.mod_comercial_orcamentos_itens || [];
  return items.some((item: unknown) => {
    const product = allWoodProducts.find(p => p.id === (item.product_id || item.productId));
    return product && (product.stock_quantity || 0) < (item.quantity || 0);
  });
};

/**
 * Format currency value for display
 */
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

/**
 * Format date for display
 */
export const formatDate = (dateStr: string | Date): string => {
  const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  return new Intl.DateTimeFormat('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
};

/**
 * Format quotation number (display ID)
 */
export const formatQuotationNumber = (quote: QuoteWithDetails): string => {
  return quote.number || quote.id.slice(0, 8);
};

/**
 * Get quotation status label in Portuguese
 */
export const getStatusLabel = (status: string): string => {
  const statusLabels: Record<string, string> = {
    draft: 'Rascunho',
    pending: 'Pendente',
    approved: 'Ganho',
    rejected: 'Perdido',
    sent: 'Enviado',
    encomendar: 'Encomendar',
  };
  return statusLabels[status] || status;
};
