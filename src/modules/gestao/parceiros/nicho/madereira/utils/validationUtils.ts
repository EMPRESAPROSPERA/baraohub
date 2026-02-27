/**
 * Utilitários centralizados para validação
 * Consolida todas as validações de dados usadas no sistema
 */

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhone = (phone: string): boolean => {
  if (!phone) return false;
  
  // Remove todos os caracteres não numéricos
  const cleaned = phone.replace(/\D/g, '');
  
  // Telefone brasileiro deve ter 10 ou 11 dígitos
  return cleaned.length === 10 || cleaned.length === 11;
};

export const validateCPF = (cpf: string): boolean => {
  if (!cpf) return false;
  
  const cleaned = cpf.replace(/\D/g, '');
  
  if (cleaned.length !== 11) return false;
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{10}$/.test(cleaned)) return false;
  
  // Calcula o primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned.charAt(i)) * (10 - i);
  }
  let digit1 = 11 - (sum % 11);
  if (digit1 > 9) digit1 = 0;
  
  // Calcula o segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned.charAt(i)) * (11 - i);
  }
  let digit2 = 11 - (sum % 11);
  if (digit2 > 9) digit2 = 0;
  
  // Verifica se os dígitos calculados conferem com os informados
  return parseInt(cleaned.charAt(9)) === digit1 && parseInt(cleaned.charAt(10)) === digit2;
};

export const validateCNPJ = (cnpj: string): boolean => {
  if (!cnpj) return false;
  
  const cleaned = cnpj.replace(/\D/g, '');
  
  if (cleaned.length !== 14) return false;
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{13}$/.test(cleaned)) return false;
  
  // Calcula o primeiro dígito verificador
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(cleaned.charAt(i)) * weights1[i];
  }
  const digit1 = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  
  // Calcula o segundo dígito verificador
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  sum = 0;
  for (let i = 0; i < 13; i++) {
    sum += parseInt(cleaned.charAt(i)) * weights2[i];
  }
  const digit2 = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  
  // Verifica se os dígitos calculados conferem com os informados
  return parseInt(cleaned.charAt(12)) === digit1 && parseInt(cleaned.charAt(13)) === digit2;
};

export const validateRequired = (value: unknown, fieldName?: string): string | null => {
  if (value === null || value === undefined || value === '') {
    return `${fieldName || 'Campo'} é obrigatório`;
  }
  return null;
};

export const validateMinLength = (value: string, minLength: number, fieldName?: string): string | null => {
  if (value && value.length < minLength) {
    return `${fieldName || 'Campo'} deve ter pelo menos ${minLength} caracteres`;
  }
  return null;
};

export const validateMaxLength = (value: string, maxLength: number, fieldName?: string): string | null => {
  if (value && value.length > maxLength) {
    return `${fieldName || 'Campo'} deve ter no máximo ${maxLength} caracteres`;
  }
  return null;
};

export const validateNumeric = (value: string, fieldName?: string): string | null => {
  if (value && isNaN(Number(value))) {
    return `${fieldName || 'Campo'} deve ser um número válido`;
  }
  return null;
};

export const validatePositiveNumber = (value: number, fieldName?: string): string | null => {
  if (value !== undefined && value < 0) {
    return `${fieldName || 'Campo'} deve ser um número positivo`;
  }
  return null;
};

export const validateDate = (dateString: string, fieldName?: string): string | null => {
  if (dateString && isNaN(new Date(dateString).getTime())) {
    return `${fieldName || 'Campo'} deve ser uma data válida`;
  }
  return null;
};

export const validateUrl = (url: string, fieldName?: string): string | null => {
  if (!url) return null;
  
  try {
    new URL(url);
    return null;
  } catch {
    return `${fieldName || 'Campo'} deve ser uma URL válida`;
  }
};

// Função para combinar múltiplas validações
export const combineValidations = (...validators: Array<() => string | null>): string | null => {
  for (const validator of validators) {
    const error = validator();
    if (error) return error;
  }
  return null;
};

// Função para validar um objeto completo
export const validateObject = <T extends Record<string, unknown>>(
  data: T, 
  rules: Partial<Record<keyof T, Array<(value: unknown) => string | null>>>
): Partial<Record<keyof T, string>> => {
  const errors: Partial<Record<keyof T, string>> = {};
  
  for (const field in rules) {
    const fieldRules = rules[field];
    if (fieldRules) {
      for (const rule of fieldRules) {
        const error = rule(data[field]);
        if (error) {
          errors[field] = error;
          break; // Para na primeira validação que falhar
        }
      }
    }
  }
  
  return errors;
};