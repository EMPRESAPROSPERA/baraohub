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
- **`mod_comercial_atendimento_whatsapp_n8n_setup`** - Rastreamento do processo de setup via N8N (6 etapas) com progresso em tempo real
- **`mod_comercial_atendimento_whatsapp_n8n_logs`** - Logs detalhados de todas as chamadas ao webhook N8N
- **`mod_comercial_atendimento_whatsapp_contacts`** - Contatos do WhatsApp importados da Evolution API (suporta milhares de contatos com batch inserts otimizados)
- **`mod_comercial_atendimento_whatsapp_contacts_history`** - Histórico de mudanças nos contatos WhatsApp para auditoria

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
13. **`011_update_action_type_find_contacts.sql`** - **Atualização: action_type usa find_contacts ao invés de import_contacts** (1 min) ⭐
14. **`012_whatsapp_contacts.sql`** - **Tabela dedicada para contatos WhatsApp com histórico completo** (3-5 min) ⭐
15. **`013_whatsapp_contacts_rls.sql`** - **RLS para tabelas de contatos WhatsApp** (2-3 min) ⭐
16. **`014_migrate_contacts_to_table.sql`** - **Migração de contatos existentes do JSONB para tabela dedicada** (1-2 min) ⭐
17. **`015_add_import_progress_fields.sql`** - **✅ APLICADA - Campos de progresso em tempo real para importação de contatos** (1 min) ⭐

**Tempo total**: ~44-57 minutos

### ⚠️ Importante:
- Todas as tabelas têm **RLS (Row Level Security)** habilitado
- RLS usa sistema de escopo multi-tenant (`check_user_has_scope_access`)
- Admins têm acesso total a todos os recursos
- Todas as policies seguem o padrão de prefixo `mod_comercial_atendimento_`

## 🎯 Status de Migrations

| # | Migration | Status | Data Aplicação | Descrição |
|---|-----------|--------|----------------|-----------|
| 001-014 | Migrations anteriores | ✅ Aplicadas | Out/2025 | Schema completo + RLS |
| 015 | Campos de progresso | ✅ **APLICADA VIA MCP** | **05/Nov/2025** | `import_progress`, `import_progress_current`, `import_progress_total` |

## 📨 Importação de Mensagens em Lotes

### Status da Implementação

| Componente | Status | Arquivo |
|------------|--------|---------|
| Migration 015 | ✅ Aplicada | `015_add_import_progress_fields.sql` |
| Mapeamento Backend | ✅ Corrigido | `services/n8nSetupService.ts` |
| UI Simplificada | ✅ Atualizada | `components/evolution-setup/StepImportMessages.tsx` |
| Documentação | ✅ Completa | `docs/IMPLEMENTACAO_IMPORT_MENSAGENS.md` |

### Como Funciona

1. **Frontend:** Usuário clica em "Importar Mensagens"
2. **Backend:** Status muda para `processing`
3. **N8N:** Processa em lotes de ~27 mensagens/página
4. **N8N:** Para cada página:
   - Salva 27 mensagens no banco via POST
   - Atualiza progresso via PATCH
5. **Realtime:** Frontend recebe update automaticamente
6. **UI:** Mostra "432 de 32805 mensagens (1%)"
7. **N8N:** Última página → status = `completed`

### Campos de Progresso

```sql
import_progress          INTEGER  -- Progresso em % (0-100)
import_progress_current  INTEGER  -- Mensagens processadas
import_progress_total    INTEGER  -- Total de mensagens
```

**Exemplo:**
```json
{
  "import_progress": 41,
  "import_progress_current": 13500,
  "import_progress_total": 32805
}
```

---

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

-- Verificar contatos importados
SELECT 
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE is_active = true) as active_contacts,
  COUNT(*) FILTER (WHERE is_active = false) as inactive_contacts,
  COUNT(*) FILTER (WHERE ev_is_group = true) as groups,
  COUNT(*) FILTER (WHERE client_id IS NOT NULL) as linked_to_clients
FROM mod_comercial_atendimento_whatsapp_contacts;

-- Verificar histórico de mudanças
SELECT 
  change_type,
  COUNT(*) as count
FROM mod_comercial_atendimento_whatsapp_contacts_history
GROUP BY change_type
ORDER BY count DESC;

-- Verificar migração de contatos
SELECT 
  import_source,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE is_active = true) as active,
  COUNT(*) FILTER (WHERE is_active = false) as inactive
FROM mod_comercial_atendimento_whatsapp_contacts
GROUP BY import_source
ORDER BY total DESC;

-- Verificar campos de progresso (Migration 015)
SELECT 
  id,
  instance_id,
  import_progress,
  import_progress_current,
  import_progress_total,
  CASE 
    WHEN import_progress = 100 THEN '✅ Completo'
    WHEN import_progress > 0 THEN '🔄 Em andamento'
    ELSE '⏸️ Não iniciado'
  END as status_importacao
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE step_contacts_status IN ('processing', 'completed')
ORDER BY created_at DESC;

-- Comparar contatos no JSONB vs tabela
SELECT 
  s.id as setup_id,
  i.instance_name,
  jsonb_array_length(COALESCE(s.step_contacts_data->'contacts', '[]'::jsonb)) as contacts_in_jsonb,
  (SELECT COUNT(*) FROM mod_comercial_atendimento_whatsapp_contacts c 
   WHERE c.instance_id = s.instance_id AND c.import_source = 'migration') as contacts_migrated,
  CASE 
    WHEN jsonb_array_length(COALESCE(s.step_contacts_data->'contacts', '[]'::jsonb)) = 
         (SELECT COUNT(*) FROM mod_comercial_atendimento_whatsapp_contacts c 
          WHERE c.instance_id = s.instance_id AND c.import_source = 'migration')
    THEN '✅ OK'
    ELSE '⚠️  Verificar'
  END as migration_status
FROM mod_comercial_atendimento_whatsapp_n8n_setup s
LEFT JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = s.instance_id
WHERE s.step_contacts_data IS NOT NULL
  AND s.step_contacts_data != '{}'::jsonb
  AND s.step_contacts_data ? 'contacts'
ORDER BY contacts_in_jsonb DESC;
```

### Auditoria Completa

Execute o script de auditoria para verificar se tudo está correto:

```bash
psql -U seu_usuario -d seu_banco -f src/modules/comercial/atendimento/database/audit_contacts_migration.sql
```

Ou execute as queries manualmente no Supabase SQL Editor.

### Importante sobre Migração de Contatos

- A migration `014_migrate_contacts_to_table.sql` **migra automaticamente** todos os contatos existentes do campo `step_contacts_data` (JSONB) para a tabela dedicada `mod_comercial_atendimento_whatsapp_contacts`
- Contatos migrados terão `import_source = 'migration'`
- A migration evita duplicatas verificando se o contato já existe (usando `instance_id + ev_id`)
- Após a migração, novos contatos serão salvos diretamente na tabela
- Os dados originais no JSONB **não são removidos** (mantidos para histórico/backup)

### 🚀 Otimizações de Performance (Migration 015)

#### Importação de Contatos Otimizada
- **Batch Inserts**: Insere 100 contatos por vez (ao invés de 1 por 1)
- **Batch Updates**: Atualiza 50 contatos em paralelo
- **Performance**: ~10x mais rápido para grandes quantidades
  - 1.000 contatos: ~5-10 segundos (antes: ~30-60 segundos)
  - 10.000 contatos: ~30-60 segundos (antes: ~5-10 minutos)
  - **SEM LIMITE**: Suporta milhares/milhões de contatos

#### Progresso em Tempo Real
- `import_progress`: Porcentagem (0-100%)
- `import_progress_current`: Contatos já processados
- `import_progress_total`: Total a processar
- Atualizado a cada batch via **Supabase Realtime**
- UI mostra progresso em tempo real durante importação

#### Proteção de Dados
- **Não marca contatos como inativos** se receber < 500 contatos
- Evita perda de dados quando N8N retorna lista parcial
- Função `reactivateAllContacts()` para restaurar inativos
- UI mostra alerta quando há contatos inativos com botão para reativar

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
- `src/modules/comercial/atendimento/services/n8nSetupService.ts` - Gerenciamento de setup N8N
- `src/modules/comercial/atendimento/services/contactsService.ts` - Gerenciamento de contatos WhatsApp

### Components

- `src/modules/comercial/atendimento/components/live-chat/`

---

## 📚 Documentação Adicional

- [📝 Changelog](./CHANGELOG.md) - Histórico de mudanças
- [🚀 Performance Optimizations](./PERFORMANCE_OPTIMIZATIONS.md) - Otimizações implementadas
- [📦 Installation Guide](./INSTALLATION_GUIDE.md) - Guia de instalação detalhado
- [🔍 Auditoria Completa](./AUDITORIA_COMPLETA.md) - Scripts de auditoria

---

**Versão**: 2.1.0  
**Última Atualização**: 05 de Novembro de 2025
