/**
 * Utilitários para formatação e máscaras de entrada
 * Centraliza todas as formatações de dados usadas no sistema
 */

export const formatCPF = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  return cleaned
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');
};

export const formatCNPJ = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  return cleaned
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');
};

export const formatPhone = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  if (cleaned.length <= 10) {
    return cleaned.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  }
  return cleaned.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
};

export const formatCEP = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  return cleaned.replace(/(\d{5})(\d{0,3})/, '$1-$2');
};

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export const parseCurrency = (value: string): number => {
  const cleaned = value.replace(/[^\d,]/g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
};

export const formatRG = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{0,1})/, '$1.$2.$3-$4');
};

export const formatDate = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  return cleaned.replace(/(\d{2})(\d{2})(\d{0,4})/, '$1/$2/$3');
};

export const parseDate = (dateString: string): string => {
  if (!dateString) return '';
  
  // Se já está no formato YYYY-MM-DD, retorna como está
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }
  
  // Converte DD/MM/AAAA para YYYY-MM-DD
  const cleaned = dateString.replace(/\D/g, '');
  if (cleaned.length === 8) {
    const day = cleaned.substring(0, 2);
    const month = cleaned.substring(2, 4);
    const year = cleaned.substring(4, 8);
    return `${year}-${month}-${day}`;
  }
  
  return '';
};

// Converte string YYYY-MM-DD para Date object
export const stringToDate = (dateString: string): Date | undefined => {
  if (!dateString) return undefined;
  
  // Se está no formato YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    const date = new Date(dateString + 'T00:00:00');
    return isNaN(date.getTime()) ? undefined : date;
  }
  
  return undefined;
};

// Converte Date object para string YYYY-MM-DD
export const dateToString = (date: Date | undefined): string => {
  if (!date) return '';
  
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
};

export const formatDateDisplay = (dateString: string): string => {
  if (!dateString) return '';
  
  // Se está no formato YYYY-MM-DD, converte para DD/MM/AAAA
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  }
  
  return dateString;
};

export const isValidDate = (dateString: string): boolean => {
  if (!dateString) return false;
  
  const cleaned = dateString.replace(/\D/g, '');
  if (cleaned.length !== 8) return false;
  
  const day = parseInt(cleaned.substring(0, 2));
  const month = parseInt(cleaned.substring(2, 4));
  const year = parseInt(cleaned.substring(4, 8));
  
  // Validações básicas
  if (day < 1 || day > 31) return false;
  if (month < 1 || month > 12) return false;
  if (year < 1900 || year > new Date().getFullYear() + 10) return false;
  
  // Verifica se é uma data válida
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && 
         date.getMonth() === month - 1 && 
         date.getDate() === day;
};

// Remove formatação para envio ao servidor
export const removeFormatting = (value: string): string => {
  return value.replace(/\D/g, '');
};

export const formatQuantity = (qty: number, unit?: string): string => {
  if (!unit) return qty.toLocaleString('pt-BR');
  if (['m3', 'm2', 'm'].includes(unit.toLowerCase())) {
    return qty.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }
  return qty.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

// Aplicar máscara baseada no tipo
export const applyMask = (value: string, type: 'cpf' | 'cnpj' | 'phone' | 'cep' | 'rg' | 'date'): string => {
  switch (type) {
    case 'cpf':
      return formatCPF(value);
    case 'cnpj':
      return formatCNPJ(value);
    case 'phone':
      return formatPhone(value);
    case 'cep':
      return formatCEP(value);
    case 'rg':
      return formatRG(value);
    case 'date':
      return formatDate(value);
    default:
      return value;
  }
};