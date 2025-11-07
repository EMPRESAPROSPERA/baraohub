/**
 * Configuração Principal do Módulo de Atendimento
 * 
 * Este arquivo define todas as configurações do módulo de atendimento,
 * incluindo menus, settings, permissões e metadata.
 */

import { ModuleConfig } from '@/core/systems/module-loader';
import { atendimentoMenuConfig } from './menu.config';
import { atendimentoSettingsConfig } from './settings.config';

export const atendimentoModuleConfig: ModuleConfig = {
  id: 'atendimento',
  name: 'Atendimento',
  version: '1.0.0',
  description: 'Módulo de atendimento ao cliente via WhatsApp e outros canais',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'crm',
  area: 'comercial',
  
  // Itens de menu que este módulo contribui
  // Menu está integrado ao módulo Comercial para melhor organização
  menu: [],
  
  // Páginas de configuração que este módulo contribui
  settings: atendimentoSettingsConfig,
  
  // Permissões necessárias para acessar este módulo
  permissions: ['crm'],
  
  // Ordem de carregamento
  order: 10,
  
  // Módulo está ativo
  enabled: true
};

export default atendimentoModuleConfig;


