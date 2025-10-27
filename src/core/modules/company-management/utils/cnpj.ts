/**
 * Utilitários para validação e formatação de CNPJ
 */

/**
 * Formata CNPJ no padrão XX.XXX.XXX/XXXX-XX
 */
export function formatCNPJ(value: string): string {
  const numbers = value.replace(/\D/g, '');
  
  if (numbers.length === 0) return '';
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 5) return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
  if (numbers.length <= 8) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
  if (numbers.length <= 12) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
  
  return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`;
}

/**
 * Remove formatação do CNPJ (apenas números)
 */
export function unformatCNPJ(cnpj: string): string {
  return cnpj.replace(/\D/g, '');
}

/**
 * Valida CNPJ segundo o algoritmo oficial
 */
export function validateCNPJ(cnpj: string): boolean {
  const numbers = unformatCNPJ(cnpj);
  
  // CNPJ deve ter 14 dígitos
  if (numbers.length !== 14) return false;
  
  // Rejeita CNPJs com todos os dígitos iguais
  if (/^(\d)\1{13}$/.test(numbers)) return false;
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  let weight = 5;
  
  for (let i = 0; i < 12; i++) {
    sum += parseInt(numbers.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  let digit = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  
  if (digit !== parseInt(numbers.charAt(12))) return false;
  
  // Validação do segundo dígito verificador
  sum = 0;
  weight = 6;
  
  for (let i = 0; i < 13; i++) {
    sum += parseInt(numbers.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  digit = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  
  return digit === parseInt(numbers.charAt(13));
}

/**
 * Retorna mensagem de erro se CNPJ for inválido
 */
export function getCNPJError(cnpj: string): string | null {
  if (!cnpj || cnpj.trim() === '') {
    return null; // CNPJ vazio é permitido (campo opcional)
  }
  
  const numbers = unformatCNPJ(cnpj);
  
  if (numbers.length !== 14) {
    return 'CNPJ deve ter 14 dígitos';
  }
  
  if (!validateCNPJ(cnpj)) {
    return 'CNPJ inválido';
  }
  
  return null;
}

