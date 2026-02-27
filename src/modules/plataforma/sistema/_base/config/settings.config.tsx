/**
 * Configuração de Settings - Módulo Sistema
 * 
 * Define cores e ícones personalizados para identificação visual
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Cog, Database, Key, Sparkles, Webhook } from 'lucide-react';

// Import direto dos componentes (teste sem lazy loading)
import { SupabaseSettings } from '../settings/components/SupabaseSettings';
import ApiKeysPage from '@/core/modules/users/pages/ApiKeysPage';
import { OpenAISettings } from '../settings/components/OpenAISettings';
import { N8nWebhookPayloadConfig } from '../settings/components/N8nWebhookPayloadConfig';

const ApiKeysSettings = ApiKeysPage;

/**
 * Cores personalizadas do módulo Sistema
 * Cinza - representa configurações base/sistema
 */
const SISTEMA_COLORS = {
  badge: 'bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground dark:bg-gray-900 dark:text-gray-200',
  icon: 'bg-muted/30 dark:bg-muted/20 dark:bg-gray-950',
  border: 'border-gray-500'
};

export const sistemaSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'sistema-supabase',
    label: 'Supabase Database',
    icon: Database,
    component: SupabaseSettings,
    category: 'Sistema',
    description: 'Configurações de conexão com o banco de dados Supabase',
    group: 'core', // ✅ Configuração do CORE
    show: (permissions) => {
      return permissions?.role === 'admin' || permissions?.role === 'superadmin';
    },
    order: 1, // Core aparece primeiro
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'sistema',
      portable: false,
      description: 'Configurações específicas de banco de dados deste projeto',
      colors: SISTEMA_COLORS,
      sourceIcon: Cog
    }
  },
  {
    id: 'sistema-api-keys',
    label: 'Chaves de API',
    icon: Key,
    component: ApiKeysSettings,
    category: 'Sistema',
    description: 'Gerenciar chaves de API e tokens de acesso',
    group: 'core', // ✅ Configuração do CORE
    show: (permissions) => {
      return permissions?.role === 'admin' || permissions?.role === 'superadmin';
    },
    order: 2, // Core aparece primeiro
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'sistema',
      portable: false,
      description: 'Gerenciamento de chaves de autenticação e API tokens',
      colors: SISTEMA_COLORS,
      sourceIcon: Cog
    }
  },
  {
    id: 'sistema-openai',
    label: 'IA e Automação',
    icon: Sparkles,
    component: OpenAISettings,
    category: 'Sistema',
    description: 'Configure OpenAI para IA conversacional e automações',
    group: 'core', // ✅ Configuração do CORE
    show: (permissions) => {
      return permissions?.role === 'admin' || permissions?.role === 'superadmin';
    },
    order: 3, // Após Chaves de API
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'sistema',
      portable: false,
      description: 'Inteligência artificial compartilhada por todos os módulos',
      colors: SISTEMA_COLORS,
      sourceIcon: Cog
    }
  },
  {
    id: 'sistema-n8n-payloads',
    label: 'Payloads N8N',
    icon: Webhook,
    component: N8nWebhookPayloadConfig,
    category: 'Sistema',
    description: 'Configure dinamicamente os payloads enviados aos webhooks do N8N',
    group: 'core', // ✅ Configuração do CORE
    show: (permissions) => {
      // Apenas Super Admin
      return permissions?.isSuperAdmin === true;
    },
    order: 4, // Após IA e Automação
    
    // Metadados de origem
    source: {
      type: 'module',
      name: 'sistema',
      portable: false,
      description: 'Configuração avançada de payloads para integração com N8N',
      colors: SISTEMA_COLORS,
      sourceIcon: Cog
    }
  }
];

