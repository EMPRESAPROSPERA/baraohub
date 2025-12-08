/**
 * Utilitários para estágios do funil
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

export const getStageColor = (stage: string): string => {
  const colorMap: { [key: string]: string } = {
    'Lead': '#3B82F6',
    'ATENDIMENTO': '#10B981', 
    'PROPOSTA': '#8B5CF6',
    'NEGOCIACAO/FOLLOWUP': '#F59E0B',
    'GANHO': '#10B981',
    'PERDIDO': '#EF4444'
  };
  return colorMap[stage] || '#6B7280';
};

export const getStageLabel = (stage: string): string => {
  return stage || 'Sem estágio';
};

