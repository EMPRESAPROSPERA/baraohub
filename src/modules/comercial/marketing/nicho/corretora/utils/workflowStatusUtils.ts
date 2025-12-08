/**
 * Utilitários para status de workflow de criativos
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { WorkflowStatus } from '../types/creative';

export interface WorkflowStatusConfig {
  label: string;
  color: string;
  icon?: string;
}

export const getWorkflowStatusConfig = (status: WorkflowStatus): WorkflowStatusConfig => {
  const configs: Record<WorkflowStatus, WorkflowStatusConfig> = {
    planejamento: {
      label: 'Planejamento',
      color: '#6B7280', // gray
    },
    pronto_para_desenvolvimento: {
      label: 'Pronto para Desenvolvimento',
      color: '#3B82F6', // blue
    },
    em_desenvolvimento: {
      label: 'Em Desenvolvimento',
      color: '#F59E0B', // amber
    },
    pronto_para_aprovacao: {
      label: 'Pronto para Aprovação',
      color: '#8B5CF6', // purple
    },
    aprovado_marketing: {
      label: 'Aprovado Marketing',
      color: '#10B981', // green
    },
    publicado: {
      label: 'Publicado',
      color: '#059669', // emerald
    },
  };

  return configs[status] || configs.planejamento;
};

