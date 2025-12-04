# Configuração do Workflow N8N - Evolution API Setup

## ⚠️ PROBLEMA IDENTIFICADO

O webhook N8N está retornando apenas:

```json
{
  "message": "Workflow was started"
}
```

Mas o sistema precisa receber os dados completos da Evolution API.

---

## ✅ CONFIGURAÇÃO CORRETA DO N8N

### 1. Estrutura do Workflow

```
[Webhook] → [Switch] → [Evolution API] → [Respond to Webhook]
```

**IMPORTANTE:** O workflow DEVE ter um nó "Respond to Webhook" no final para retornar os dados.

### 2. Nó Webhook (Trigger)

- **Método:** POST
- **Caminho:** `/evolution-setup` (ou qualquer outro)
- **Responder:** DESMARCAR "Respond Immediately"
- **Response Mode:** "When Last Node Finishes"

### 3. Nó Switch

Configurar para rotear baseado em `action`:

```javascript
// Rota 1: CREATE
{{ $json.body.action === 'create' }}

// Rota 2: CONNECT  
{{ $json.body.action === 'connect' }}

// Rota 3: SETTINGS
{{ $json.body.action === 'settings' }}

// Rota 4: WEBHOOKS
{{ $json.body.action === 'webhooks' }}

// Rota 5: FIND_CONTACTS
{{ $json.body.action === 'find_contacts' }}

// Rota 6: IMPORT_MESSAGES
{{ $json.body.action === 'import_messages' }}
```

### 4. Nó HTTP Request - CREATE INSTANCE

**Configuração:**

- **Method:** POST
- **URL:** `https://sua-evolution-api.com/instance/create`
- **Authentication:** Header Auth
  - **Name:** `apikey`
  - **Value:** `SUA_API_KEY_EVOLUTION`

**Body (JSON):**

```json
{
  "instanceName": "={{ $json.body.instance_name }}",
  "token": "{{ $json.body.instance_name }}",
  "qrcode": true,
  "integration": "WHATSAPP-BAILEYS"
}
```

**Response:**
Este nó retornará algo como:

```json
[
  {
    "instance": {
      "instanceName": "teste",
      "instanceId": "3875a867-9963-41d5-80ac-57a0448649ea",
      "integration": "WHATSAPP-BAILEYS",
      "status": "close"
    },
    "hash": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "webhook": {...},
    "settings": {...}
  }
]
```

### 5. Nó "Respond to Webhook" (CRÍTICO!)

**ESTE É O MAIS IMPORTANTE!**

Depois do nó da Evolution API, adicione um nó "Respond to Webhook":

**Configuração:**

- **Respond With:** First Incoming Item
- **Status Code:** 200

**Ou configurar manualmente o body:**

```json
{
  "success": true,
  "data": {{ $json }}
}
```

Se quiser retornar exatamente o array da Evolution:

```json
{{ JSON.stringify([$json]) }}
```

---

## 📝 EXEMPLO COMPLETO DE WORKFLOW

### Para CREATE INSTANCE

```
1. Webhook (POST)
   ↓
2. Switch (check action)
   ↓ (action === 'create')
3. HTTP Request - Evolution API
   POST /instance/create
   Body: {
     "instanceName": "={{ $json.body.instance_name }}",
     "token": "{{ $json.body.instance_name }}",
     "qrcode": true
   }
   ↓
4. Respond to Webhook
   Body: {{ $json }}
   Status: 200
```

---

### 9. Nó HTTP Request - FIND CONTACTS (Buscar Contatos)

**⚠️ CRÍTICO: Este é o endpoint que deve retornar TODOS os contatos!**

**Configuração:**

- **Method:** GET
- **URL:** `{{ $json.body.ev_server_url }}/chat/findContacts/{{ $json.body.ev_instance_name }}`
- **Authentication:** Header Auth
  - **Name:** `apikey`
  - **Value:** `{{ $json.body.ev_api_key_global }}`

**Headers:**

```json
{
  "apikey": "{{ $json.body.ev_api_key_global }}",
  "Content-Type": "application/json"
}
```

**Nota Importante:**

- Este endpoint **NÃO tem paginação** - retorna TODOS os contatos de uma vez
- A resposta é um **array direto** de contatos
- Pode demorar alguns segundos se houver muitos contatos (600+)

**Response Esperado:**

```json
[
  {
    "id": "cmhbc1ddphu64ox4xg0vekasx",
    "remoteJid": "5524999068490@s.whatsapp.net",
    "pushName": "Renata Gerhardt",
    "profilePicUrl": null,
    "createdAt": "2025-10-29T01:44:17.142Z",
    "updatedAt": "2025-10-29T01:45:19.043Z",
    "instanceId": "78a5eaff-ed38-4a86-8766-f9452e8bde1e",
    "isGroup": false,
    "isSaved": true,
    "type": "contact"
  },
  {
    "id": "cmhbc1ddphu5zox4xops3kb4l",
    "remoteJid": "5515998124427@s.whatsapp.net",
    "pushName": "Rebeca Ramos Cazula Gobor",
    "profilePicUrl": "https://pps.whatsapp.net/v/...",
    "createdAt": "2025-10-29T01:44:17.142Z",
    "updatedAt": "2025-10-29T01:45:19.043Z",
    "instanceId": "78a5eaff-ed38-4a86-8766-f9452e8bde1e",
    "isGroup": false,
    "isSaved": true,
    "type": "contact"
  }
  // ... todos os outros 600+ contatos ...
]
```

**⚠️ ATENÇÃO:**
Se o N8N retornar apenas 1 contato ao invés do array completo:

1. Verifique se a URL está correta: `/chat/findContacts/{instanceName}`
2. Verifique se a `apikey` está sendo passada corretamente
3. Verifique se o "Respond to Webhook" está retornando `{{ $json }}` (todo o array)
4. **NÃO use** `{{ $json.json }}` ou `{{ $json[0] }}` - isso retorna apenas 1 item!

---

## 🔧 TESTANDO

### Request de Teste (via Postman/Insomnia)

```json
POST https://seu-n8n.com/webhook/evolution-setup

{
  "action": "create",
  "instance_id": "test-uuid",
  "instance_name": "teste-instance",
  "company_id": "company-uuid",
  "metadata": {
    "setup_id": "setup-uuid",
    "user_id": "user-uuid"
  }
}
```

### Response Esperado

```json
[
  {
    "instance": {
      "instanceName": "teste-instance",
      "instanceId": "3875a867-9963-41d5-80ac-57a0448649ea",
      "integration": "WHATSAPP-BAILEYS",
      "status": "close"
    },
    "hash": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "webhook": {
      "webhookUrl": "",
      "webhookByEvents": false,
      "webhookBase64": true
    },
    "settings": {
      "rejectCall": true,
      "groupsIgnore": true,
      "alwaysOnline": false,
      "readMessages": false,
      "readStatus": false,
      "syncFullHistory": true
    }
  }
]
```

---

## ❌ ERROS COMUNS

### 1. Resposta apenas "Workflow was started"

**Problema:** Webhook configurado com "Respond Immediately"

**Solução:**

- Desmarcar "Respond Immediately" no nó Webhook
- Adicionar nó "Respond to Webhook" no final
- Configurar "Response Mode" como "When Last Node Finishes"

### 2. Resposta vazia

**Problema:** Nó "Respond to Webhook" não conectado

**Solução:** Garantir que todos os caminhos do Switch levem a um "Respond to Webhook"

### 3. Erro 500

**Problema:** Evolution API não respondendo ou credenciais inválidas

**Solução:**

- Verificar URL da Evolution API
- Verificar apikey
- Testar Evolution API diretamente

---

## 📊 LOGS E DEBUG

Para debugar, adicione um nó "Set" antes do "Respond to Webhook":

```javascript
return {
  ...items,
  json: {
    debug: true,
    received_payload: $('Webhook').item.json.body,
    evolution_response: $('Evolution API').item.json,
    final_response: items[0].json
  }
};
```

Isso te mostrará exatamente o que está sendo enviado e recebido em cada etapa.

---

## 🎯 CHECKLIST

- [ ] Webhook com "Respond Immediately" DESMARCADO
- [ ] Switch configurado com todas as ações
- [ ] HTTP Request para Evolution API com credenciais corretas
- [ ] Nó "Respond to Webhook" conectado ao final
- [ ] Testado com Postman/Insomnia
- [ ] Logs verificados (response_payload no banco)
- [ ] Dados sendo salvos no banco de dados
