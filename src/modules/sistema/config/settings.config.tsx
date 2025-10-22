/**
 * Configuração de Settings - Módulo Sistema
 * 
 * Define cores e ícones personalizados para identificação visual
 */

import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { Database, Shield, Settings, Cog } from 'lucide-react';

// Lazy load dos componentes
const SupabaseSettings = lazy(() =>
  import('../settings/components/SupabaseSettings').then(m => ({
    default: m.SupabaseSettings
  }))
);

const UserPermissionsSettings = lazy(() =>
  import('@/core/users/pages/UserPermissionsPage').then(m => ({
    default: m.default
  }))
);

/**
 * Cores personalizadas do módulo Sistema
 * Cinza - representa configurações base/sistema
 */
const SISTEMA_COLORS = {
  badge: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  icon: 'bg-gray-50 dark:bg-gray-950',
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
    show: (permissions) => {
      return permissions?.role === 'admin' || permissions?.role === 'superadmin';
    },
    order: 10,
    
    // Metadados de origem - NOVO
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
    id: 'sistema-permissoes',
    label: 'Permissões de Usuário',
    icon: Shield,
    component: UserPermissionsSettings,
    category: 'Sistema',
    badge: 'Admin',
    description: 'Gerenciar permissões e níveis de acesso dos usuários',
    show: (permissions) => {
      return permissions?.role === 'admin' || permissions?.role === 'superadmin';
    },
    order: 11,
    
    // Metadados de origem - NOVO
    source: {
      type: 'module',
      name: 'sistema',
      portable: false,
      description: 'Sistema de permissões e controle de acesso',
      colors: SISTEMA_COLORS,
      sourceIcon: Cog
    }
  }
];

