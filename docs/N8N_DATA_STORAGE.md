# N8N Setup - Mapeamento de Dados

## 📊 O que é salvo em cada etapa

### STEP 1: CREATE INSTANCE

#### Dados retornados pela Evolution API:
```json
{
  "instance": {
    "instanceName": "teste",
    "instanceId": "655ca8b7-c9d3-4ebd-ae5c-e45bffb4fa3e",
    "integration": "WHATSAPP-BAILEYS",
    "status": "close",
    "webhookWaBusiness": null,
    "accessTokenWaBusiness": ""
  },
  "hash": "9C2DCFE9-4D0F-43FD-83B2-C72706793630",
  "webhook": {
    "webhookUrl": "",
    "webhookByEvents": false,
    "webhookBase64": true
  },
  "websocket": {},
  "rabbitmq": {},
  "nats": {},
  "sqs": {},
  "settings": {
    "rejectCall": true,
    "msgCall": "",
    "groupsIgnore": true,
    "alwaysOnline": false,
    "readMessages": false,
    "readStatus": false,
    "syncFullHistory": true,
    "wavoipToken": ""
  }
}
```

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_instances`

| Campo | Origem | Exemplo | Observação |
|-------|--------|---------|------------|
| `instance_name` | Frontend input | `"teste"` | Nome digitado pelo usuário |
| `instance_key` | `response.hash` | `"9C2DCFE9-4D0F-43FD-83B2-C72706793630"` | ✅ Hash da Evolution |
| `status` | `response.instance.status` | `"disconnected"` | ✅ Convertido: close → disconnected |
| `phone_number` | - | `null` | ⏳ Será preenchido no Step 2 |
| `webhook_url` | - | `null` | ⏳ Será preenchido no Step 4 |
| `is_active` | Frontend | `true` | Sempre true ao criar |
| `created_by` | Auth | UUID | ID do usuário logado |

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

**Campo:** `step_create_data` (JSONB)

```json
{
  "instance_name": "teste",
  "instance_scope": "global",
  "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
  "scope_set_id": null,
  "user_access_type": "all",
  "allowed_roles": ["admin", "superadmin"],
  "allowed_users": [],
  "created_at": "2025-10-27T22:42:22.210Z",
  "ev_instance_id": "655ca8b7-c9d3-4ebd-ae5c-e45bffb4fa3e",
  "ev_hash": "9C2DCFE9-4D0F-43FD-83B2-C72706793630",
  "ev_integration": "WHATSAPP-BAILEYS",
  "ev_status": "close",
  "ev_webhook_wa_business": null,
  "ev_access_token_wa_business": "",
  "ev_settings": {
    "rejectCall": true,
    "msgCall": "",
    "groupsIgnore": true,
    "alwaysOnline": false,
    "readMessages": false,
    "readStatus": false,
    "syncFullHistory": true,
    "wavoipToken": ""
  },
  "ev_webhook": {
    "webhookUrl": "",
    "webhookByEvents": false,
    "webhookBase64": true
  },
  "ev_websocket": {},
  "ev_rabbitmq": {},
  "ev_nats": {},
  "ev_sqs": {},
  "ev_qrcode": {
    "pairingCode": null,
    "code": "2@AD17o/...",
    "base64": "data:image/png;base64,iVBORw0KG...",
    "count": 1
  }
}
```

**Legenda:**
- Campos **sem prefixo** (ex: `instance_name`, `company_id`): Dados do nosso sistema
- Campos **com prefixo `ev_`** (ex: `ev_instance_id`, `ev_hash`): Dados retornados pela Evolution API

**⚠️ Nota sobre QR Code:**
- O campo `ev_qrcode` é **opcional** e só será incluído se a Evolution API retornar o QR Code durante a criação da instância
- Quando presente, o sistema automaticamente exibirá o QR Code na etapa de conexão
- Se não vier na criação, o QR Code será gerado na etapa `CONNECT INSTANCE`

**Outros campos:**
- `step_create_status`: `"completed"`
- `step_create_completed_at`: Timestamp automático
- `step_create_error`: `null` (se sucesso)

---

### STEP 2: CONNECT INSTANCE (QR Code)

#### Dados esperados do N8N:

**Durante geração do QR:**
```json
{
  "success": true,
  "qrCode": "data:image/png;base64,iVBORw0KGgo...",
  "message": "QR Code gerado com sucesso"
}
```

**Após conexão bem-sucedida:**
```json
{
  "success": true,
  "status": "open",
  "phoneNumber": "5511999999999",
  "message": "Instância conectada"
}
```

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_instances`

| Campo | Origem | Exemplo | Observação |
|-------|--------|---------|------------|
| `status` | `response.status` | `"connected"` | ✅ Atualizado: open → connected |
| `phone_number` | `response.phoneNumber` | `"5511999999999"` | ✅ Número conectado |

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

**Campo:** `step_connect_data` (JSONB)

```json
{
  "qr_generated": true,
  "connected_at": "2025-10-27T22:45:00.000Z",
  "phone_number": "5511999999999",
  "status": "open"
}
```

**Campo:** `step_connect_qr_code`
```
data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...
```

**Outros campos:**
- `step_connect_status`: `"completed"`
- `step_connect_completed_at`: Timestamp automático
- `step_connect_error`: `null` (se sucesso)

---

### STEP 3: CONFIGURE SETTINGS

#### Dados esperados do N8N:

```json
{
  "success": true,
  "settings": {
    "rejectCall": true,
    "msgCall": "Não aceitamos chamadas",
    "groupsIgnore": true,
    "alwaysOnline": true,
    "readMessages": true,
    "readStatus": true,
    "syncFullHistory": true
  },
  "message": "Settings atualizados com sucesso"
}
```

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

**Campo:** `step_settings_data` (JSONB)

```json
{
  "settings_applied": {
    "rejectCall": true,
    "msgCall": "Não aceitamos chamadas",
    "groupsIgnore": true,
    "alwaysOnline": true,
    "readMessages": true,
    "readStatus": true,
    "syncFullHistory": true
  },
  "applied_at": "2025-10-27T22:50:00.000Z"
}
```

**Outros campos:**
- `step_settings_status`: `"completed"`
- `step_settings_completed_at`: Timestamp automático

---

### STEP 4: CONFIGURE WEBHOOKS

#### Dados esperados do N8N:

```json
{
  "success": true,
  "webhook": {
    "webhookUrl": "https://sua-api.com/webhook/evolution",
    "webhookByEvents": true,
    "events": [
      "MESSAGES_UPSERT",
      "MESSAGES_UPDATE",
      "CONNECTION_UPDATE",
      "QRCODE_UPDATED"
    ]
  },
  "message": "Webhook configurado com sucesso"
}
```

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_instances`

| Campo | Origem | Exemplo |
|-------|--------|---------|
| `webhook_url` | `response.webhook.webhookUrl` | `"https://sua-api.com/webhook/evolution"` |

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

**Campo:** `step_webhooks_data` (JSONB)

```json
{
  "webhook_url": "https://sua-api.com/webhook/evolution",
  "events": [
    "MESSAGES_UPSERT",
    "MESSAGES_UPDATE",
    "CONNECTION_UPDATE",
    "QRCODE_UPDATED"
  ],
  "webhookByEvents": true,
  "configured_at": "2025-10-27T22:55:00.000Z"
}
```

**Outros campos:**
- `step_webhooks_status`: `"completed"`
- `step_webhooks_completed_at`: Timestamp automático

---

### STEP 5: IMPORT CONTACTS (find_contacts)

#### Dados esperados do N8N:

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
  // ... mais contatos
]
```

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

| Campo | Origem | Exemplo |
|-------|--------|---------|
| `step_contacts_total` | Contagem total da API | `150` |
| `step_contacts_imported` | Contagem na tabela | `150` |

**Campo:** `step_contacts_data` (JSONB) - **AGORA APENAS METADADOS**

```json
{
  "total": 150,
  "imported": 150,
  "updated": 5,
  "added": 10,
  "deleted": 2,
  "reactivated": 1,
  "from_api": 150
}
```

**Nota:** Os contatos completos **não são mais salvos** no JSONB. Eles são salvos na tabela dedicada `mod_comercial_atendimento_whatsapp_contacts`.

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_contacts` (NOVO)

**Cada contato é salvo como um registro separado:**

| Campo | Origem | Exemplo |
|-------|--------|---------|
| `instance_id` | Setup | UUID da instância |
| `company_id` | Setup | UUID da empresa |
| `ev_id` | `contact.id` | `"cmhbc1ddphu64ox4xg0vekasx"` ⭐ **Chave única** |
| `ev_remote_jid` | `contact.remoteJid` | `"5524999068490@s.whatsapp.net"` |
| `ev_push_name` | `contact.pushName` | `"Renata Gerhardt"` |
| `ev_profile_pic_url` | `contact.profilePicUrl` | URL ou null |
| `ev_is_group` | `contact.isGroup` | `false` |
| `ev_is_saved` | `contact.isSaved` | `true` |
| `ev_type` | `contact.type` | `"contact"` |
| `is_active` | Sistema | `true` (false se não aparece mais) |
| `last_seen_at` | Sistema | Última vez que apareceu em busca |
| `import_source` | Sistema | `"evolution_api"` ou `"migration"` |

**Outros campos:**
- `step_contacts_status`: `"completed"`
- `step_contacts_completed_at`: Timestamp automático

**Histórico:** Todas as mudanças são registradas em `mod_comercial_atendimento_whatsapp_contacts_history` automaticamente.

---

### STEP 6: IMPORT MESSAGES

#### Dados esperados do N8N:

```json
{
  "success": true,
  "total": 5420,
  "imported": 5420,
  "days": 7,
  "message": "Mensagens importadas com sucesso"
}
```

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

| Campo | Origem | Exemplo |
|-------|--------|---------|
| `step_messages_total` | `response.total` | `5420` |
| `step_messages_imported` | `response.imported` | `5420` |

**Campo:** `step_messages_data` (JSONB)

```json
{
  "import_started_at": "2025-10-27T23:05:00.000Z",
  "import_completed_at": "2025-10-27T23:15:45.000Z",
  "total_messages": 5420,
  "imported_messages": 5420,
  "failed_messages": 0,
  "days_imported": 7,
  "media_imported": true
}
```

**Outros campos:**
- `step_messages_status`: `"completed"`
- `step_messages_completed_at`: Timestamp automático

---

### STEP FINAL: Overall Status

Quando **TODAS** as 6 etapas forem concluídas:

#### 📁 Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`

| Campo | Valor |
|-------|-------|
| `overall_status` | `"completed"` |
| `completed_at` | Timestamp automático |

---

## 🔍 Como consultar os dados salvos

### Ver todas as instâncias:
```sql
SELECT 
  instance_name,
  instance_key,
  status,
  phone_number,
  webhook_url,
  created_at
FROM mod_comercial_atendimento_whatsapp_instances
ORDER BY created_at DESC;
```

### Ver processo de setup completo:
```sql
SELECT 
  i.instance_name,
  s.step_create_status,
  s.step_create_data,
  s.step_connect_status,
  s.step_settings_status,
  s.step_webhooks_status,
  s.step_contacts_total,
  s.step_contacts_imported,
  s.step_messages_total,
  s.step_messages_imported,
  s.overall_status
FROM mod_comercial_atendimento_whatsapp_n8n_setup s
JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = s.instance_id
ORDER BY s.created_at DESC;
```

### Ver contatos importados:
```sql
SELECT 
  c.ev_push_name,
  c.ev_remote_jid,
  c.ev_is_group,
  c.is_active,
  c.last_seen_at,
  i.instance_name,
  c.created_at
FROM mod_comercial_atendimento_whatsapp_contacts c
JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = c.instance_id
WHERE c.instance_id = 'seu-instance-id'
ORDER BY c.last_seen_at DESC;
```

### Ver histórico de um contato:
```sql
SELECT 
  h.change_type,
  h.changed_fields,
  h.changed_at,
  u.email as changed_by
FROM mod_comercial_atendimento_whatsapp_contacts_history h
LEFT JOIN auth.users u ON u.id = h.changed_by
WHERE h.contact_id = 'id-do-contato'
ORDER BY h.changed_at DESC;
```

### Ver logs de comunicação com N8N:
```sql
SELECT 
  action_type,
  success,
  status_code,
  request_payload,
  response_payload,
  duration_ms,
  error_message,
  created_at
FROM mod_comercial_atendimento_whatsapp_n8n_logs
ORDER BY created_at DESC
LIMIT 20;
```

---

## 📈 Benefícios de salvar todos os dados

1. **Auditoria completa** - Histórico de tudo que foi configurado
2. **Debugging** - Facilita identificar problemas
3. **Reconfigurações** - Saber o estado anterior antes de alterar
4. **Relatórios** - Estatísticas de importação (contatos, mensagens)
5. **Rollback** - Possibilidade de reverter configurações
6. **Conformidade** - Registro de quem fez o quê e quando

---

## 🎯 Próximos passos

Agora que o **Step 1 (CREATE)** está salvando todos os dados, precisamos implementar os próximos steps:

- [ ] Step 2: Connect (QR Code)
- [ ] Step 3: Configure Settings
- [ ] Step 4: Configure Webhooks
- [ ] Step 5: Import Contacts
- [ ] Step 6: Import Messages


