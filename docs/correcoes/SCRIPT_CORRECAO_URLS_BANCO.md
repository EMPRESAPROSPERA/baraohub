# 🔧 Script de Correção: URLs do Webhook N8N no Banco

**Data:** 2025-01-10  
**Status:** ✅ Script Criado

---

## 🐛 Problema

Há setups no banco de dados com URLs incorretas do Supabase Functions:
```
https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook
```

Deveria ser:
```
https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
```

---

## ✅ Solução

### 1. Correção Automática no Código

O código agora detecta automaticamente URLs incorretas e corrige:

**Locais onde a correção é aplicada:**
1. `loadSettingsAndWebhooks` - Ao carregar configurações
2. `handleImportContacts` - Ao importar contatos
3. `handleTestConnection` - Ao testar conexão

**Lógica:**
```typescript
if (webhookUrl.includes('supabase.co/functions/v1/whatsapp-webhook')) {
  // Corrigir automaticamente
  webhookUrl = await getWebhookUrl(); // Retorna URL do N8N
  // Atualizar no banco
  await supabase.update({ n8n_webhook_url: webhookUrl });
}
```

### 2. Script SQL para Correção em Massa

Execute o script SQL para corrigir todos os setups de uma vez:

**Arquivo:** `supabase/migrations/20250110000001_fix_n8n_webhook_urls.sql`

**Como executar:**

#### Opção 1: Via Supabase Dashboard
1. Acesse o Supabase Dashboard
2. Vá em **SQL Editor**
3. Cole o conteúdo do arquivo de migração
4. Execute

#### Opção 2: Via CLI
```bash
supabase db push
```

#### Opção 3: Executar SQL Manualmente
```sql
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET 
  n8n_webhook_url = 'https://webhookn8n.chatprospero.com.br/webhook/evolution-setup',
  updated_at = NOW()
WHERE 
  n8n_webhook_url LIKE '%supabase.co/functions/v1/whatsapp-webhook%'
  OR n8n_webhook_url LIKE '%supabase.co/functions/v1/evolution-webhook%'
  OR n8n_webhook_url LIKE '%/functions/v1/whatsapp-webhook%';
```

---

## 🔍 Verificação

### 1. Verificar URLs no Banco

```sql
SELECT 
  id,
  instance_id,
  n8n_webhook_url,
  CASE 
    WHEN n8n_webhook_url LIKE '%supabase.co/functions%' THEN '❌ INCORRETA'
    WHEN n8n_webhook_url LIKE '%webhookn8n.chatprospero.com.br%' THEN '✅ CORRETA'
    ELSE '⚠️ VERIFICAR'
  END as status_url
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE n8n_webhook_url IS NOT NULL
ORDER BY created_at DESC;
```

### 2. Contar URLs Incorretas

```sql
SELECT COUNT(*) as total_incorretas
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE n8n_webhook_url LIKE '%supabase.co/functions%';
```

**Resultado esperado:** `0` (zero)

### 3. Contar URLs Corretas

```sql
SELECT COUNT(*) as total_corretas
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE n8n_webhook_url LIKE '%webhookn8n.chatprospero.com.br%';
```

---

## 📋 Checklist

- [x] Código detecta e corrige automaticamente
- [x] Script SQL criado para correção em massa
- [ ] Executar script SQL no banco
- [ ] Verificar se todas as URLs foram corrigidas
- [ ] Testar importação de contatos

---

## 🎯 Resultado Esperado

Após a correção:

1. **Todas as URLs no banco** devem ser:
   ```
   https://webhookn8n.chatprospero.com.br/webhook/evolution-setup
   ```

2. **Nenhuma URL** deve ser:
   ```
   https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook
   ```

3. **Importação de contatos** deve funcionar corretamente

---

## ⚠️ Notas Importantes

1. **Backup:** Faça backup do banco antes de executar o script
2. **Teste:** Teste em ambiente de desenvolvimento primeiro
3. **Monitoramento:** Monitore os logs após a correção
4. **Prevenção:** O código agora previne que novas URLs incorretas sejam salvas

---

## 📚 Referências

- `supabase/migrations/20250110000001_fix_n8n_webhook_urls.sql`
- `docs/correcoes/CORRECAO_URL_WEBHOOK_N8N.md`
- `src/modules/plataforma/integracoes/nicho/madereira/components/whatsapp/WhatsAppIntegrationConfig.tsx`

