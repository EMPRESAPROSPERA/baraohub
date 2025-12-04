/**
 * Helpers para status e categorias
 */

export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'assigned':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'closed':
      return 'bg-gray-100 text-gray-800 border-gray-300';
    default:
      return 'bg-blue-100 text-blue-800 border-blue-300';
  }
};

export const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'assigned':
      return 'Em Atendimento';
    case 'pending':
      return 'Aguardando';
    case 'closed':
      return 'Fechado';
    default:
      return status || 'Aguardando';
  }
};

export const getCategoryColor = (category: string): string => {
  switch (category) {
    case 'crm':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'pos_venda':
      return 'bg-purple-100 text-purple-800 border-purple-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

export const getCategoryLabel = (category: string): string => {
  switch (category) {
    case 'crm':
      return 'CRM';
    case 'pos_venda':
      return 'Pós-Venda';
    default:
      return 'Atendimento';
  }
};

export const getLeadCategoryColor = (category: string): string => {
  switch (category) {
    case 'imovel':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'automovel':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'seguros':
      return 'bg-purple-100 text-purple-800 border-purple-300';
    case 'plano_saude':
      return 'bg-pink-100 text-pink-800 border-pink-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

export const getLeadCategoryLabel = (category: string): string => {
  switch (category) {
    case 'imovel':
      return 'Imóvel';
    case 'automovel':
      return 'Automóvel';
    case 'seguros':
      return 'Seguros';
    case 'plano_saude':
      return 'Plano de Saúde';
    default:
      return '-';
  }
};

