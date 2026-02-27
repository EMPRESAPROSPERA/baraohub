/**
 * Configuração de Database do Módulo Vendas
 * 
 * Define as migrations e tabelas de Vendas de forma auto-contida.
 * Este arquivo é descoberto automaticamente pelo sistema de instalação.
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { type ModuleNamingConfig, getTableNames } from '@/core/systems/database/helpers/tableNaming';

// Importar SQL files como texto
import MIGRATION_001 from './migrations/001_vendas_schema.sql?raw';
import MIGRATION_002 from './migrations/002_vendas_rls.sql?raw';
import MIGRATION_004 from './migrations/004_vendas_rls_with_scopes.sql?raw';

// ✅ Configuração de nomenclatura do módulo
const VENDAS_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'vendas'
};

export const vendasDatabaseConfig: DatabaseConfig = {
  hasMigrations: true,
  requiresCore: true,
  description: 'Vendas - Gestão de metas, importação de leads via Excel e sistema de tags',
  
  // ✅ Tabelas com prefixo mod_comercial_vendas_
  tables: getTableNames(VENDAS_CONFIG, [
    'imported_leads',
    'tags',
    'sales_goals'
  ]),
  
  migrations: [
    {
      id: '001',
      name: 'Vendas Schema',
      description: 'Criação de tabelas: imported_leads, tags, sales_goals',
      sqlContent: MIGRATION_001,
      category: 'schema'
    },
    {
      id: '002',
      name: 'Vendas Security',
      description: 'Row Level Security policies para controle de acesso',
      sqlContent: MIGRATION_002,
      category: 'security',
      dependencies: ['001']
    },
    {
      id: '004',
      name: 'Vendas RLS com Scopes',
      description: '✅ Multi-Tenancy: RLS policies com suporte a scopes flexíveis (global/empresa/grupo)',
      sqlContent: MIGRATION_004,
      category: 'security',
      dependencies: ['001', '002']
    }
  ]
};



