/**
 * Configuração de Settings - Módulo Integrações
 * 
 * Cores e ícones personalizados para identificação visual
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { MessageCircle, Settings, Users } from 'lucide-react';

// Import dos componentes individuais
import { WhatsAppIntegrationConfig } from '../components/whatsapp/WhatsAppIntegrationConfig';
import { UnifiedEvolutionConfig } from '../components/evolution/UnifiedEvolutionConfig';
import { SellerAssignmentManager } from '../components/sellers/SellerAssignmentManager';

export const integracoesSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'whatsapp-integration',
    label: 'WhatsApp Evolution API',
    icon: MessageCircle,
    component: WhatsAppIntegrationConfig, // Componente padrão (primeira opção)
    category: 'Integrações',
    description: 'Configure instâncias WhatsApp, Evolution API e vendedores',
    group: 'modulo',
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    order: 100,
    children: [
      {
        id: 'whatsapp-instances',
        label: 'Instâncias',
        icon: MessageCircle,
        component: WhatsAppIntegrationConfig,
        category: 'Integrações',
        description: 'Gerencie suas instâncias WhatsApp',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 1
      },
      {
        id: 'whatsapp-advanced',
        label: 'Configurações',
        icon: Settings,
        component: UnifiedEvolutionConfig,
        category: 'Integrações',
        description: 'Configurações completas da Evolution API e webhooks',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 2
      },
      {
        id: 'whatsapp-sellers',
        label: 'Vendedores',
        icon: Users,
        component: SellerAssignmentManager,
        category: 'Integrações',
        description: 'Atribua vendedores às instâncias e gerencie permissões',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 3
      }
    ]
  }
];

