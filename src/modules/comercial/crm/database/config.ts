/**
 * Configuração de Database do Módulo CRM
 * 
 * Define as migrations e tabelas do CRM de forma auto-contida.
 * Este arquivo é descoberto automaticamente pelo sistema de instalação.
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { getTableNames, type ModuleNamingConfig } from '@/core/systems/database/helpers/tableNaming';

// Importar SQL files como texto
import MIGRATION_001 from './migrations/001_crm_schema.sql?raw';
import MIGRATION_002 from './migrations/002_crm_triggers.sql?raw';
import MIGRATION_003 from './migrations/003_crm_rls.sql?raw';
import MIGRATION_004 from './migrations/004_crm_seeds.sql?raw';
import MIGRATION_006 from './migrations/006_crm_rls_with_scopes.sql?raw';

// ✅ Configuração de nomenclatura do módulo
const CRM_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'crm'
};

export const crmDatabaseConfig: DatabaseConfig = {
  hasMigrations: true,
  requiresCore: true,
  description: 'CRM - Gestão de funis de vendas, negócios, empresas e atividades comerciais',
  
  // ✅ Tabelas com prefixo mod_comercial_crm_
  tables: getTableNames(CRM_CONFIG, [
    'funnels',
    'funnel_stages',
    'companies',
    'negocios',
    'deals',
    'dados_proposta_cliente',
    'activity_log',
    'tasks',
    'scheduled_contacts',
    'import_stage_mapping',
    'activity_sequences',
    'sequence_steps'
  ]),
  
  migrations: [
    {
      id: '001',
      name: 'CRM Schema',
      description: 'Criação de todas as tabelas principais do CRM (funnels, stages, companies, deals, etc)',
      sqlContent: MIGRATION_001,
      category: 'schema'
    },
    {
      id: '002',
      name: 'CRM Triggers',
      description: 'Functions e triggers para automação (updated_at, stage changes, validações)',
      sqlContent: MIGRATION_002,
      category: 'schema',
      dependencies: ['001']
    },
    {
      id: '003',
      name: 'CRM Security',
      description: 'Row Level Security policies para controle de acesso aos dados',
      sqlContent: MIGRATION_003,
      category: 'security',
      dependencies: ['001', '002']
    },
    {
      id: '004',
      name: 'CRM Seeds',
      description: 'Dados iniciais: funil padrão Consórcio Corporativo com 7 etapas',
      sqlContent: MIGRATION_004,
      category: 'seeds',
      dependencies: ['001']
    },
    {
      id: '006',
      name: 'CRM RLS com Scopes',
      description: '✅ Multi-Tenancy: RLS policies com suporte a scopes flexíveis (global/empresa/grupo)',
      sqlContent: MIGRATION_006,
      category: 'security',
      dependencies: ['001', '002', '003']
    }
  ]
};



