/**
 * Configuração de Menu - Módulo de Atendimento
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { MessageCircle } from 'lucide-react';

export const atendimentoMenuConfig: MenuItemConfig[] = [
  {
    id: 'atendimento-live',
    label: 'Atendimento Live',
    path: '/comercial/atendimento-live',
    icon: MessageCircle,
    description: 'Atendimento em tempo real via WhatsApp',
    show: (permissions) => {
      // Mostrar para usuários que podem acessar CRM e não são marketing ou parceiro
      const canAccessCRM = permissions?.can_access_crm === true;
      const isMarketingOnly = permissions?.role === 'marketing';
      const isPartnerOnly = permissions?.role === 'parceiro';
      return canAccessCRM && !isMarketingOnly && !isPartnerOnly;
    },
    order: 10
  }
];


