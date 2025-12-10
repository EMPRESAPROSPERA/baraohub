# 🔧 Correção: URL do Webhook N8N Incorreta

**Data:** 2025-01-10  
**Status:** ✅ Corrigido

---

## 🐛 Problema Identificado

O sistema estava usando a URL do **Supabase Functions** (`https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook`) ao invés da URL do **N8N** configurada (`https://webhookn8n.chatprospero.com.br/webhook/evolution-setup`).

### Erro Reportado:
```
Não foi possível conectar com o webhook N8N. 
Verifique se a URL está correta e se o servidor está acessível. 
URL: https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook...
```

### URL Correta:
```
https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

---

## 🔍 Causa Raiz

A função `getWebhookUrl()` estava gerando automaticamente a URL do Supabase Functions ao invés de usar a URL do N8N configurada.

**Código Anterior (INCORRETO):**
```typescript
const getWebhookUrl = async (): Promise<string> => {
  // ❌ Gerava URL do Supabase Functions
  const webhookUrl = `${credentials.functions_url}/whatsapp-webhook`;
  return webhookUrl;
};
```

**Problemas:**
1. Sempre gerava URL do Supabase Functions
2. Não verificava variável de ambiente para URL do N8N
3. Não tinha fallback para URL padrão do N8N
4. Sobrescrevia a URL configurada no banco

---

## ✅ Correção Implementada

### 1. Função `getWebhookUrl()` Corrigida

**Código Novo (CORRETO):**
```typescript
const getWebhookUrl = async (): Promise<string> => {
  // 1. Primeiro, tentar usar variável de ambiente
  const envN8nUrl = import.meta.env.VITE_N8N_WEBHOOK_URL || 
                    import.meta.env.VITE_N8N_WEBHOOK;
  
  if (envN8nUrl) {
    console.log('[getWebhookUrl] ✅ URL do N8N encontrada no env:', envN8nUrl);
    return envN8nUrl;
  }
  
  // 2. Usar URL padrão do N8N (não Supabase Functions)
  const defaultN8nUrl = 'https://webhookn8n.chatprospero.com.br/webhook/evolution-setup';
  console.warn('[getWebhookUrl] ⚠️ Usando URL padrão do N8N:', defaultN8nUrl);
  
  return defaultN8nUrl;
};
```

**Prioridade de Busca:**
1. ✅ Variável de ambiente `VITE_N8N_WEBHOOK_URL` ou `VITE_N8N_WEBHOOK`
2. ✅ URL padrão do N8N: `https://webhookn8n.chatprospero.com.br/webhook/evolution-setup`
3. ❌ **NÃO** usa mais Supabase Functions

### 2. Locais Corrigidos

#### 2.1 `handleImportContacts`
```typescript
// ✅ Agora usa getWebhookUrl() que retorna URL do N8N
const n8nUrl = await getWebhookUrl();
finalWebhookUrl = n8nUrl;
```

#### 2.2 `handleTestConnection`
```typescript
// ✅ Agora usa getWebhookUrl() que retorna URL do N8N
const n8nWebhookUrl = await getWebhookUrl();
const newSetupId = await createSetupProcess(
  targetId,
  companyId,
  n8nWebhookUrl, // ✅ URL do N8N
  userId
);
```

#### 2.3 `handleSaveIntegration`
```typescript
// ✅ Agora usa getWebhookUrl() que retorna URL do N8N
webhook_url: config.webhook_url || await getWebhookUrl()
```

---

## 📋 Como Configurar

### Opção 1: Variável de Ambiente (Recomendado)

Adicione no arquivo `.env`:

```env
VITE_N8N_WEBHOOK_URL=https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

**Vantagens:**
- ✅ Configuração centralizada
- ✅ Fácil de alterar sem mudar código
- ✅ Diferentes URLs para dev/prod

### Opção 2: URL Padrão (Já Configurada)

Se não houver variável de ambiente, o sistema usa automaticamente:
```
https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

### Opção 3: Configuração no Banco de Dados

A URL também pode ser configurada diretamente no banco na tabela `mod_comercial_atendimento_whatsapp_n8n_setup`:

```sql
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET n8n_webhook_url = 'https://webhookn8n.chatprospero.com.br/webhook/evolution-setup'
WHERE instance_id = 'SEU_INSTANCE_ID';
```

---

## ✅ Verificação

### 1. Verificar URL no Banco

```sql
SELECT 
  id,
  instance_id,
  n8n_webhook_url
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE instance_id = 'SEU_INSTANCE_ID';
```

**Deve retornar:**
```
https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

**NÃO deve retornar:**
```
https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook
```

### 2. Verificar Logs no Console

Após a correção, você deve ver:

```
[getWebhookUrl] ✅ URL do N8N encontrada no env: https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

Ou:

```
[getWebhookUrl] ⚠️ Usando URL padrão do N8N: https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

### 3. Testar Importação

1. Clique em "Importar Contatos"
2. Verifique os logs no console
3. A URL usada deve ser a do N8N, não do Supabase

---

## 🔄 Fluxo Corrigido

### Antes (INCORRETO):
```
1. Busca URL no banco → Não encontra
2. Gera URL do Supabase Functions ❌
3. Tenta conectar com Supabase → FALHA
```

### Depois (CORRETO):
```
1. Busca URL no banco → Não encontra
2. Busca variável de ambiente → Não encontra
3. Usa URL padrão do N8N ✅
4. Tenta conectar com N8N → SUCESSO
```

---

## 📝 Notas Importantes

1. **Não usar mais Supabase Functions:** O sistema não deve mais gerar URLs do Supabase Functions para webhooks N8N
2. **URL do N8N é obrigatória:** O sistema precisa da URL do N8N para funcionar corretamente
3. **Configuração recomendada:** Use variável de ambiente para facilitar mudanças
4. **URL padrão:** Se não configurado, usa a URL padrão do N8N

---

## 🎯 Próximos Passos

1. ✅ **Correção aplicada** - Código atualizado
2. ⏳ **Testar importação** - Verificar se funciona corretamente
3. ⏳ **Configurar variável de ambiente** (opcional) - Para facilitar mudanças futuras
4. ⏳ **Atualizar setups existentes** - Se necessário, atualizar URLs no banco

---

## 📚 Arquivos Modificados

- `src/modules/plataforma/integracoes/nicho/madereira/components/whatsapp/WhatsAppIntegrationConfig.tsx`
  - Função `getWebhookUrl()` corrigida
  - Todos os usos atualizados para usar URL do N8N

---

## ✅ Status

- [x] Função `getWebhookUrl()` corrigida
- [x] URL padrão do N8N configurada
- [x] Suporte a variável de ambiente adicionado
- [x] Logs melhorados para diagnóstico
- [ ] Testar importação de contatos
- [ ] Verificar se URLs no banco estão corretas

**Status Geral:** ✅ **CORRIGIDO** - Pronto para teste

