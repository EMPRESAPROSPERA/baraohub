# N8N Setup - Carregamento de Dados entre Steps

## 📊 Visão Geral

Cada step carrega automaticamente os dados salvos nas etapas anteriores para evitar retrabalho e garantir consistência.

---

## STEP 1: CREATE INSTANCE

### 🔽 Dados de Entrada:
- Nome da instância (digitado pelo usuário)

### 💾 Dados Salvos:
```json
{
  // Tabela: mod_comercial_atendimento_whatsapp_instances
  "instance_name": "minha-instancia",
  "instance_key": "HASH-DA-EVOLUTION",
  "status": "disconnected",
  
  // Tabela: mod_comercial_atendimento_whatsapp_n8n_setup.step_create_data
  // Campos da Evolution API (com prefixo ev_)
  "ev_instance_id": "UUID-EVOLUTION",
  "ev_hash": "HASH-DA-EVOLUTION",
  "ev_integration": "WHATSAPP-BAILEYS",
  "ev_status": "close",
  "ev_webhook_wa_business": null,
  "ev_access_token_wa_business": "",
  "ev_settings": {...},
  "ev_webhook": {...},
  "ev_websocket": {},
  "ev_rabbitmq": {},
  "ev_nats": {},
  "ev_sqs": {}
}
```

### ⏭️ Dados Passados para Step 2:
- ✅ `instance_name` (de `step_create_data` - campo do nosso sistema)
- ✅ `ev_instance_id` (de `step_create_data` - campo da Evolution API)
- ✅ `ev_hash` (de `step_create_data` - campo da Evolution API)

---

## STEP 2: CONNECT INSTANCE (QR Code)

### 🔼 Dados Carregados da Step 1:
```javascript
// Linha 69: StepConnectInstance.tsx
instance_name: setupData.step_create_data?.instance_name

// Linha 34-38: Carrega QR Code e status anterior
if (setupData?.step_connect_qr_code) {
  setQrCode(setupData.step_connect_qr_code);
}
if (setupData?.step_connect_data?.status) {
  setConnectionStatus(setupData.step_connect_data.status);
}
```

### 💾 Dados Salvos:
```json
{
  // Tabela: mod_comercial_atendimento_whatsapp_instances
  "status": "connected",
  "phone_number": "5511999999999",
  
  // Tabela: mod_comercial_atendimento_whatsapp_n8n_setup
  "step_connect_qr_code": "data:image/png;base64,...",
  "step_connect_data": {
    "qr_generated": true,
    "connected_at": "2025-10-27T...",
    "phone_number": "5511999999999",
    "status": "open"
  }
}
```

### ⏭️ Dados Passados para Step 3:
- ✅ `instance_name` (de `step_create_data`)
- ✅ `phone_number` (de `step_connect_data`)
- ✅ `status` (de `step_connect_data`)

---

## STEP 3: CONFIGURE SETTINGS

### 🔼 Dados Carregados das Steps Anteriores:
```javascript
// Linha 44-67: StepConfigureSettings.tsx
useEffect(() => {
  if (setupData?.step_create_data?.ev_settings) {
    // Carrega settings retornados pela Evolution no Step 1 (com prefixo ev_)
    const savedSettings = setupData.step_create_data.ev_settings;
    setSettings({
      reject_call: savedSettings.rejectCall ?? true,
      msg_call: savedSettings.msgCall || '...',
      groups_ignore: savedSettings.groupsIgnore ?? true,
      always_online: savedSettings.alwaysOnline ?? true,
      read_messages: savedSettings.readMessages ?? false,
      read_status: savedSettings.readStatus ?? false,
      sync_full_history: savedSettings.syncFullHistory ?? true,
    });
  } else if (setupData?.step_settings_data?.settings_applied) {
    // Se já configurou anteriormente, carrega da step 3
    const savedSettings = setupData.step_settings_data.settings_applied;
    setSettings({...});
  }
}, [setupData]);

// Linha 60: Usa instance_name do Step 1
instance_name: setupData.step_create_data?.instance_name
```

### 💾 Dados Salvos:
```json
{
  "step_settings_data": {
    "settings_applied": {
      "rejectCall": true,
      "msgCall": "Mensagem customizada",
      "groupsIgnore": true,
      "alwaysOnline": true,
      "readMessages": false,
      "readStatus": false,
      "syncFullHistory": true
    },
    "applied_at": "2025-10-27T..."
  }
}
```

### ⏭️ Dados Passados para Step 4:
- ✅ `instance_name` (de `step_create_data`)
- ✅ `settings` (de `step_settings_data`)

---

## STEP 4: CONFIGURE WEBHOOKS

### 🔼 Dados Carregados das Steps Anteriores:
```javascript
// Linha 32-42: StepConfigureWebhooks.tsx
useEffect(() => {
  if (setupData?.step_webhooks_data?.webhook_url) {
    // Carrega webhook se já foi configurado
    setWebhookUrl(setupData.step_webhooks_data.webhook_url);
  } else if (setupData?.step_create_data?.ev_webhook?.webhookUrl) {
    // Carrega webhook retornado no Step 1 (com prefixo ev_)
    setWebhookUrl(setupData.step_create_data.ev_webhook.webhookUrl);
  } else {
    // Gera URL padrão baseado no instance_name
    const defaultUrl = `${window.location.origin}/api/webhooks/evolution/${setupData?.step_create_data?.instance_name}`;
    setWebhookUrl(defaultUrl);
  }
}, [setupData]);

// Linha 62: Usa instance_name do Step 1
instance_name: setupData.step_create_data?.instance_name

// Linha 64: Usa webhook_url carregado
webhook_url: webhookUrl
```

### 💾 Dados Salvos:
```json
{
  // Tabela: mod_comercial_atendimento_whatsapp_instances
  "webhook_url": "https://...",
  
  // Tabela: mod_comercial_atendimento_whatsapp_n8n_setup
  "step_webhooks_data": {
    "webhook_url": "https://...",
    "events": [...],
    "webhookByEvents": true,
    "configured_at": "2025-10-27T..."
  }
}
```

### ⏭️ Dados Passados para Step 5:
- ✅ `instance_name` (de `step_create_data`)
- ✅ `webhook_url` (de `step_webhooks_data`)

---

## STEP 5: IMPORT CONTACTS

### 🔼 Dados Carregados das Steps Anteriores:
```javascript
// Linha 32-37: StepImportContacts.tsx
useEffect(() => {
  if (setupData?.step_contacts_total && setupData?.step_contacts_imported) {
    const calc = Math.round((setupData.step_contacts_imported / setupData.step_contacts_total) * 100);
    setProgress(calc);
  }
}, [setupData]);

// Linha 57: Usa instance_name do Step 1
instance_name: setupData.step_create_data?.instance_name
```

### 💾 Dados Salvos:
```json
{
  "step_contacts_total": 150,
  "step_contacts_imported": 150,
  "step_contacts_data": {
    "import_started_at": "2025-10-27T...",
    "import_completed_at": "2025-10-27T...",
    "total_contacts": 150,
    "imported_contacts": 150,
    "failed_contacts": 0
  }
}
```

### ⏭️ Dados Passados para Step 6:
- ✅ `instance_name` (de `step_create_data`)
- ✅ `contacts_total` (de `step_contacts_total`)
- ✅ `contacts_imported` (de `step_contacts_imported`)

---

## STEP 6: IMPORT MESSAGES

### 🔼 Dados Carregados das Steps Anteriores:
```javascript
// Linha 35-40: StepImportMessages.tsx
useEffect(() => {
  if (setupData?.step_messages_total && setupData?.step_messages_imported) {
    const calc = Math.round((setupData.step_messages_imported / setupData.step_messages_total) * 100);
    setProgress(calc);
  }
}, [setupData]);

// Linha 60: Usa instance_name do Step 1
instance_name: setupData.step_create_data?.instance_name
```

### 💾 Dados Salvos:
```json
{
  "step_messages_total": 5420,
  "step_messages_imported": 5420,
  "step_messages_data": {
    "import_started_at": "2025-10-27T...",
    "import_completed_at": "2025-10-27T...",
    "total_messages": 5420,
    "imported_messages": 5420,
    "failed_messages": 0,
    "days_imported": 7,
    "media_imported": true
  }
}
```

---

## 🔄 Fluxo Completo de Dados

```
STEP 1 (CREATE)
  ├─ Salva: instance_name, hash, instanceId, settings, webhook
  │
  ├─→ STEP 2 (CONNECT)
  │     Usa: instance_name
  │     Salva: qr_code, phone_number, status
  │
  ├─→ STEP 3 (SETTINGS)
  │     Usa: instance_name, ev_settings (do step 1)
  │     Salva: settings_applied
  │
  ├─→ STEP 4 (WEBHOOKS)
  │     Usa: instance_name, ev_webhook (do step 1)
  │     Salva: webhook_url, events
  │
  ├─→ STEP 5 (CONTACTS)
  │     Usa: instance_name
  │     Salva: contacts_total, contacts_imported
  │
  └─→ STEP 6 (MESSAGES)
        Usa: instance_name
        Salva: messages_total, messages_imported
```

---

## ✅ Status Atual - O que está carregando?

| Step | Carrega dados anteriores? | Detalhes |
|------|---------------------------|----------|
| **Step 1** | ❌ Não (é o primeiro) | - |
| **Step 2** | ✅ SIM | `instance_name`, `qr_code`, `status` |
| **Step 3** | ✅ SIM | `instance_name`, `settings` (do step 1 e step 3) |
| **Step 4** | ✅ SIM | `instance_name`, `webhook` (do step 1 e step 4) |
| **Step 5** | ✅ SIM | `instance_name`, `progress` (total/imported) |
| **Step 6** | ✅ SIM | `instance_name`, `progress` (total/imported) |

---

## 🎯 Benefícios

1. **Sem retrabalho** - Dados digitados/configurados uma vez
2. **Consistência** - Sempre usa o mesmo `instance_name`
3. **Retomada** - Se fechar e voltar, carrega estado anterior
4. **Progress tracking** - Mostra progresso de importações
5. **Pré-preenchimento** - Settings e webhooks vêm com valores salvos

---

## 📝 Exemplo Prático

1. **Step 1:** Usuário cria instância "producao-2024"
   - Sistema salva nome, ev_hash, ev_settings padrão (todos com prefixo ev_)
   
2. **Step 2:** Abre automaticamente com nome "producao-2024"
   - Não precisa digitar novamente
   - Usa ev_hash para autenticação
   
3. **Step 3:** Settings já vêm pré-preenchidos com valores do Step 1 (ev_settings)
   - Usuário pode manter ou alterar
   
4. **Step 4:** Webhook URL gerado automaticamente com "producao-2024"
   - Pode editar se necessário
   - Carrega ev_webhook inicial se disponível
   
5. **Steps 5 e 6:** Progresso salvo em tempo real
   - Se interromper, continua de onde parou

---

## 🚀 Próximo Teste

Crie uma nova instância e observe:
- Step 2 carregará automaticamente o nome
- Step 3 carregará os settings retornados no Step 1
- Step 4 gerará URL automática baseada no nome


