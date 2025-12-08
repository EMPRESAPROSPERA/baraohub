/**
 * Configuração de Settings - Módulo Integrações
 * 
 * Cores e ícones personalizados para identificação visual
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { MessageCircle, Settings, Users, Zap } from 'lucide-react';

// Import dos componentes individuais
import { WhatsAppIntegrationConfig } from '../components/whatsapp/WhatsAppIntegrationConfig';
import { UnifiedEvolutionConfig } from '../components/evolution/UnifiedEvolutionConfig';
import { SellerAssignmentManager } from '../components/sellers/SellerAssignmentManager';
// import { EvolutionN8nSetup } from '@/modules/plataforma/atendimento/_base/components/evolution-setup'; // Módulo isolado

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
      },
      /* Setup desabilitado - módulo atendimento isolado
      {
        id: 'whatsapp-setup',
        label: 'Setup',
        icon: Zap,
        component: EvolutionN8nSetup,
        category: 'Integrações',
        description: 'Setup automatizado de instâncias via N8N (requer webhook configurado)',
        group: 'modulo',
        show: async (permissions) => {
          // Verifica se o usuário tem permissão
          if (permissions?.role !== 'admin' && permissions?.role !== 'superadmin') return false;
          
          // Verifica se o webhook N8N está configurado
          const { supabase } = await import('@/integrations/supabase/client');
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return false;
          
          const { data: profile } = await supabase
            .from('core_profiles')
            .select('company_id')
            .eq('user_id', user.id)
            .maybeSingle();
          
          if (!profile?.company_id) return false;
          
          const { data: n8nConfig } = await supabase
            .from('integration_configs')
            .select('*')
            .eq('company_id', profile.company_id)
            .eq('integration_type', 'n8n_webhook')
            .maybeSingle();
          
          // Só mostra se o webhook N8N estiver configurado
          return !!n8nConfig?.config_data?.webhookUrl;
        },
        order: 4
      }
      */
    ]
  }
];

