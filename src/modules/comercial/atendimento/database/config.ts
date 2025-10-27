/**
 * Configuração de Database do Módulo Atendimento Live
 * 
 * Define as migrations e tabelas do Atendimento de forma auto-contida.
 * Este arquivo é descoberto automaticamente pelo sistema de instalação.
 */

import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { getTableNames, type ModuleNamingConfig } from '@/core/systems/database/helpers/tableNaming';

// Importar SQL files como texto
import MIGRATION_001 from './migrations/001_atendimento_schema.sql?raw';
import MIGRATION_002 from './migrations/002_atendimento_rls.sql?raw';
import MIGRATION_003 from './migrations/003_atendimento_extended.sql?raw';
import MIGRATION_004 from './migrations/004_atendimento_optional.sql?raw';
import MIGRATION_005 from './migrations/005_atendimento_extended_rls.sql?raw';
import MIGRATION_007 from './migrations/007_atendimento_rls_with_scopes.sql?raw';

// ✅ Configuração de nomenclatura do módulo
const ATENDIMENTO_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'atendimento'
};

export const atendimentoDatabaseConfig: DatabaseConfig = {
  hasMigrations: true,
  requiresCore: true,
  description: 'Atendimento Live - Gestão completa de conversas WhatsApp, clientes, métricas e Evolution API',
  
  // ✅ Tabelas com prefixo mod_comercial_atendimento_
  tables: getTableNames(ATENDIMENTO_CONFIG, [
    // Tabelas básicas
    'chat_conversations',
    'chat_conversations_messages',
    'whatsapp_instances',
    'whatsapp_seller_assignments',
    'conversation_logs',
    // Tabelas estendidas
    'whatsapp_integrations',
    'clients',
    'conversation_channels',
    'client_profiles',
    // Tabelas opcionais
    'whatsapp_import_logs',
    'whatsapp_import_settings',
    'whatsapp_metrics',
    'conversation_participants'
  ]),
  
  migrations: [
    {
      id: '001',
      name: 'Atendimento Schema',
      description: 'Criação de tabelas básicas: conversas, mensagens, instâncias e logs',
      sqlContent: MIGRATION_001,
      category: 'schema'
    },
    {
      id: '002',
      name: 'Atendimento Security',
      description: 'RLS policies para tabelas básicas',
      sqlContent: MIGRATION_002,
      category: 'security',
      dependencies: ['001']
    },
    {
      id: '003',
      name: 'Atendimento Extended',
      description: 'Tabelas críticas: integrations, clients, channels, profiles',
      sqlContent: MIGRATION_003,
      category: 'schema',
      dependencies: ['001']
    },
    {
      id: '004',
      name: 'Atendimento Optional',
      description: 'Tabelas opcionais: import logs, settings, metrics, participants',
      sqlContent: MIGRATION_004,
      category: 'schema',
      dependencies: ['001']
    },
    {
      id: '005',
      name: 'Extended Security',
      description: 'RLS policies para tabelas estendidas e opcionais',
      sqlContent: MIGRATION_005,
      category: 'security',
      dependencies: ['003', '004']
    },
    {
      id: '007',
      name: 'Atendimento RLS com Scopes',
      description: '✅ Multi-Tenancy: RLS policies com suporte a scopes flexíveis (global/empresa/grupo)',
      sqlContent: MIGRATION_007,
      category: 'security',
      dependencies: ['001', '002', '003', '004', '005']
    }
  ]
};

