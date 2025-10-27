/**
 * Configuração de Database do Módulo Disparo
 * 
 * Define as migrations e tabelas de Disparo de forma auto-contida.
 * Este arquivo é descoberto automaticamente pelo sistema de instalação.
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';

// Importar SQL files como texto
import MIGRATION_001 from './migrations/001_disparo_schema.sql?raw';
import MIGRATION_002 from './migrations/002_disparo_rls.sql?raw';

export const disparoDatabaseConfig: DatabaseConfig = {
  hasMigrations: true,
  requiresCore: true,
  description: 'Disparo - Gestão de campanhas de disparo em massa via WhatsApp e histórico de envios',
  
  tables: [
    'mass_campaigns',
    'campaign_dispatches_history'
  ],
  
  migrations: [
    {
      id: '001',
      name: 'Disparo Schema',
      description: 'Criação de tabelas: mass_campaigns, campaign_dispatches_history',
      sqlContent: MIGRATION_001,
      category: 'schema'
    },
    {
      id: '002',
      name: 'Disparo Security',
      description: 'Row Level Security policies para controle de acesso',
      sqlContent: MIGRATION_002,
      category: 'security',
      dependencies: ['001']
    }
  ]
};



