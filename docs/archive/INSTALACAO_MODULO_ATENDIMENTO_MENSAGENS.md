# 📦 Instalação - Módulo de Atendimento (Importação de Mensagens)

**Data:** 05/11/2025  
**Versão:** 2.0 - Com Paginação e Campos Estendidos

---

## 🎯 Visão Geral

Este documento descreve a instalação e configuração do módulo de importação de mensagens do WhatsApp via N8N.

---

## 📋 Pré-requisitos

### 1. Módulo de Atendimento Base
- ✅ Migrations 001-015 aplicadas
- ✅ Tabelas de conversas e instâncias criadas
- ✅ RLS policies configuradas

### 2. N8N Workflow
- ✅ Workflow de importação configurado
- ✅ Webhook URL configurada
- ✅ Suporte a paginação implementado

### 3. Instância WhatsApp
- ✅ Instância criada na Evolution API
- ✅ Instância conectada (QR Code escaneado)
- ✅ Contatos importados (opcional)

---

## 🗄️ Migration 017 - Campos Estendidos

### Aplicação via MCP

```typescript
mcp_supabase-barao-hub_apply_migration({
  project_id: "seu-project-id",
  name: "017_messages_extended_fields",
  query: "... SQL da migration ..."
})
```

### Ou via SQL Editor

1. Acesse Supabase Dashboard
2. SQL Editor → New Query
3. Cole o conteúdo de `017_messages_extended_fields.sql`
4. Run (F5)

### Campos Adicionados

#### IDs e Timestamps
- `instance_id` UUID - Referência à instância WhatsApp
- `wa_timestamp` **NUMERIC** - Timestamp Unix (aceita decimais: 1762324483.074)
- `ts_message` TIMESTAMPTZ - Data normalizada
- `ts_read` TIMESTAMPTZ - Data de leitura

#### Remetente
- `sender_type` TEXT - 'agent' ou 'client'
- `sender_name` TEXT - Nome do remetente
- `sender_is_agent` BOOLEAN - Se é agente

#### Mídia (12 campos)
- `media_type` TEXT - Tipo (image, video, audio, document)
- `media_has` BOOLEAN - Possui mídia?
- `media_size` BIGINT - Tamanho em bytes
- `media_filename` TEXT - Nome do arquivo
- `media_key` TEXT - Chave de criptografia
- `media_mimetype` TEXT - Tipo MIME
- `media_width`, `media_height` INTEGER - Dimensões
- `media_duration` INTEGER - Duração (vídeo/áudio)
- `media_thumbnail` TEXT - Thumbnail base64
- `media_decrypted_url` TEXT - URL descriptografada
- `media_is_decrypted` BOOLEAN - Status
- `msg_attachments` JSONB - Metadados completos

#### Entrega (4 campos)
- `delivery_channel` TEXT - Canal (default: 'whatsapp')
- `delivery_status` TEXT - Status de entrega
- `delivery_is_read` BOOLEAN - Foi lida?
- `delivery_is_delivered` BOOLEAN - Foi entregue?

#### Interações (8 campos)
- `interaction_reply_to` TEXT - ID da mensagem respondida
- `interaction_reply_context` JSONB - Contexto da resposta
- `interaction_is_forwarded` BOOLEAN - Foi encaminhada?
- `interaction_forward_count` INTEGER - Contagem
- `interaction_reactions` JSONB - Reações
- `interaction_mentions` JSONB - Menções
- `interaction_location` JSONB - Localização
- `interaction_contact_info` JSONB - Contato compartilhado

#### Controle
- `crypto_metadata` JSONB - Metadados de criptografia
- `import_source` TEXT - Origem (n8n_batch, webhook_realtime, manual, migration)
- `import_batch_id` TEXT - ID do lote
- `import_page_number` INTEGER - Número da página
- `import_page_total` INTEGER - Total de páginas

### Índices Criados (7)

```sql
idx_messages_instance_id       -- Busca por instância
idx_messages_wa_timestamp      -- Ordenação por data
idx_messages_ts_message        -- Ordenação normalizada
idx_messages_sender_type       -- Filtro por tipo
idx_messages_media_type        -- Filtro por mídia
idx_messages_delivery_status   -- Filtro por status
idx_messages_import_batch      -- Rastreamento de lotes
```

---

## 🔧 Correções Aplicadas Manualmente

### 1. wa_timestamp: NUMERIC

```sql
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages 
ALTER COLUMN wa_timestamp TYPE NUMERIC;
```

**Razão:** Aceitar timestamps com decimais (ex: `1762324483.074`)

### 2. conversation_id: Opcional

```sql
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages 
ALTER COLUMN conversation_id DROP NOT NULL;
```

**Razão:** Permitir importar mensagens sem criar conversas primeiro

### 3. message_type: Sem Constraint

```sql
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages 
DROP CONSTRAINT IF EXISTS mod_comercial_atendimento_chat_conversations_message_type_check;
```

**Razão:** Aceitar TODOS os tipos de mensagem do WhatsApp (conversation, extendedTextMessage, imageMessage, etc.)

---

## 📦 Registro no Sistema de Instalação

### Arquivo: `database/config.ts`

```typescript
import MIGRATION_017 from './migrations/017_messages_extended_fields.sql?raw';

// ...

migrations: [
  // ... outras migrations ...
  {
    id: '017',
    name: 'Messages Extended Fields',
    description: '✅ Campos estendidos para mensagens: instance_id, timestamps (NUMERIC com decimais), mídia, delivery, interações. Constraint message_type removida para aceitar todos os tipos do WhatsApp.',
    sqlContent: MIGRATION_017,
    category: 'schema',
    dependencies: ['001']
  }
]
```

**Status:** ✅ Registrado

---

## 🚀 Funcionalidades

### 1. Paginação Automática

O frontend agora busca **TODAS as páginas** automaticamente:

```typescript
while (has_next_page) {
  const result = await callN8N({ page: currentPage });
  allMessages = allMessages.concat(result.data.messages);
  has_next_page = result.data.pagination?.has_next_page;
  currentPage++;
}
```

### 2. Progresso em Tempo Real

- **Durante busca:** "Buscando página X de Y..."
- **Durante salvamento:** "X de Y mensagens (Z%)"
- **Conclusão:** "X mensagens importadas!"

### 3. Proteção Contra Duplicatas

- **Constraint UNIQUE:** `whatsapp_message_id`
- **UPSERT:** `ignoreDuplicates: true`
- **Resultado:** ZERO duplicatas garantidas

### 4. Validação Robusta

- **Timestamps:** Aceita decimais e converte automaticamente
- **IDs:** Gera automaticamente se ausente
- **Tipos:** Aceita TODOS os tipos do WhatsApp

---

## 📊 Performance Esperada

### Para 60.000 mensagens:

#### Busca (com paginação)
- 600 páginas × 100 mensagens
- ~2 segundos por página
- **Total busca:** ~20 minutos

#### Salvamento
- 600 lotes × 100 mensagens
- ~0.1 segundo por lote
- **Total salvamento:** ~1 minuto

**Tempo Total:** ~21 minutos para 60.000 mensagens

### Otimizações Aplicadas

- ✅ Índices em campos chave
- ✅ UPSERT eficiente
- ✅ Batch processing (100 por vez)
- ✅ Supabase Realtime para UI

---

## 🧪 Teste Completo

### 1. Verificar Migration

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'mod_comercial_atendimento_chat_conversations_messages'
ORDER BY ordinal_position;
```

Deve mostrar todos os campos novos.

### 2. Importar Mensagens

1. Acessar: Atendimento → Configuração N8N
2. Clicar em "🔄 Reimportar"
3. Observar:
   - "Buscando página 1..."
   - "Página 1 carregada - 100 mensagens..."
   - "Buscando página 2..."
   - ... (continua até última página)
   - "1.000 mensagens encontradas! 10 página(s) carregada(s)."
   - "Salvando mensagens... 10% (100 de 1.000)"
   - "Importação concluída! 1.000 mensagens importadas."

### 3. Verificar Dados

```sql
-- Contar mensagens por tipo
SELECT message_type, COUNT(*) as total
FROM mod_comercial_atendimento_chat_conversations_messages
GROUP BY message_type
ORDER BY total DESC;

-- Ver mensagens recentes
SELECT 
  whatsapp_message_id,
  wa_timestamp,
  message_type,
  content,
  is_from_me,
  ts_message
FROM mod_comercial_atendimento_chat_conversations_messages
ORDER BY wa_timestamp DESC
LIMIT 20;

-- Ver mensagens com mídia
SELECT 
  message_type,
  media_type,
  media_has,
  media_filename
FROM mod_comercial_atendimento_chat_conversations_messages
WHERE media_has = true
LIMIT 10;
```

---

## 🔄 Atualizações Necessárias no N8N

### Configurar Paginação

O N8N deve retornar:

```json
{
  "success": true,
  "data": {
    "messages": [/* mensagens da página atual */],
    "pagination": {
      "current_page": 1,
      "total_pages": 10,
      "has_next_page": true  // ← Campo essencial!
    }
  }
}
```

**Ver documentação completa:** `docs/N8N_PAGINACAO_MENSAGENS.md`

---

## ✅ Checklist de Instalação

### Banco de Dados
- [ ] Migration 017 aplicada
- [ ] `wa_timestamp` é NUMERIC (não BIGINT)
- [ ] `conversation_id` é opcional (NULL permitido)
- [ ] `message_type` sem constraint (aceita todos os tipos)
- [ ] 7 índices criados

### Código
- [ ] `messageImportService.ts` com mapeamento correto
- [ ] `StepImportMessages.tsx` com paginação
- [ ] Botão "Reimportar" visível após conclusão

### N8N
- [ ] Webhook retorna objeto `pagination`
- [ ] Campo `has_next_page` está correto
- [ ] Aceita parâmetro `page` no input
- [ ] Última página retorna `has_next_page: false`

### Testes
- [ ] Importação de 1 página funciona
- [ ] Importação de múltiplas páginas funciona
- [ ] Progresso em tempo real funciona
- [ ] Reimportação não duplica
- [ ] Todos os tipos de mensagem aceitos

---

## 📚 Documentação Completa

1. **N8N_PAGINACAO_MENSAGENS.md** - Como implementar paginação
2. **N8N_FORMATO_RETORNO_MENSAGENS.md** - Formato completo das mensagens
3. **CORRECOES_IMPORTACAO_MENSAGENS.md** - Correções aplicadas
4. **RESUMO_CORRECOES_FINAIS.md** - Resumo executivo
5. **TESTE_IMPORTACAO_MENSAGENS.md** - Como testar

---

**Status:** ✅ PRONTO PARA PRODUÇÃO  
**Versão:** 2.0 - Com Paginação

