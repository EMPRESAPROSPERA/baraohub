# 🔧 Correção: StepConfigureWebhooks usando URL do Supabase Functions

**Data:** 2025-01-10  
**Problema:** `StepConfigureWebhooks.tsx` gerando URL do Supabase Functions  
**Status:** ✅ **CORRIGIDO**

---

## 🔍 Problema Identificado

O arquivo `src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConfigureWebhooks.tsx` estava gerando automaticamente URLs do Supabase Functions:

```typescript
// ❌ ANTES: Gerando URL do Supabase Functions
const generateWebhookUrl = async () => {
  const { data: config } = await supabase
    .from('integration_configs')
    .select('config_data')
    .eq('company_id', companyId)
    .eq('integration_type', 'supabase')
    .single();

  if (config?.config_data?.projectUrl) {
    const baseUrl = config.config_data.projectUrl.replace('https://', '').split('.')[0];
    setWebhookUrl(`https://${baseUrl}.supabase.co/functions/v1/evolution-webhook`);
  }
};
```

---

## ✅ Solução Implementada

Substituído pela função helper centralizada `getN8nWebhookUrl()`:

```typescript
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

// ✅ DEPOIS: Usar URL do N8N
const generateWebhookUrl = async () => {
  try {
    const n8nUrl = await getN8nWebhookUrl();
    console.log('[StepConfigureWebhooks] ✅ Usando URL do N8N:', n8nUrl);
    setWebhookUrl(n8nUrl);
  } catch (error) {
    console.error('[StepConfigureWebhooks] ❌ Erro ao obter URL do N8N:', error);
    // Fallback: deixar vazio para o usuário preencher manualmente
    setWebhookUrl('');
  }
};
```

---

## 📋 Arquivo Modificado

- ✅ `src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConfigureWebhooks.tsx`

---

## ✅ Resultado

Agora o componente `StepConfigureWebhooks`:

- ✅ Usa a função helper centralizada `getN8nWebhookUrl()`
- ✅ Prioriza variável de ambiente `VITE_N8N_WEBHOOK_URL`
- ✅ Usa URL padrão do N8N como fallback
- ✅ **NUNCA** gera URL do Supabase Functions
- ✅ Inclui tratamento de erro com fallback seguro

---

## 🎯 Impacto

- ✅ URLs de webhook sempre apontam para o N8N
- ✅ Consistência em todo o sistema
- ✅ Facilita manutenção futura

