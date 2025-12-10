# 🔧 Correção: Erro 400 em Métricas e Processamento de Contatos

**Data:** 2025-01-10  
**Status:** ✅ Corrigido

---

## 🐛 Problemas Identificados

### 1. Erro 400 na Tabela de Métricas
**Erro:**
```
Failed to load resource: the server responded with a status of 400
soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_whatsapp_metrics?select=*&integration_id=eq.f5e44ae9-1db3-47c3-8659-414043e98b55
```

**Causa:**
- A query estava usando `integration_id` mas a tabela `mod_comercial_atendimento_whatsapp_metrics` usa `instance_id`
- A coluna `integration_id` não existe na tabela

**Correção:**
```typescript
// ❌ Antes
.eq('integration_id', activeIntegration.id)

// ✅ Depois
.eq('instance_id', activeIntegration.id)
```

**Arquivo:** `src/integrations/evolution/hooks/useWhatsAppIntegration.ts`

---

### 2. Processamento de Contatos (4009 contatos)

**Situação:**
- N8N está retornando 4009 contatos corretamente
- Formato dos dados está correto (com `remoteJid`, `pushName`, etc.)
- Mas precisamos garantir que todos sejam processados e salvos

**Melhorias Implementadas:**

1. **Logs Detalhados:**
   - Log do formato dos dados recebidos
   - Log do número de contatos processados
   - Log de erros específicos

2. **Tratamento de Diferentes Formatos:**
   ```typescript
   // A resposta pode vir em diferentes formatos:
   // 1. Array direto: [{ remoteJid: "...", pushName: "...", ... }]
   // 2. Objeto com contacts: { contacts: [...], total: 4009 }
   // 3. Objeto com data: { data: [...], total: 4009 }
   ```

3. **Validação Antes de Processar:**
   - Verifica se é array
   - Extrai array de objetos aninhados se necessário
   - Valida se há contatos para processar

**Arquivo:** `src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts`

---

## 📋 Estrutura dos Dados Recebidos

Os contatos estão vindo no formato correto:

```json
{
  "id": "cmiyz74wd00jioc4xku6cl0gk",
  "remoteJid": "5511947683656@s.whatsapp.net",
  "pushName": "Angela Maria Coelho",
  "profilePicUrl": "https://...",
  "createdAt": "2025-12-09T19:31:01.642Z",
  "updatedAt": "2025-12-09T19:31:36.119Z",
  "instanceId": "542fc955-c67c-48d7-8666-0dddde593029",
  "isGroup": false,
  "isSaved": true,
  "type": "contact"
}
```

A função `processAndSaveContacts` já está preparada para processar este formato:

```typescript
const remoteJid = contact.remoteJid || contact.remote_jid || contact.jid || '';
const pushName = contact.pushName || contact.push_name || contact.name || null;
const profilePicUrl = contact.profilePicUrl || contact.profile_pic_url || null;
// ... etc
```

---

## ✅ Verificações

### 1. Verificar se os Contatos Foram Salvos

```sql
-- No Supabase Dashboard
SELECT 
  COUNT(*) as total_contatos,
  COUNT(*) FILTER (WHERE is_active = true) as ativos,
  COUNT(*) FILTER (WHERE ev_is_group = true) as grupos,
  COUNT(*) FILTER (WHERE ev_is_group = false) as individuais
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE instance_id = '542fc955-c67c-48d7-8666-0dddde593029';
```

### 2. Verificar Logs no Console

Após importar, você deve ver logs como:

```
[n8nSetupService] 📥 Processando contatos da resposta N8N: {
  action: "import_contacts",
  hasData: true,
  isArray: true,
  dataType: "object",
  dataKeys: "Array[4009]"
}
[n8nSetupService] ✅ Processando 4009 contatos...
[n8nSetupService] 📊 Processando 4009 contatos...
[n8nSetupService] 💾 Salvando 4009 contatos na tabela...
[n8nSetupService] ✅ Contatos processados: X adicionados, Y atualizados, 0 erros
```

### 3. Verificar Métricas

O erro 400 não deve mais aparecer. A query agora usa `instance_id` corretamente.

---

## 🔍 Próximos Passos

1. **Testar Importação:**
   - Clique em "Importar Contatos"
   - Verifique os logs no console
   - Verifique se os 4009 contatos foram salvos

2. **Verificar Métricas:**
   - A página não deve mais mostrar erro 400
   - As métricas devem carregar corretamente (se existirem)

3. **Monitorar Performance:**
   - 4009 contatos podem demorar alguns segundos para processar
   - O processamento é feito em lotes de 100 contatos
   - Verifique se não há timeout

---

## 📝 Notas

- A função `processAndSaveContacts` processa contatos em lotes de 100 para melhor performance
- Contatos duplicados são atualizados (upsert) baseado em `instance_id` + `ev_remote_jid`
- O processamento é assíncrono e não bloqueia a UI
- Logs detalhados ajudam a diagnosticar problemas

---

## 🎯 Resumo das Correções

1. ✅ **Erro 400 em Métricas:** Corrigido uso de `integration_id` → `instance_id`
2. ✅ **Processamento de Contatos:** Melhorado tratamento de diferentes formatos de resposta
3. ✅ **Logs Detalhados:** Adicionados logs para facilitar diagnóstico
4. ✅ **Validação:** Validação melhorada antes de processar contatos

