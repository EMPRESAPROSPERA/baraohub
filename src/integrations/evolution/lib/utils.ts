import type { WhatsAppMessage } from '../types';

/**
 * WhatsApp number formatting and validation utilities
 */

/**
 * Format WhatsApp number by removing non-digits
 */
export const formatWhatsAppNumber = (number: string): string => {
  return number.replace(/\D/g, '');
};

/**
 * Check if number is valid Brazilian WhatsApp format
 * Brazilian numbers: 55 + 2 digits (area code) + 8-9 digits (phone)
 */
export const isValidBrazilianNumber = (number: string): boolean => {
  const cleanNumber = formatWhatsAppNumber(number);
  return /^55\d{10,11}$/.test(cleanNumber);
};

/**
 * Add country code if missing (defaults to Brazil +55)
 */
export const addCountryCode = (number: string, countryCode = '55'): string => {
  const cleanNumber = formatWhatsAppNumber(number);
  
  // If already has country code, return as is
  if (cleanNumber.startsWith(countryCode)) {
    return cleanNumber;
  }
  
  // Add country code
  return `${countryCode}${cleanNumber}`;
};

/**
 * Format number for display (with formatting)
 */
export const formatNumberForDisplay = (number: string): string => {
  const cleanNumber = formatWhatsAppNumber(number);
  
  if (cleanNumber.length === 13 && cleanNumber.startsWith('55')) {
    // Brazilian format: +55 (XX) XXXXX-XXXX
    const country = cleanNumber.slice(0, 2);
    const area = cleanNumber.slice(2, 4);
    const first = cleanNumber.slice(4, 9);
    const second = cleanNumber.slice(9);
    return `+${country} (${area}) ${first}-${second}`;
  }
  
  return cleanNumber;
};

/**
 * Validate WhatsApp message format
 */
export const validateMessage = (message: WhatsAppMessage): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!message.number || message.number.trim().length === 0) {
    errors.push('Número é obrigatório');
  } else if (!isValidBrazilianNumber(message.number)) {
    errors.push('Número deve estar no formato brasileiro válido');
  }
  
  if (!message.text || message.text.trim().length === 0) {
    errors.push('Texto da mensagem é obrigatório');
  } else if (message.text.length > 4096) {
    errors.push('Texto da mensagem deve ter no máximo 4096 caracteres');
  }
  
  if (message.delay !== undefined && (message.delay < 0 || message.delay > 60000)) {
    errors.push('Delay deve estar entre 0 e 60000ms');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Generate unique message ID
 */
export const generateMessageId = (): string => {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Parse webhook URL to extract base URL
 */
export const parseWebhookUrl = (url: string): { baseUrl: string; isValid: boolean } => {
  try {
    const parsed = new URL(url);
    return {
      baseUrl: `${parsed.protocol}//${parsed.host}`,
      isValid: true
    };
  } catch {
    return {
      baseUrl: '',
      isValid: false
    };
  }
};
