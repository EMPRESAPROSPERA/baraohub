# 🔍 Auditoria Completa - Fluxo n8n de Importação de Mensagens

**Data:** 2025-12-10  
**Status:** ✅ Auditoria Completa  
**Fluxo:** Importação de Mensagens WhatsApp via Evolution API

---

## 📋 Resumo Executivo

Esta auditoria verifica se o fluxo n8n está corretamente configurado para inserir dados nas tabelas do banco de dados, garantindo que:

1. ✅ Todos os campos obrigatórios estão sendo preenchidos
2. ✅ Os mapeamentos de campos estão corretos
3. ✅ As validações estão adequadas
4. ✅ O SQL gerado está correto
5. ✅ Os dados do webhook estão sendo capturados corretamente

---

## 🔄 Fluxo Completo

```
Webhook → Edit Fields → Find Messages → set_start_page → paginacao 
→ Loop Over Items → HTTP - Fetch All Pages → Wait 300ms → normalizacao 
→ prepare_conversation SQL → sanitize_sql_a → Postgres - Upsert Conversation
```

---

## ✅ Node 1: Webhook

**Status:** ✅ OK

**Dados Recebidos:**

- `action_type`: `"import_messages"`
- `ev_instance_name`: `"barao-das-madeiras"`
- `instance_id`: `"f5e44ae9-1db3-47c3-8659-414043e98b55"`
- `hub_company_id`: `"ca5a72d0-55af-4367-bb99-255b2c43c580"` ✅
- `assigned_to`: `"166a378c-40ac-4d44-902f-f5bfd541832f"` ✅
- `server_url`: `"https://evo.chatprospero.com.br"`
- `api_key_global`: `""` ⚠️ (vazio, mas será preenchido no Edit Fields)

**Observações:**

- ✅ Webhook recebe `hub_company_id` corretamente
- ✅ Webhook recebe `assigned_to` corretamente
- ⚠️ `api_key_global` vem vazio do webhook, mas será preenchido no Edit Fields

---

## ✅ Node 2: Edit Fields

**Status:** ✅ OK (com ressalvas)

**Campos Configurados:**

| Campo | Valor | Status | Observação |
|-------|-------|--------|------------|
| `server_url` | `"https://evo.chatprospero.com.br"` | ✅ | Hardcoded |
| `api_key_global` | `"d886b9705637e98de422c683b5ce84d6"` | ✅ | Hardcoded |
| `action_type` | `={{ $json.body.data.action_type }}` | ✅ | Do webhook |
| `instance` | `={{ $json.body.data.ev_instance_name }}` | ✅ | Do webhook |
| `instance_id` | `={{ $json.body.data.instance_id }}` | ✅ | Do webhook |
| `hub_company_id` | `={{ $json.body.data.hub_company_id }}` | ✅ | Do webhook |
| `assigned_to` | `={{ $json.body.data.assigned_to }}` | ✅ | Do webhook |
| `supabase.*` | `={{ $json.body.data.supabase.* }}` | ✅ | Do webhook |

**Problemas Identificados:**

1. ⚠️ **Campo `company_id` não está sendo mapeado**
   - O webhook envia `hub_company_id`, mas o código em `prepare_conversation SQL` também busca `company_id`
   - **Impacto:** Baixo (o código já trata isso com fallback)
   - **Recomendação:** Adicionar mapeamento explícito:

     ```javascript
     {
       "name": "company_id",
       "value": "={{ $json.body.data.hub_company_id }}",
       "type": "string"
     }
     ```

**Correção Recomendada:**

Adicionar ao node "Edit Fields":

```json
{
  "id": "novo-uuid-aqui",
  "name": "company_id",
  "value": "={{ $json.body.data.hub_company_id }}",
  "type": "string"
}
```

---

## ✅ Node 3: Find Messages

**Status:** ✅ OK

**Funcionalidade:**

- Busca primeira página de mensagens da Evolution API
- Usa `server_url` e `api_key_global` do Edit Fields
- Retorna estrutura com `messages.pages` (total de páginas)

**Observações:**

- ✅ `continueOnFail: true` - não quebra o fluxo em caso de erro HTTP
- ✅ Usa dados do Edit Fields corretamente

---

## ✅ Node 4: set_start_page

**Status:** ✅ OK

**Funcionalidade:**

- Define página inicial para execução
- Preserva todos os dados do input
- Permite retomar de uma página específica

**Observações:**

- ✅ `START_PAGE = 1` por padrão
- ✅ Permite alterar para retomar execução

---

## ✅ Node 5: paginacao

**Status:** ✅ OK

**Funcionalidade:**

- Gera lista de páginas para processar
- Busca dados globais do Edit Fields
- Cria um item por página

**Problemas Identificados:**

1. ⚠️ **Busca `company_id` mas o Edit Fields não mapeia explicitamente**

   ```javascript
   const companyId = editFields.company_id || first.body?.data?.company_id || null;
   ```

   - **Impacto:** Baixo (fallback funciona)
   - **Recomendação:** Adicionar mapeamento explícito no Edit Fields

**Observações:**

- ✅ Busca `instance_id` e `company_id` corretamente
- ✅ Usa fallback para dados do primeiro item

---

## ✅ Node 6: Loop Over Items

**Status:** ✅ OK

**Funcionalidade:**

- Loop para processar páginas em lotes de 5
- Continua mesmo se houver erro

**Observações:**

- ✅ `batchSize: 5` - processa 5 páginas por vez
- ✅ Não quebra o fluxo em caso de erro

---

## ✅ Node 7: HTTP - Fetch All Pages

**Status:** ✅ OK

**Funcionalidade:**

- Busca mensagens de cada página
- Usa dados do Edit Fields para autenticação

**Observações:**

- ✅ `continueOnFail: true` - não quebra o fluxo
- ✅ `retryOnFail: true` - tenta novamente em caso de erro
- ✅ `waitBetweenTries: 5000` - espera 5 segundos entre tentativas

---

## ✅ Node 8: Wait 300ms

**Status:** ✅ OK

**Funcionalidade:**

- Delay de 1.5 segundos (não 300ms como o nome sugere)
- Evita sobrecarga na API

**Observações:**

- ⚠️ Nome do node não corresponde ao valor (`300ms` vs `1.5 seconds`)
- ✅ Funcionalidade correta

---

## ✅ Node 9: normalizacao

**Status:** ✅ OK

**Funcionalidade:**

- Expande cada página em 1 item por mensagem
- Normaliza estrutura de dados
- Extrai campos relevantes

**Campos Extraídos:**

| Campo | Fonte | Status |
|-------|-------|--------|
| `wa_message_id` | `msg.key.id` | ✅ |
| `remoteJid` | `msg.key.remoteJid` | ✅ |
| `fromMe` | `msg.key.fromMe` | ✅ |
| `messageTimestamp` | `msg.messageTimestamp` | ✅ |
| `contentText` | `msg.message.conversation` | ✅ |
| `messageType` | Inferido do tipo de mensagem | ✅ |
| `senderName` | `msg.pushName` | ✅ |
| `attachments` | Extraído de diferentes tipos | ✅ |

**Observações:**

- ✅ Preserva `pairedItem` para rastreabilidade
- ✅ Busca dados globais do Edit Fields
- ✅ Tratamento robusto de campos aninhados

---

## ⚠️ Node 10: prepare_conversation SQL

**Status:** ⚠️ REQUER ATENÇÃO

**Funcionalidade:**

- Gera SQL para INSERT/UPDATE de conversas
- Usa dados do Edit Fields e do item atual

**Problemas Identificados:**

### 1. ❌ **Campo `company_id` duplicado no SQL**

O SQL está inserindo `company_id` duas vezes:

```sql
INSERT INTO mod_comercial_atendimento_chat_conversations (
  ...
  hub_company_id,
  company_id,  -- ⚠️ PROBLEMA: Esta coluna existe mas não deve ser preenchida aqui
  ...
)
VALUES (
  ...
  ${v_companyId},  -- hub_company_id
  ${v_companyId},  -- company_id (mesmo valor)
  ...
)
```

**Análise:**

- A tabela tem `hub_company_id` (NOT NULL) e `company_id` (NULLABLE, FK para `mod_comercial_crm_companies.id`)
- O código está usando o mesmo valor para ambos, o que está **INCORRETO**
- `company_id` deve ser NULL ou referenciar `mod_comercial_crm_companies.id` (não `core_hub_companies.id`)

**Correção Necessária:**

```javascript
// ❌ REMOVER company_id do INSERT
const sql = `
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,  -- ✅ CORRETO
  -- company_id,    -- ❌ REMOVER (não deve ser preenchido na importação)
  assigned_to,
  contact_name,
  contact_phone,
  last_message,
  last_message_at,
  unread_count,
  status,
  metadata,
  effective_scope,
  is_global
)
VALUES (
  ${v_whatsappId},
  ${v_instanceId},
  ${v_companyId},  -- hub_company_id
  -- ${v_companyId},  -- ❌ REMOVER
  ${v_assignedTo},
  ...
)
```

### 2. ⚠️ **assigned_to pode ser NULL**

O código permite `assigned_to` ser NULL:

```javascript
const assignedTo = m.assigned_to || GLOBAL_ASSIGNED_TO || null;
const v_assignedTo = literal(assignedTo); // Pode ser 'NULL'
```

**Análise:**

- Se `assigned_to` for NULL, o trigger do banco pode tentar buscar um usuário
- Isso pode causar o erro `column p.hub_company_id does not exist` (já corrigido na migration)
- **Recomendação:** Manter como está, mas garantir que o webhook sempre envie `assigned_to`

### 3. ✅ **Mapeamento de campos está correto**

| Campo SQL | Fonte | Status |
|-----------|-------|--------|
| `whatsapp_id` | `instanceId + remoteJid` | ✅ |
| `instance_id` | `instanceId` | ✅ |
| `hub_company_id` | `companyId` | ✅ |
| `assigned_to` | `assignedTo` (webhook) | ✅ |
| `contact_name` | `msg.pushName` | ✅ |
| `contact_phone` | `remoteJid` (extraído) | ✅ |
| `last_message` | `normalized_text` | ✅ |
| `last_message_at` | `messageTimestamp` | ✅ |
| `metadata` | JSON com `crypto_metadata` | ✅ |

### 4. ✅ **ON CONFLICT está correto**

```sql
ON CONFLICT (whatsapp_id)
DO UPDATE SET
  instance_id     = COALESCE(EXCLUDED.instance_id, mod_comercial_atendimento_chat_conversations.instance_id),
  contact_name    = COALESCE(EXCLUDED.contact_name, mod_comercial_atendimento_chat_conversations.contact_name),
  last_message    = EXCLUDED.last_message,
  last_message_at = EXCLUDED.last_message_at,
  assigned_to     = COALESCE(mod_comercial_atendimento_chat_conversations.assigned_to, EXCLUDED.assigned_to),
  metadata        = COALESCE(mod_comercial_atendimento_chat_conversations.metadata, '{}'::jsonb) || EXCLUDED.metadata,
  updated_at      = NOW();
```

**Observações:**

- ✅ Preserva `assigned_to` existente (não sobrescreve)
- ✅ Mescla `metadata` corretamente
- ⚠️ Não atualiza `hub_company_id` no UPDATE (pode ser intencional)

---

## ✅ Node 11: sanitize_sql_a

**Status:** ✅ OK

**Funcionalidade:**

- Sanitiza SQL removendo padrões que o n8n pode interpretar como expressões
- Preserva prepared statements PostgreSQL (`$1`, `$2`, etc.)

**Observações:**

- ✅ Tratamento inteligente de `$` (preserva `$1`, `$2`, etc.)
- ✅ Não escapa `{{` e `}}` dentro de strings JSON (correto)

---

## ✅ Node 12: Postgres - Upsert Conversation

**Status:** ✅ OK

**Funcionalidade:**

- Executa SQL gerado no banco de dados
- Usa credenciais PostgreSQL configuradas

**Observações:**

- ✅ `continueOnFail: true` - não quebra o fluxo em caso de erro SQL
- ✅ Usa query dinâmica do campo `sql_conversation`

---

## 🚨 Problemas Críticos Encontrados

### 1. ❌ **CRÍTICO: Campo `company_id` sendo inserido incorretamente**

**Problema:**

- O SQL está inserindo `company_id` com o mesmo valor de `hub_company_id`
- `company_id` é FK para `mod_comercial_crm_companies.id` (não `core_hub_companies.id`)
- Isso pode causar erro de Foreign Key ou dados inconsistentes

**Solução:**

- Remover `company_id` do INSERT (deixar NULL)
- A tabela permite `company_id` ser NULL

**Prioridade:** 🔴 ALTA

---

## ⚠️ Problemas Menores Encontrados

### 1. ⚠️ **Campo `company_id` não mapeado no Edit Fields**

**Problema:**

- O código busca `company_id` mas o Edit Fields não mapeia explicitamente
- Funciona por fallback, mas não é explícito

**Solução:**

- Adicionar mapeamento explícito no Edit Fields (opcional, mas recomendado)

**Prioridade:** 🟡 MÉDIA

### 2. ⚠️ **Nome do node "Wait 300ms" não corresponde ao valor**

**Problema:**

- Node se chama "Wait 300ms" mas espera 1.5 segundos

**Solução:**

- Renomear node para "Wait 1.5s" ou alterar valor para 300ms

**Prioridade:** 🟢 BAIXA

---

## ✅ Validações Implementadas

### 1. ✅ Validação de `hub_company_id`

```javascript
if (!companyId) {
  out.push({
    json: {
      ...m,
      sql_conversation: null,
      _error: 'hub_company_id obrigatorio nao encontrado. Verifique o node Edit Fields.'
    }
  });
  continue;
}
```

**Status:** ✅ OK

### 2. ✅ Validação de `remoteJid`

```javascript
if (!remoteJid) continue;
```

**Status:** ✅ OK

### 3. ✅ Tratamento de erros

- ✅ `continueOnFail: true` em nodes críticos
- ✅ Validação de SQL antes de executar
- ✅ Preservação de dados originais em caso de erro

**Status:** ✅ OK

---

## 📊 Resumo de Campos Obrigatórios

| Campo | Fonte | Status | Observação |
|-------|-------|--------|------------|
| `whatsapp_id` | Gerado (`instanceId + remoteJid`) | ✅ | NOT NULL, UNIQUE |
| `contact_phone` | `remoteJid` (extraído) | ✅ | NOT NULL |
| `hub_company_id` | Webhook → Edit Fields | ✅ | NOT NULL |

---

## 🎯 Recomendações Finais

### 🔴 CRÍTICO - Aplicar Imediatamente

1. **Remover `company_id` do INSERT SQL**
   - O campo `company_id` não deve ser preenchido na importação
   - Deve ser NULL ou preenchido manualmente depois

### 🟡 IMPORTANTE - Aplicar em Breve

2. **Adicionar mapeamento explícito de `company_id` no Edit Fields**
   - Melhora clareza do código
   - Facilita debugging

### 🟢 OPCIONAL - Melhorias

3. **Renomear node "Wait 300ms" para "Wait 1.5s"**
4. **Adicionar validação de `assigned_to` antes de inserir**
   - Logar warning se for NULL
   - Não quebrar o fluxo, mas alertar

---

## ✅ Checklist Final

- [x] Webhook recebe `hub_company_id` corretamente
- [x] Webhook recebe `assigned_to` corretamente
- [x] Edit Fields mapeia campos corretamente
- [x] SQL gera `whatsapp_id` corretamente
- [x] SQL gera `contact_phone` corretamente
- [x] SQL gera `hub_company_id` corretamente
- [x] Validações de campos obrigatórios implementadas
- [x] Tratamento de erros implementado
- [ ] ❌ **`company_id` removido do INSERT SQL** (PENDENTE)
- [ ] ⚠️ **`company_id` mapeado explicitamente no Edit Fields** (OPCIONAL)

---

## 📝 Próximos Passos

1. ✅ Aplicar correção crítica: Remover `company_id` do INSERT SQL
2. ⚠️ Testar fluxo completo após correção
3. ⚠️ Verificar se dados estão sendo inseridos corretamente no banco
4. ⚠️ Monitorar logs para erros de Foreign Key

---

**Status Geral:** ⚠️ **REQUER CORREÇÃO CRÍTICA**

O fluxo está bem estruturado, mas há um problema crítico com o campo `company_id` que deve ser corrigido antes de usar em produção.
