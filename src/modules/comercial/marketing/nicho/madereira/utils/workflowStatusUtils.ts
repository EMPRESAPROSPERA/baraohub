
import { 
  FileText, 
  Edit, 
  Palette, 
  Eye, 
  CheckCircle, 
  Rocket,
  LucideIcon
} from 'lucide-react';

export type WorkflowStatus = 'planejamento' | 'pronto_para_desenvolvimento' | 'em_desenvolvimento' | 'pronto_para_aprovacao' | 'aprovado_marketing' | 'publicado';

export interface StatusConfig {
  label: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
  variant: 'default' | 'secondary' | 'outline' | 'destructive';
}

export const getWorkflowStatusConfig = (status: WorkflowStatus): StatusConfig => {
  const configs: Record<WorkflowStatus, StatusConfig> = {
    planejamento: {
      label: 'Planejamento',
      icon: FileText,
      color: 'text-slate-600',
      bgColor: 'bg-slate-100',
      variant: 'secondary'
    },
    pronto_para_desenvolvimento: {
      label: 'Pronto para Desenvolvimento',
      icon: Edit,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      variant: 'secondary'
    },
    em_desenvolvimento: {
      label: 'Em Desenvolvimento',
      icon: Palette,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      variant: 'secondary'
    },
    pronto_para_aprovacao: {
      label: 'Pronto para Aprovação',
      icon: Eye,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      variant: 'secondary'
    },
    aprovado_marketing: {
      label: 'Aprovado Marketing',
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      variant: 'default'
    },
    publicado: {
      label: 'Publicado',
      icon: Rocket,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      variant: 'default'
    }
  };

  return configs[status] || configs.planejamento;
};

export const getWorkflowStatusOrder = (): WorkflowStatus[] => {
  return ['planejamento', 'pronto_para_desenvolvimento', 'em_desenvolvimento', 'pronto_para_aprovacao', 'aprovado_marketing', 'publicado'];
};

export const canTransitionTo = (
  currentStatus: WorkflowStatus, 
  targetStatus: WorkflowStatus,
  userRole?: string
): boolean => {
  const statusOrder = getWorkflowStatusOrder();
  const currentIndex = statusOrder.indexOf(currentStatus);
  const targetIndex = statusOrder.indexOf(targetStatus);
  
  // Não pode retroceder no workflow
  if (targetIndex < currentIndex) return false;
  
  // Validações de role específicas
  if (targetStatus === 'pronto_para_desenvolvimento' && userRole !== 'redator') return false;
  if (targetStatus === 'em_desenvolvimento' && userRole !== 'designer') return false;
  if (targetStatus === 'pronto_para_aprovacao' && userRole !== 'designer') return false;
  if (targetStatus === 'aprovado_marketing' && userRole !== 'gestor') return false;
  if (targetStatus === 'publicado' && userRole !== 'gestor') return false;
  
  return true;
};
