# 🔍 Auditoria Final: URLs do Webhook N8N

**Data:** 2025-01-10  
**Objetivo:** Verificar se todas as URLs hardcoded do Supabase Functions foram removidas  
**Status:** ✅ **TODAS AS CORREÇÕES APLICADAS**

---

## 📋 Resumo Executivo

Após investigação completa, foram encontradas e corrigidas **3 arquivos** que ainda estavam usando URLs hardcoded do Supabase Functions:

1. ✅ `src/integrations/evolution/services/legacy/HealthManager.ts`
2. ✅ `src/integrations/evolution/lib/evolution-api.ts`
3. ✅ `src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConfigureWebhooks.tsx`

---

## ✅ Correções Aplicadas

### 1. Função Helper Centralizada

**Arquivo:** `src/core/helpers/getN8nWebhookUrl.ts` (NOVO)

Função centralizada que:
- Prioriza variável de ambiente `VITE_N8N_WEBHOOK_URL`
- Usa URL padrão do N8N como fallback
- **NUNCA** retorna URL do Supabase Functions
- Inclui logs para rastreamento

### 2. HealthManager.ts

**Antes:**
```typescript
url: 'https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook'
```

**Depois:**
```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';
const webhookUrl = await getN8nWebhookUrl();
```

### 3. evolution-api.ts

**Antes:**
```typescript
webhook_url: 'https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook'
```

**Depois:**
```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';
const webhookUrl = await getN8nWebhookUrl();
```

### 4. StepConfigureWebhooks.tsx

**Antes:**
```typescript
setWebhookUrl(`https://${baseUrl}.supabase.co/functions/v1/evolution-webhook`);
```

**Depois:**
```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';
const n8nUrl = await getN8nWebhookUrl();
setWebhookUrl(n8nUrl);
```

### 5. WhatsAppIntegrationConfig.tsx

**Atualizado** para usar a função helper centralizada:
```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';
const getWebhookUrl = getN8nWebhookUrl; // Alias para compatibilidade
```

---

## 📊 Arquivos Modificados

1. ✅ `src/core/helpers/getN8nWebhookUrl.ts` (NOVO)
2. ✅ `src/integrations/evolution/services/legacy/HealthManager.ts`
3. ✅ `src/integrations/evolution/lib/evolution-api.ts`
4. ✅ `src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConfigureWebhooks.tsx`
5. ✅ `src/modules/plataforma/integracoes/nicho/madereira/components/whatsapp/WhatsAppIntegrationConfig.tsx`

---

## ✅ Verificação Final

### URLs Hardcoded Removidas

- ✅ `HealthManager.ts` - Removida URL hardcoded
- ✅ `evolution-api.ts` - Removida URL hardcoded
- ✅ `StepConfigureWebhooks.tsx` - Removida geração de URL do Supabase Functions
- ✅ `WhatsAppIntegrationConfig.tsx` - Atualizado para usar helper

### Função Helper Implementada

- ✅ Função centralizada criada
- ✅ Prioriza variável de ambiente
- ✅ Usa URL padrão do N8N como fallback
- ✅ **NUNCA** retorna URL do Supabase Functions
- ✅ Inclui logs para rastreamento

### Consistência

- ✅ Todos os arquivos usam a mesma função helper
- ✅ Comportamento consistente em todo o sistema
- ✅ Facilita manutenção futura

---

## 🎯 Resultado

**Todas as URLs hardcoded do Supabase Functions foram removidas e substituídas pela função helper centralizada que sempre retorna a URL correta do N8N.**

---

## 📝 Notas

- A função helper é **assíncrona** para permitir futuras extensões
- Todos os logs incluem prefixo para facilitar rastreamento
- A URL padrão é hardcoded mas pode ser facilmente alterada se necessário
- Variável de ambiente `VITE_N8N_WEBHOOK_URL` pode ser configurada para override

---

## 🔗 Documentação Relacionada

- `docs/correcoes/CORRECAO_URLS_HARDCODED_SUPABASE.md`
- `docs/correcoes/CORRECAO_STEP_CONFIGURE_WEBHOOKS.md`
- `docs/correcoes/CORRECAO_URL_WEBHOOK_N8N.md`

