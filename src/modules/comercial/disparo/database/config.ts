/**
 * Configuração de Database do Módulo Disparo
 * 
 * Define as migrations e tabelas de Disparo de forma auto-contida.
 * Este arquivo é descoberto automaticamente pelo sistema de instalação.
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { getTableNames, type ModuleNamingConfig } from '@/core/systems/database/helpers/tableNaming';

// Importar SQL files como texto
import MIGRATION_001 from './migrations/001_disparo_schema.sql?raw';
import MIGRATION_002 from './migrations/002_disparo_rls.sql?raw';
import MIGRATION_004 from './migrations/004_disparo_rls_with_scopes.sql?raw';

// ✅ Configuração de nomenclatura do módulo
const DISPARO_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'disparo'
};

export const disparoDatabaseConfig: DatabaseConfig = {
  hasMigrations: true,
  requiresCore: true,
  description: 'Disparo - Gestão de campanhas de disparo em massa via WhatsApp e histórico de envios',
  
  // ✅ Tabelas com prefixo mod_comercial_disparo_
  tables: getTableNames(DISPARO_CONFIG, [
    'mass_campaigns',
    'campaign_dispatches_history'
  ]),
  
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
    },
    {
      id: '004',
      name: 'Disparo RLS com Scopes',
      description: '✅ Multi-Tenancy: RLS policies com suporte a scopes flexíveis (global/empresa/grupo)',
      sqlContent: MIGRATION_004,
      category: 'security',
      dependencies: ['001', '002']
    }
  ]
};



