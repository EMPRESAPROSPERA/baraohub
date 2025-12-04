/**
 * Utilitários para gerenciamento de stages e status
 * Centraliza toda lógica relacionada a cores, labels e estados
 */

export type StageType = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type StatusType = 'pending' | 'active' | 'completed' | 'cancelled' | 'draft' | 'approved';

// Mapeamento de cores para stages usando tokens do design system
export const STAGE_COLORS = {
  lead: 'border-blue-500',
  qualified: 'border-yellow-500', 
  proposal: 'border-purple-500',
  negotiation: 'border-orange-500',
  won: 'border-green-500',
  lost: 'border-red-500',
  default: 'border-gray-300'
} as const;

// Cores de background para indicadores
export const STAGE_BG_COLORS = {
  lead: 'bg-blue-400',
  qualified: 'bg-yellow-400',
  proposal: 'bg-purple-400', 
  negotiation: 'bg-orange-400',
  won: 'bg-green-400',
  lost: 'bg-red-400',
  default: 'bg-gray-400'
} as const;

// Labels em português para stages
export const STAGE_LABELS = {
  lead: 'Novo Lead',
  qualified: 'Qualificado',
  proposal: 'Proposta',
  negotiation: 'Negociação',
  won: 'Ganho',
  lost: 'Perdido'
} as const;

// Status colors usando tokens semânticos
export const STATUS_COLORS = {
  pending: 'bg-yellow-500 text-white',
  active: 'bg-blue-500 text-white',
  completed: 'bg-green-500 text-white', 
  cancelled: 'bg-red-500 text-white',
  draft: 'bg-gray-500 text-white',
  approved: 'bg-emerald-500 text-white',
  rejected: 'bg-red-600 text-white',
  waiting: 'bg-orange-500 text-white',
  finalizada: 'bg-gray-600 text-white',
  direcionada_crm: 'bg-purple-500 text-white',
  atribuida: 'bg-indigo-500 text-white',
  open: 'bg-green-400 text-white',
  assigned: 'bg-blue-400 text-white'
} as const;

export const getStageColor = (stage: string): string => {
  const normalizedStage = stage?.toLowerCase() as keyof typeof STAGE_COLORS;
  return STAGE_COLORS[normalizedStage] || STAGE_COLORS.default;
};

export const getStatusColor = (stage: string): string => {
  const normalizedStage = stage?.toLowerCase() as keyof typeof STAGE_BG_COLORS;
  return STAGE_BG_COLORS[normalizedStage] || STAGE_BG_COLORS.default;
};

export const getStageLabel = (stage: string): string => {
  const normalizedStage = stage?.toLowerCase() as keyof typeof STAGE_LABELS;
  return STAGE_LABELS[normalizedStage] || stage;
};

export const getStatusColorClass = (status: string): string => {
  const normalizedStatus = status?.toLowerCase().replace(/\s+/g, '_') as keyof typeof STATUS_COLORS;
  return STATUS_COLORS[normalizedStatus] || STATUS_COLORS.pending;
};

// Função para determinar se um stage representa sucesso
export const isSuccessStage = (stage: string): boolean => {
  return ['won', 'ganho', 'completed', 'finalizado'].includes(stage?.toLowerCase());
};

// Função para determinar se um stage representa falha
export const isFailureStage = (stage: string): boolean => {
  return ['lost', 'perdido', 'cancelled', 'cancelado', 'rejected', 'rejeitado'].includes(stage?.toLowerCase());
};

// Função para determinar prioridade baseada no stage
export const getStagePriority = (stage: string): number => {
  const priorities = {
    lead: 1,
    qualified: 2,
    proposal: 3, 
    negotiation: 4,
    won: 5,
    lost: 0
  };
  
  const normalizedStage = stage?.toLowerCase() as keyof typeof priorities;
  return priorities[normalizedStage] || 1;
};


