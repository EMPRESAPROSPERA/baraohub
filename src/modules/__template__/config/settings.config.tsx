/**
 * Configuração de Settings - Módulo Template
 * 
 * Define as páginas de configuração que aparecem em /dynamic-settings
 */

import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { Settings, Database, Users } from 'lucide-react';

/**
 * Lazy loading dos componentes de settings
 * IMPORTANTE: Use lazy() para otimizar bundle
 */
const TemplateSettings = lazy(() =>
  import('../settings/components/TemplateSettings').then(m => ({
    default: m.TemplateSettings
  }))
);

export const templateSettingsConfig: SettingsPageConfig[] = [
  /**
   * Exemplo 1: Settings básica
   */
  {
    id: 'template-general',
    label: 'Configurações Gerais',
    icon: Settings,
    component: TemplateSettings,
    
    /**
     * IMPORTANTE: category agrupa visualmente na página
     * Use o nome do seu módulo para agrupar suas configs
     */
    category: 'Template',
    
    /**
     * Badge opcional (versão, status, etc)
     */
    badge: 'v1.0',
    
    /**
     * Descrição aparece no card da setting
     */
    description: 'Configurações gerais do módulo template',
    
    /**
     * Função de visibilidade
     * Retorna true/false baseado em permissões
     */
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    
    /**
     * Ordem dentro da categoria
     * Menor = aparece primeiro
     */
    order: 10
  },
  
  /**
   * Exemplo 2: Settings de banco de dados
   */
  {
    id: 'template-database',
    label: 'Banco de Dados',
    icon: Database,
    component: TemplateSettings, // Mesmo componente ou outro
    category: 'Template',
    description: 'Configurações de conexão com banco de dados',
    show: (permissions) => permissions?.is_admin === true,
    order: 20
  },
  
  /**
   * Exemplo 3: Settings com permissões customizadas
   */
  {
    id: 'template-users',
    label: 'Usuários',
    icon: Users,
    component: TemplateSettings,
    category: 'Template',
    badge: 'Admin',
    description: 'Gerenciar usuários do template',
    
    /**
     * Lógica customizada de permissão
     */
    show: (permissions) => {
      // Exemplo: Apenas admin OU role específico
      return permissions?.is_admin === true || 
             permissions?.role === 'template_manager';
    },
    
    order: 30
  }
];

/**
 * Se seu módulo não tem settings:
 * export const seuModuloSettingsConfig: SettingsPageConfig[] = [];
 * 
 * DICA: Mesmo sem settings, o módulo ainda pode ter menu items e componentes
 */



