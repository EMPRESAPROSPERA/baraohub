/**
 * Quotation Validation
 * Centralized validation logic for quotations
 */

import type { QuoteWithDetails } from '../types/quotation.types';

/**
 * Validate a complete quotation
 */
export const validateQuotation = (quote: Partial<QuoteWithDetails>): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];

  // Validate customer
  if (!quote.customer_name || quote.customer_name.trim() === '') {
    errors.push('Nome do cliente é obrigatório');
  }

  // Validate items
  if (!validateItems(quote)) {
    errors.push('Adicione pelo menos um item à cotação');
  }

  // Validate total
  if (!quote.total || quote.total <= 0) {
    errors.push('O total deve ser maior que zero');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate quotation items
 */
export const validateItems = (quote: Partial<QuoteWithDetails>): boolean => {
  const items = quote.quote_items || quote.mod_comercial_orcamentos_itens || [];
  return Array.isArray(items) && items.length > 0;
};

/**
 * Validate customer data
 */
export const validateCustomer = (customer: unknown): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];

  if (!customer.name || customer.name.trim() === '') {
    errors.push('Nome do cliente é obrigatório');
  }

  if (customer.email && !isValidEmail(customer.email)) {
    errors.push('Email inválido');
  }

  if (customer.phone && !isValidPhone(customer.phone)) {
    errors.push('Telefone inválido');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone format (Brazilian)
 */
export const isValidPhone = (phone: string): boolean => {
  // Basic validation - accepts (XX) XXXXX-XXXX or similar variations
  const phoneRegex = /^(\+?55)?[\s-]?(\d{2})[\s-]?\d{4,5}[\s-]?\d{4}$/;
  return phoneRegex.test(phone.replace(/\D/g, ''));
};

/**
 * Validate quotation status transition
 * Ensures only valid status changes are allowed
 */
export const isValidStatusTransition = (currentStatus: string, newStatus: string): boolean => {
  const validTransitions: Record<string, string[]> = {
    draft: ['pending', 'rejected'],
    pending: ['approved', 'rejected', 'sent'],
    sent: ['approved', 'rejected'],
    approved: [], // Terminal state
    rejected: [], // Terminal state
  };

  return validTransitions[currentStatus]?.includes(newStatus) ?? false;
};

/**
 * Check if quotation can be edited
 */
export const canEditQuotation = (status: string): boolean => {
  return status === 'draft' || status === 'pending';
};

/**
 * Check if quotation can be deleted
 */
export const canDeleteQuotation = (status: string): boolean => {
  return status === 'draft' || status === 'pending' || status === 'rejected';
};

/**
 * Check if quotation can be approved
 */
export const canApproveQuotation = (status: string): boolean => {
  return status !== 'approved' && status !== 'rejected';
};
