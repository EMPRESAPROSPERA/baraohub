# Database - Atendimento Live

## Visão Geral

O módulo de Atendimento gerencia conversas em tempo real via WhatsApp, mensagens, e integração com a Evolution API.

## Tabelas Criadas

- `chat_conversations` - Conversas do WhatsApp/chat
- `chat_conversations_messages` - Mensagens das conversas
- `whatsapp_instances` - Instâncias WhatsApp conectadas
- `whatsapp_seller_assignments` - Atribuição de vendedores a instâncias
- `conversation_logs` - Logs de ações em conversas
- `conversation_participants` - Participantes de conversas
- `whatsapp_import_logs` - Logs de importação de histórico
- `whatsapp_import_settings` - Configurações de importação
- `whatsapp_metrics` - Métricas de atendimento

## Tabelas Usadas (de outros módulos)

- `profiles` (Core) - Para user_id, assigned_to
- `companies` (CRM) - Para vincular conversas a empresas
- `negocios` (CRM) - Para vincular conversas a negócios

## Dependências

Este módulo requer:

1. ✅ **Core** - Autenticação (`profiles`)
2. ✅ **CRM** - Opcional, para integração com negócios (`companies`, `negocios`)

## Instalação

1. `schema.sql` - Criar tabelas (10-15 min)
2. `triggers.sql` - Triggers e functions (2-3 min)
3. `rls-policies.sql` - Row Level Security (2-3 min)
4. `seed.sql` - Dados iniciais (opcional)

**Tempo total**: ~15-20 minutos

## Validação

```sql
-- Verificar tabelas criadas
SELECT tablename FROM pg_tables 
WHERE tablename LIKE 'chat_%' OR tablename LIKE 'whatsapp_%';

-- Deve retornar 9 tabelas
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
