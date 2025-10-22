/**
 * Configuração de Settings - Módulo de Atendimento
 * 
 * Define as páginas de configuração que este módulo contribui
 * Cores e ícones personalizados para identificação visual
 */

import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { MessageCircle, Webhook, Headphones } from 'lucide-react';

// Lazy load dos componentes de settings
const EvolutionAPISettings = lazy(() => 
  import('../settings/components/EvolutionAPISettings').then(m => ({ 
    default: m.EvolutionAPISettings 
  }))
);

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
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    order: 20,
    
    // Metadados de origem - NOVO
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
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    order: 21,
    
    // Metadados de origem - NOVO
    source: {
      type: 'module',
      name: 'atendimento',
      portable: false,
      description: 'Gerenciamento de instâncias WhatsApp do Evolution API',
      colors: ATENDIMENTO_COLORS,
      sourceIcon: Headphones
    }
  }
];

