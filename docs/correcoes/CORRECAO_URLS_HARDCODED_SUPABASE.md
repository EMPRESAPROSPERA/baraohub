# 🔧 Correção: URLs Hardcoded do Supabase Functions

**Data:** 2025-01-10  
**Problema:** URLs hardcoded do Supabase Functions ainda sendo usadas  
**Status:** ✅ **CORRIGIDO**

---

## 🔍 Problema Identificado

Após a correção das URLs no banco de dados, ainda havia **2 arquivos** com URLs hardcoded do Supabase Functions:

1. `src/integrations/evolution/services/legacy/HealthManager.ts` (linha ~540)
2. `src/integrations/evolution/lib/evolution-api.ts` (linha ~173)

Esses arquivos estavam usando:
```typescript
url: 'https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook'
```

---

## ✅ Solução Implementada

### 1. Função Helper Centralizada

Criada função helper em `src/core/helpers/getN8nWebhookUrl.ts`:

```typescript
/**
 * Helper para obter a URL do webhook N8N
 * 
 * Prioridade:
 * 1. Variável de ambiente VITE_N8N_WEBHOOK_URL
 * 2. URL padrão do N8N
 * 
 * NUNCA retorna URL do Supabase Functions
 */
export async function getN8nWebhookUrl(): Promise<string> {
  // Prioridade 1: Variável de ambiente
  const envN8nUrl = import.meta.env.VITE_N8N_WEBHOOK_URL || import.meta.env.VITE_N8N_WEBHOOK;
  
  if (envN8nUrl) {
    console.log('[getN8nWebhookUrl] ✅ URL do N8N encontrada no env:', envN8nUrl);
    return envN8nUrl;
  }
  
  // Prioridade 2: URL padrão do N8N (NUNCA usar Supabase Functions)
  const defaultN8nUrl = 'https://webhookn8n.chatprospero.com.br/webhook/evolution-setup';
  console.log('[getN8nWebhookUrl] ✅ Usando URL padrão do N8N:', defaultN8nUrl);
  console.warn('[getN8nWebhookUrl] 💡 Configure VITE_N8N_WEBHOOK_URL no .env para usar URL customizada');
  
  return defaultN8nUrl;
}
```

### 2. Correções Aplicadas

#### `HealthManager.ts`

**Antes:**
```typescript
const webhookConfig = {
  enabled: true,
  url: 'https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook',
  // ...
};
```

**Depois:**
```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

// ✅ CORREÇÃO: Usar URL do N8N (não Supabase Functions)
const webhookUrl = await getN8nWebhookUrl();
console.log('[HealthManager] ✅ Usando URL do N8N para webhook:', webhookUrl);

const webhookConfig = {
  enabled: true,
  url: webhookUrl,
  // ...
};
```

#### `evolution-api.ts`

**Antes:**
```typescript
body: JSON.stringify({
  instanceName: this.config.instanceName,
  integration: 'WHATSAPP-BAILEYS',
  token: this.config.apiKey,
  webhook_url: 'https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook',
  // ...
})
```

**Depois:**
```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

// ✅ CORREÇÃO: Usar URL do N8N (não Supabase Functions)
const webhookUrl = await getN8nWebhookUrl();
console.log('[EvolutionAPI] ✅ Usando URL do N8N para webhook:', webhookUrl);

body: JSON.stringify({
  instanceName: this.config.instanceName,
  integration: 'WHATSAPP-BAILEYS',
  token: this.config.apiKey,
  webhook_url: webhookUrl,
  // ...
})
```

#### `WhatsAppIntegrationConfig.tsx`

Atualizado para usar a função helper centralizada:

```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

// Alias para manter compatibilidade com código existente
const getWebhookUrl = getN8nWebhookUrl;
```

---

## 📋 Arquivos Modificados

1. ✅ `src/core/helpers/getN8nWebhookUrl.ts` (NOVO)
2. ✅ `src/integrations/evolution/services/legacy/HealthManager.ts`
3. ✅ `src/integrations/evolution/lib/evolution-api.ts`
4. ✅ `src/modules/plataforma/integracoes/nicho/madereira/components/whatsapp/WhatsAppIntegrationConfig.tsx`

---

## ✅ Verificação

Todas as URLs hardcoded do Supabase Functions foram removidas e substituídas pela função helper centralizada que:

- ✅ Prioriza variável de ambiente `VITE_N8N_WEBHOOK_URL`
- ✅ Usa URL padrão do N8N como fallback
- ✅ **NUNCA** retorna URL do Supabase Functions
- ✅ Inclui logs para rastreamento

---

## 🎯 Próximos Passos

1. ✅ Testar criação de instância via `HealthManager`
2. ✅ Testar criação de instância via `EvolutionAPI`
3. ✅ Verificar logs para confirmar uso da URL correta
4. ✅ Configurar `VITE_N8N_WEBHOOK_URL` no `.env` se necessário

---

## 📝 Notas

- A função helper é **assíncrona** para permitir futuras extensões (ex: buscar do banco)
- Todos os logs incluem prefixo `[getN8nWebhookUrl]` para facilitar rastreamento
- A URL padrão é hardcoded mas pode ser facilmente alterada se necessário

