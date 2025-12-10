# 🔍 Diagnóstico: Erro "Failed to fetch" na Importação de Contatos

**Data:** 2025-01-10  
**Erro:** `Failed to fetch` ao importar contatos  
**Status:** ✅ Tratamento de erros melhorado

---

## 🎯 Possíveis Causas

### 1. **URL do Webhook Inválida ou Inacessível** ⚠️
**Sintoma:** `Failed to fetch` imediatamente  
**Causas:**
- URL do webhook N8N não configurada corretamente
- URL malformada (sem `http://` ou `https://`)
- Servidor N8N não está acessível
- URL aponta para localhost em produção

**Como verificar:**
```typescript
// No console do navegador
console.log('Webhook URL:', n8nWebhookUrl);
// Verificar se começa com http:// ou https://
```

---

### 2. **Problema de CORS** ⚠️
**Sintoma:** `Failed to fetch` com erro de CORS no console  
**Causas:**
- Servidor N8N não permite requisições do domínio atual
- Headers CORS não configurados no N8N

**Solução:**
- Configurar CORS no N8N para permitir o domínio da aplicação
- Ou usar um proxy/Edge Function do Supabase

---

### 3. **Timeout** ⚠️
**Sintoma:** `Failed to fetch` após alguns segundos  
**Causas:**
- Workflow N8N demora muito para processar
- Servidor N8N está lento ou sobrecarregado

**Solução:**
- Verificar se o workflow N8N está funcionando corretamente
- Otimizar o workflow para processar mais rápido
- Aumentar timeout (atualmente 60 segundos)

---

### 4. **Erro de Rede/Firewall** ⚠️
**Sintoma:** `Failed to fetch` sem detalhes  
**Causas:**
- Problema de conectividade de rede
- Firewall bloqueando requisições
- VPN ou proxy interferindo

**Solução:**
- Verificar conectividade de rede
- Testar em outra rede
- Verificar configurações de firewall

---

### 5. **Webhook N8N Não Configurado** ⚠️
**Sintoma:** `Failed to fetch` com URL vazia ou undefined  
**Causas:**
- `n8nWebhookUrl` não foi configurado
- Setup não foi criado corretamente

**Solução:**
- Verificar se o setup foi criado
- Verificar se `n8n_webhook_url` está preenchido no banco

---

## 🔧 Melhorias Implementadas

### 1. **Validação de URL**
```typescript
// Valida se URL existe e é válida
if (!webhookUrl || typeof webhookUrl !== 'string' || webhookUrl.trim() === '') {
  throw new Error('URL do webhook N8N não fornecida ou inválida');
}

// Valida formato da URL
try {
  url = new URL(webhookUrl);
} catch (urlError) {
  throw new Error(`URL do webhook inválida: ${webhookUrl}`);
}

// Valida protocolo
if (!['http:', 'https:'].includes(url.protocol)) {
  throw new Error(`Protocolo inválido: ${url.protocol}`);
}
```

### 2. **Timeout Configurado**
```typescript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s

response = await fetch(webhookUrl, {
  method: 'POST',
  headers,
  body: JSON.stringify(formattedPayload),
  signal: controller.signal,
});
```

### 3. **Tratamento Específico de Erros**
```typescript
if (fetchError.name === 'AbortError') {
  throw new Error('Timeout ao conectar com o webhook N8N...');
} else if (fetchError.message?.includes('Failed to fetch')) {
  throw new Error('Erro de rede ao conectar...');
} else if (fetchError.message?.includes('CORS')) {
  throw new Error('Erro de CORS...');
}
```

### 4. **Mensagens de Erro Mais Claras**
- Mensagens específicas para cada tipo de erro
- Dicas de como resolver o problema
- Logs detalhados no console

---

## 🧪 Como Diagnosticar

### 1. **Verificar Console do Navegador**
Abra o DevTools (F12) e procure por:
```
[n8nSetupService] ❌ Erro ao enviar requisição
```

### 2. **Verificar URL do Webhook**
```sql
-- No Supabase Dashboard
SELECT 
  id,
  instance_id,
  n8n_webhook_url,
  step_contacts_status
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE instance_id = 'SEU_INSTANCE_ID';
```

### 3. **Testar URL Manualmente**
```bash
# No terminal (substitua pela URL real)
curl -X POST https://seu-n8n.com/webhook/find_contacts \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

### 4. **Verificar Logs do N8N**
- Acesse o dashboard do N8N
- Verifique se a requisição chegou
- Verifique se há erros no workflow

### 5. **Verificar Network Tab**
No DevTools → Network:
- Ver se a requisição aparece
- Ver status code (200, 404, 500, etc.)
- Ver se há erro de CORS
- Ver tempo de resposta

---

## 📋 Checklist de Diagnóstico

- [ ] URL do webhook está configurada?
- [ ] URL começa com `http://` ou `https://`?
- [ ] URL está acessível (testar no navegador)?
- [ ] Servidor N8N está rodando?
- [ ] Workflow N8N está ativo?
- [ ] CORS está configurado no N8N?
- [ ] Não há firewall bloqueando?
- [ ] Setup foi criado corretamente?
- [ ] `n8n_webhook_url` está preenchido no banco?

---

## 🔍 Logs Esperados

### Sucesso:
```
[n8nSetupService] 📤 Enviando requisição ao webhook N8N
[n8nSetupService] 🔄 Fazendo fetch para: https://...
[n8nSetupService] 📥 Resposta recebida: { status: 200, ok: true }
[n8nSetupService] ✅ Resposta JSON recebida
[n8nSetupService] 📥 Processando contatos recebidos do N8N...
[n8nSetupService] ✅ Contatos processados: X adicionados, Y atualizados
```

### Erro:
```
[n8nSetupService] ❌ Erro ao enviar requisição: {
  error: "Erro de rede ao conectar...",
  webhookUrl: "https://...",
  action: "import_contacts"
}
```

---

## ✅ Próximos Passos

1. Verificar logs no console do navegador
2. Verificar URL do webhook no banco de dados
3. Testar URL manualmente
4. Verificar se o workflow N8N está funcionando
5. Verificar configurações de CORS

---

## 📝 Notas

- O erro "Failed to fetch" é genérico e pode ter várias causas
- As melhorias implementadas agora fornecem mensagens mais específicas
- Sempre verifique o console do navegador para logs detalhados
- Verifique a aba Network no DevTools para ver a requisição HTTP

