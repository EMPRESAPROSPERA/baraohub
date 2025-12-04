/**
 * Utilitários de formatação para LeadDetailsPanel
 */

export const getLeadId = (clientName?: string, conversationId?: string): string => {
  const nameMatch = clientName?.match(/Lead #(\d+)/);
  if (nameMatch) return nameMatch[1];
  return conversationId?.toString().slice(-6) || 'N/A';
};

export const getDisplayName = (clientName?: string): string => {
  if (!clientName) return 'Nome não informado';
  
  // Se não contém "Lead #", verifica se é um número de telefone
  if (!clientName.includes('Lead #')) {
    // Verifica se é um número (apenas dígitos)
    const onlyDigits = clientName.replace(/\D/g, '');
    if (onlyDigits.length >= 10 && onlyDigits === clientName) {
      // É um número de telefone, formata
      return formatPhone(clientName);
    }
    return clientName;
  }
  
  const nameParts = clientName.split(' ');
  if (nameParts.length > 2) {
    return nameParts.slice(2).join(' ') || 'Nome não informado';
  }
  
  return clientName;
};

export const formatPhone = (phone: string): string => {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  
  // Formato brasileiro com DDD: (00) X0000-0000
  if (cleaned.length === 13 && cleaned.startsWith('55')) {
    // Remove o 55 do país
    const withoutCountry = cleaned.slice(2);
    return `(${withoutCountry.slice(0,2)}) ${withoutCountry.slice(2,7)}-${withoutCountry.slice(7)}`;
  }
  
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0,2)}) ${cleaned.slice(2,7)}-${cleaned.slice(7)}`;
  }
  
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0,2)}) ${cleaned.slice(2,6)}-${cleaned.slice(6)}`;
  }
  
  return phone;
};

export const formatDate = (date: string | Date): string => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatCurrency = (value?: string | number): string => {
  if (!value) return '-';
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  return `R$ ${numValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
};

