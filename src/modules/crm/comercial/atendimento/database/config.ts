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
import MIGRATION_005_N8N from './migrations/005_n8n_setup_tracking.sql?raw';
import MIGRATION_006 from './migrations/006_fix_instance_key_fields.sql?raw';
import MIGRATION_007 from './migrations/007_atendimento_rls_with_scopes.sql?raw';
import MIGRATION_007_EV from './migrations/007_migrate_evolution_fields_to_ev_prefix.sql?raw';
import MIGRATION_008 from './migrations/008_remove_old_evolution_fields.sql?raw';
import MIGRATION_009 from './migrations/009_n8n_setup_rls.sql?raw';
import MIGRATION_010 from './migrations/010_fix_connect_status_without_connection.sql?raw';
import MIGRATION_011 from './migrations/011_update_action_type_find_contacts.sql?raw';
import MIGRATION_012 from './migrations/012_whatsapp_contacts.sql?raw';
import MIGRATION_013 from './migrations/013_whatsapp_contacts_rls.sql?raw';
import MIGRATION_014 from './migrations/014_migrate_contacts_to_table.sql?raw';
import MIGRATION_015 from './migrations/015_add_import_progress_fields.sql?raw';
import MIGRATION_017 from './migrations/017_messages_extended_fields.sql?raw';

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
    'conversation_participants',
    // Tabelas N8N Setup
    'whatsapp_n8n_setup',
    'whatsapp_n8n_logs',
    // Tabelas de Contatos WhatsApp
    'whatsapp_contacts',
    'whatsapp_contacts_history'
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
      id: '005_n8n',
      name: 'N8N Setup Tracking',
      description: 'Tabelas para rastreamento de setup Evolution via N8N (6 etapas) e logs',
      sqlContent: MIGRATION_005_N8N,
      category: 'schema',
      dependencies: ['001', '003']
    },
    {
      id: '006',
      name: 'Fix Instance Key Fields',
      description: 'Ajuste de campos de chaves (api_key → instance_key)',
      sqlContent: MIGRATION_006,
      category: 'schema',
      dependencies: ['003', '005_n8n']
    },
    {
      id: '007',
      name: 'Atendimento RLS com Scopes',
      description: '✅ Multi-Tenancy: RLS policies com suporte a scopes flexíveis (global/empresa/grupo)',
      sqlContent: MIGRATION_007,
      category: 'security',
      dependencies: ['001', '002', '003', '004', '005']
    },
    {
      id: '007_ev',
      name: 'Migrate Evolution Fields',
      description: 'Migração de campos da Evolution API para prefixo ev_ (ev_instance_id, ev_hash, etc)',
      sqlContent: MIGRATION_007_EV,
      category: 'schema',
      dependencies: ['005_n8n']
    },
    {
      id: '008',
      name: 'Remove Old Evolution Fields',
      description: 'Remoção de campos antigos da Evolution API (sem prefixo ev_)',
      sqlContent: MIGRATION_008,
      category: 'schema',
      dependencies: ['007_ev']
    },
    {
      id: '009',
      name: 'N8N Setup RLS',
      description: 'Row Level Security para tabelas N8N Setup e Logs com escopo multi-tenant',
      sqlContent: MIGRATION_009,
      category: 'security',
      dependencies: ['005_n8n', '007']
    },
    {
      id: '010',
      name: 'Fix Connect Status',
      description: 'Correção: step_connect_status só deve ser "completed" quando instância realmente conectada. QR code gerado = "processing"',
      sqlContent: MIGRATION_010,
      category: 'schema',
      dependencies: ['005_n8n']
    },
    {
      id: '011',
      name: 'Update Action Type to find_contacts',
      description: 'Atualização: action_type agora usa find_contacts ao invés de import_contacts',
      sqlContent: MIGRATION_011,
      category: 'schema',
      dependencies: ['005_n8n']
    },
    {
      id: '012',
      name: 'WhatsApp Contacts Table',
      description: 'Tabela dedicada para contatos do WhatsApp importados da Evolution API com histórico completo',
      sqlContent: MIGRATION_012,
      category: 'schema',
      dependencies: ['001', '003', '005_n8n']
    },
    {
      id: '013',
      name: 'WhatsApp Contacts RLS',
      description: 'Row Level Security para tabelas de contatos WhatsApp e histórico com escopo multi-tenant',
      sqlContent: MIGRATION_013,
      category: 'security',
      dependencies: ['012', '007']
    },
    {
      id: '014',
      name: 'Migrate Contacts to Table',
      description: 'Migra contatos existentes de step_contacts_data (JSONB) para a tabela dedicada mod_comercial_atendimento_whatsapp_contacts',
      sqlContent: MIGRATION_014,
      category: 'schema',
      dependencies: ['012']
    },
    {
      id: '015',
      name: 'Import Progress Fields',
      description: '✅ APLICADA - Campos de progresso em tempo real (import_progress, import_progress_current, import_progress_total) para importação de contatos com batch processing otimizado',
      sqlContent: MIGRATION_015,
      category: 'schema',
      dependencies: ['005_n8n']
    },
    {
      id: '017',
      name: 'Messages Extended Fields',
      description: '✅ Campos estendidos para mensagens: instance_id, timestamps (NUMERIC com decimais), mídia, delivery, interações. Constraint message_type removida para aceitar todos os tipos do WhatsApp.',
      sqlContent: MIGRATION_017,
      category: 'schema',
      dependencies: ['001']
    }
  ]
};

