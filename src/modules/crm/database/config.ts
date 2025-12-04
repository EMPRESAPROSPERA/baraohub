/**
 * Configuração de Database do Módulo CRM
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';

export const crmDatabaseConfig: DatabaseConfig = {
  hasMigrations: false,
  requiresCore: true,
  description: 'CRM - Gestão de relacionamento com clientes',
  tables: [],
  migrations: []
};
