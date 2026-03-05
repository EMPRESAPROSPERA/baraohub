/**
 * Formatters para UnifiedClientDetailsModal
 */

export const formatCurrency = (value: number | undefined): string => {
  if (value === undefined || value === null) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export const formatDate = (date: string | undefined): string => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('pt-BR');
};

export const formatDateTime = (date: string | undefined): string => {
  if (!date) return '-';
  return new Date(date).toLocaleString('pt-BR');
};

export const formatPhone = (phone: string | undefined): string => {
  if (!phone) return '-';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  }
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
};

export const getStatusColor = (status: string | undefined): string => {
  switch (status?.toLowerCase()) {
    case 'ganho':
    case 'won':
    case 'approved':
      return 'text-green-600 bg-green-100';
    case 'perdido':
    case 'lost':
    case 'rejected':
      return 'text-red-600 bg-red-100';
    case 'pendente':
    case 'pending':
    case 'draft':
      return 'text-yellow-600 bg-yellow-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
};
