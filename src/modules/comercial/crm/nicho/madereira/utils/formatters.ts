export const formatDealValue = (value?: number): string => {
  if (!value) return 'N/A';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatDealStage = (stage: string): string => {
  const stages: Record<string, string> = {
    prospecting: 'Prospecção',
    qualification: 'Qualificação',
    proposal: 'Proposta',
    negotiation: 'Negociação',
    closed_won: 'Ganho',
    closed_lost: 'Perdido',
  };
  return stages[stage] || stage;
};
