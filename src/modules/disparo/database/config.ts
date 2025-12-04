/**
 * Configuração de Database do Módulo Disparo
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';

export const disparoDatabaseConfig: DatabaseConfig = {
  hasMigrations: false,
  requiresCore: true,
  description: 'Disparo em Massa - Campanhas de WhatsApp',
  tables: [],
  migrations: []
};
