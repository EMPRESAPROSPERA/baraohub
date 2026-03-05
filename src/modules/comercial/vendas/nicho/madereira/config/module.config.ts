/**
 * Module configuration for Vendas - Madereira
 */

import { ModuleConfig } from '@/core/systems/module-loader';

export const vendasModuleConfig: ModuleConfig = {
  id: 'vendas',
  name: 'Vendas',
  description: 'Gerenciamento de vendas para o segmento madereira',
  version: '1.0.0',
  system: 'comercial',
  area: 'vendas',
  routes: [],
  enabled: true,
};

export default vendasModuleConfig;
