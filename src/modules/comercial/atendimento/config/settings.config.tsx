/**
 * Configuração de Settings - Módulo de Atendimento
 * 
 * Define as páginas de configuração que este módulo contribui
 * Cores e ícones personalizados para identificação visual
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { MessageCircle, Webhook, Headphones, MessageSquare } from 'lucide-react';

// Import direto dos componentes (teste sem lazy loading)
import { EvolutionAPISettings } from '../settings/components/EvolutionAPISettings';
import { CommunicationIntegrationsSettings } from '../settings/components/CommunicationIntegrationsSettings';

/**
 * Cores personalizadas do módulo Atendimento
 * Verde - representa customer service e comunicação
 */
const ATENDIMENTO_COLORS = {
  badge: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  icon: 'bg-green-50 dark:bg-green-950',
  border: 'border-green-500'
};

export const atendimentoSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'atendimento-evolution-api',
    label: 'Evolution API',
    icon: Webhook,
    component: EvolutionAPISettings,
    category: 'Atendimento',
    badge: 'v2.0',
    description: 'Configurações da integração com Evolution API para WhatsApp',
    group: 'modulo', // ✅ Configuração de MÓDULO
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    order: 140, // Módulos aparecem depois do core
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'atendimento',
      portable: false,
      description: 'Configurações de integração WhatsApp específicas deste projeto',
      colors: ATENDIMENTO_COLORS,
      sourceIcon: Headphones
    }
  },
  {
    id: 'atendimento-whatsapp',
    label: 'Instâncias WhatsApp',
    icon: MessageCircle,
    component: EvolutionAPISettings, // Temporário - criar componente específico depois
    category: 'Atendimento',
    description: 'Gerenciar e configurar instâncias do WhatsApp',
    group: 'modulo', // ✅ Configuração de MÓDULO
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    order: 150, // Módulos aparecem depois do core
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'atendimento',
      portable: false,
      description: 'Gerenciamento de instâncias WhatsApp do Evolution API',
      colors: ATENDIMENTO_COLORS,
      sourceIcon: Headphones
    }
  },
  {
    id: 'atendimento-communication-apis',
    label: 'APIs de Comunicação',
    icon: MessageSquare,
    component: CommunicationIntegrationsSettings,
    category: 'Atendimento',
    description: 'Evolution API e WhatsApp Bot para atendimento',
    group: 'modulo', // ✅ Configuração de MÓDULO
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    order: 145, // Antes de Instâncias WhatsApp
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'atendimento',
      portable: false,
      description: 'APIs de comunicação para WhatsApp e automações',
      colors: ATENDIMENTO_COLORS,
      sourceIcon: Headphones
    }
  }
];

