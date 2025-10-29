# Database - Atendimento Live

## Visão Geral

O módulo de Atendimento gerencia conversas em tempo real via WhatsApp, mensagens, e integração com a Evolution API.

## Tabelas Criadas

- `mod_comercial_atendimento_chat_conversations` - Conversas do WhatsApp/chat
- `mod_comercial_atendimento_chat_conversations_messages` - Mensagens das conversas
- `mod_comercial_atendimento_whatsapp_instances` - Instâncias WhatsApp conectadas
- `mod_comercial_atendimento_whatsapp_seller_assignments` - Atribuição de vendedores a instâncias
- `mod_comercial_atendimento_conversation_logs` - Logs de ações em conversas
- `mod_comercial_atendimento_conversation_participants` - Participantes de conversas
- `mod_comercial_atendimento_whatsapp_import_logs` - Logs de importação de histórico
- `mod_comercial_atendimento_whatsapp_import_settings` - Configurações de importação
- `mod_comercial_atendimento_whatsapp_metrics` - Métricas de atendimento
- `mod_comercial_atendimento_whatsapp_integrations` - Configurações de integrações WhatsApp
- `mod_comercial_atendimento_clients` - Clientes de atendimento
- `mod_comercial_atendimento_conversation_channels` - Canais de conversa
- `mod_comercial_atendimento_client_profiles` - Perfis de clientes
- **`mod_comercial_atendimento_whatsapp_n8n_setup`** - Rastreamento do processo de setup via N8N (6 etapas)
- **`mod_comercial_atendimento_whatsapp_n8n_logs`** - Logs detalhados de todas as chamadas ao webhook N8N

## Tabelas Usadas (de outros módulos)

- `profiles` (Core) - Para user_id, assigned_to
- `companies` (CRM) - Para vincular conversas a empresas
- `negocios` (CRM) - Para vincular conversas a negócios

## Dependências

Este módulo requer:

1. ✅ **Core** - Autenticação (`profiles`)
2. ✅ **CRM** - Opcional, para integração com negócios (`companies`, `negocios`)

## Instalação

### Migrations (em ordem de execução):

1. `001_atendimento_schema.sql` - Schema base (tabelas principais) (10-15 min)
2. `002_atendimento_rls.sql` - RLS básico (2-3 min)
3. `003_atendimento_extended.sql` - Tabelas estendidas (5-7 min)
4. `004_atendimento_optional.sql` - Tabelas opcionais (3-5 min)
5. `005_atendimento_extended_rls.sql` - RLS para tabelas estendidas (2-3 min)
6. `005_n8n_setup_tracking.sql` - Tabelas N8N Setup e Logs (3-5 min)
7. `006_fix_instance_key_fields.sql` - Ajuste de campos de chaves (1 min)
8. `007_atendimento_rls_with_scopes.sql` - RLS com escopo multi-tenant (5-7 min)
9. `007_migrate_evolution_fields_to_ev_prefix.sql` - Migração de campos Evolution (2-3 min)
10. `008_remove_old_evolution_fields.sql` - Limpeza de campos antigos (1 min)
11. **`009_n8n_setup_rls.sql`** - **RLS para tabelas N8N Setup e Logs** (2-3 min) ⭐
12. **`010_fix_connect_status_without_connection.sql`** - **Correção: step_connect_status só "completed" quando realmente conectado** (1 min) ⭐

**Tempo total**: ~36-46 minutos

### ⚠️ Importante:
- Todas as tabelas têm **RLS (Row Level Security)** habilitado
- RLS usa sistema de escopo multi-tenant (`check_user_has_scope_access`)
- Admins têm acesso total a todos os recursos
- Todas as policies seguem o padrão de prefixo `mod_comercial_atendimento_`

## Validação

```sql
-- Verificar tabelas criadas
SELECT tablename FROM pg_tables 
WHERE table_schema = 'public' 
  AND tablename LIKE 'mod_comercial_atendimento_%'
ORDER BY tablename;

-- Deve retornar todas as tabelas do módulo (incluindo N8N)

-- Verificar RLS habilitado
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE table_schema = 'public' 
  AND tablename LIKE 'mod_comercial_atendimento_%'
ORDER BY tablename;

-- Todas devem ter rowsecurity = true

-- Verificar policies criadas
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename LIKE 'mod_comercial_atendimento_%'
ORDER BY tablename, policyname;

-- Deve retornar todas as policies criadas (com prefixo mod_comercial_atendimento_)

-- Verificar status de conexão corrigido
SELECT 
  id,
  step_connect_status,
  step_connect_data->>'ev_status' as ev_status,
  step_connect_qr_code IS NOT NULL as has_qr_code,
  step_connect_completed_at IS NOT NULL as is_completed
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE step_connect_qr_code IS NOT NULL
ORDER BY created_at DESC;

-- step_connect_status só deve ser "completed" quando ev_status = 'connected' ou 'open'
-- Se tem QR code mas não está conectado, deve estar como "processing"
```

## Integração com Evolution API

Este módulo se integra com a **Evolution API** para WhatsApp. Configuração necessária:

- API URL (padrão: <https://api.evolution.app>)
- API Key por instância
- Webhook URL para receber mensagens

## Referências no Código

### Hooks

- `src/modules/comercial/atendimento/hooks/useLiveConversations.ts`
- `src/modules/comercial/atendimento/hooks/useLiveMessages.ts`

### Services

- `src/modules/comercial/atendimento/services/database/supabaseClient.ts`
- `src/modules/comercial/atendimento/services/conversationService.ts`

### Components

- `src/modules/comercial/atendimento/components/live-chat/`

---

**Versão**: 2.0  
**Última Atualização**: 10 de Outubro de 2025
