# N8N Setup - Exemplos de Payloads

## ORDEM DAS ETAPAS:
1. **CREATE** - Criar Instância
2. **SETTINGS** - Configurar Settings
3. **WEBHOOKS** - Configurar Webhooks
4. **CONNECT** - Conectar via QR Code
5. **IMPORT_CONTACTS** - Importar Contatos
6. **IMPORT_MESSAGES** - Importar Mensagens

---

## 1. CREATE INSTANCE (Criar Instância)

### Request (Frontend → N8N)
```json
{
  "action": "create",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580"
  }
}
```

**Estrutura do Payload:**
- **`action`**: Controle do nosso sistema - indica qual etapa executar
- **`instance_id`**: Controle do nosso sistema - ID da instância no nosso banco
- **`metadata`**: Controle do nosso sistema - informações de rastreamento do setup
- **`data`**: Dados para Evolution API - contém:
  - **Campos do nosso sistema (sem prefixo):** `instance_name`, `company_id`
  - **Campos da Evolution API (com prefixo ev_):** `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_status`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_settings`, `ev_webhook`
  - **Campos de controle:** `action_type`, `days`, `import_media`, `import_all`

**Nota:** 
- Na primeira execução (CREATE), o campo `data` contém apenas `instance_name` e `company_id`
- Após a criação, o `executeSetupStep` busca dados do `step_create_data` e inclui automaticamente no `data` com prefixo `ev_`: `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_status`
- Todos os campos da Evolution API são padronizados com prefixo `ev_` tanto no banco quanto no payload enviado ao N8N

### Response (N8N → Frontend)
```json
[
  {
    "instance": {
      "instanceName": "minha-instancia",
      "instanceId": "3875a867-9963-41d5-80ac-57a0448649ea",
      "integration": "WHATSAPP-BAILEYS",
      "webhookWaBusiness": null,
      "accessTokenWaBusiness": "",
      "status": "close"
    },
    "hash": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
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
    },
    "qrcode": {
      "pairingCode": null,
      "code": "2@AD17o/...",
      "base64": "data:image/png;base64,iVBORw0KG...",
      "count": 1
    }
  }
]
```

**⚠️ Nota sobre QR Code na Criação:**
- O campo `qrcode` é **opcional** e pode ou não vir na resposta da criação
- Quando presente, o frontend armazena em `step_create_data.ev_qrcode` para uso posterior
- O componente de conexão verifica automaticamente se há QR Code já disponível
- Se não vier na criação, será gerado na etapa `CONNECT INSTANCE`

### O que o Frontend faz com o Response:

1. **Extrai os dados principais:**
   - `instanceId`: ID da instância na Evolution API
   - `hash`: Chave/token de autenticação
   - `status`: Status da instância (close = disconnected)
   - `integration`: Tipo de integração (WHATSAPP-BAILEYS)

2. **Atualiza a tabela `mod_comercial_atendimento_whatsapp_instances`:**
   ```sql
   UPDATE mod_comercial_atendimento_whatsapp_instances 
   SET 
     instance_key = '37B312C4-E0E4-4881-901A-FF27AAA4D918',
     status = 'disconnected'
   WHERE id = '12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45'
   ```

3. **Atualiza a tabela `mod_comercial_atendimento_whatsapp_n8n_setup`:**
   ```sql
   UPDATE mod_comercial_atendimento_whatsapp_n8n_setup 
   SET 
     step_create_status = 'completed',
     step_create_data = {
      "instance_name": "minha-instancia",
      "ev_instance_id": "3875a867-9963-41d5-80ac-57a0448649ea",
      "ev_hash": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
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
       },
       "created_at": "2025-10-27T22:00:00.000Z"
     },
     step_create_completed_at = NOW()
   WHERE id = '8a3f9d2e-1234-5678-9abc-def012345678'
   ```
   
   **Nota:** O campo `ev_qrcode` só é incluído se vier na resposta da Evolution API.

---

## 2. CONFIGURE SETTINGS (Configurar Settings)

### Request (Frontend → N8N)
```json
{
  "action": "settings",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "ev_instance_key": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "ev_instance_id": "877c7dd3-f044-40c1-9077-cbae9aff2965",
    "ev_integration": "WHATSAPP-BAILEYS",
    "ev_status": "close",
    "ev_webhook_wa_business": null,
    "ev_access_token_wa_business": "",
    "ev_settings": {
      "rejectCall": true,
      "msgCall": "Não aceitamos chamadas por aqui.",
      "groupsIgnore": true,
      "alwaysOnline": true,
      "readMessages": true,
      "readStatus": true,
      "syncFullHistory": true
    }
  }
}
```

**Estrutura do Payload:**
- **`action`**: Controle do nosso sistema - indica etapa "settings"
- **`instance_id`**: Controle do nosso sistema - ID da instância no nosso banco
- **`metadata`**: Controle do nosso sistema - informações de rastreamento
- **`data`**: Dados para Evolution API - contém:
  - **Campos do nosso sistema:** `instance_name`, `company_id`
  - **Campos da Evolution API (com prefixo ev_):** `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_status`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_settings`

---

## 3. CONFIGURE WEBHOOKS (Configurar Webhooks)

### Request (Frontend → N8N)
```json
{
  "action": "webhooks",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "instance_key": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "webhook": {
      "url": "https://sua-api.com/webhook/evolution",
      "byEvents": true,
      "base64": true,
      "events": [
        "APPLICATION_STARTUP",
        "MESSAGES_UPSERT",
        "MESSAGES_UPDATE",
        "MESSAGES_DELETE",
        "SEND_MESSAGE",
        "CONNECTION_UPDATE",
        "QRCODE_UPDATED",
        "CHATS_UPSERT",
        "CHATS_UPDATE",
        "CHATS_DELETE",
        "CONTACTS_UPSERT",
        "CONTACTS_UPDATE",
        "PRESENCE_UPDATE"
      ]
    }
  }
}
```

**Estrutura do Payload:**
- **`action`**: Controle do nosso sistema - indica etapa "webhooks"
- **`instance_id`**: Controle do nosso sistema - ID da instância no nosso banco
- **`metadata`**: Controle do nosso sistema - informações de rastreamento
- **`data`**: Dados para Evolution API - contém:
  - **Campos do nosso sistema:** `instance_name`, `company_id`
  - **Campos da Evolution API (com prefixo ev_):** `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_status`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_webhook`

### Todos os Eventos Disponíveis:

- `APPLICATION_STARTUP`
- `CALL`
- `CHATS_DELETE`
- `CHATS_SET`
- `CHATS_UPDATE`
- `CHATS_UPSERT`
- `CONNECTION_UPDATE`
- `CONTACTS_SET`
- `CONTACTS_UPDATE`
- `CONTACTS_UPSERT`
- `GROUP_PARTICIPANTS_UPDATE`
- `GROUP_UPDATE`
- `GROUPS_UPSERT`
- `LABELS_ASSOCIATION`
- `LABELS_EDIT`
- `LOGOUT_INSTANCE`
- `MESSAGES_DELETE`
- `MESSAGES_SET`
- `MESSAGES_UPDATE`
- `MESSAGES_UPSERT`
- `PRESENCE_UPDATE`
- `QRCODE_UPDATED`
- `REMOVE_INSTANCE`
- `SEND_MESSAGE`
- `TYPEBOT_CHANGE_STATUS`
- `TYPEBOT_START`

---

## 4. CONNECT INSTANCE (Conectar via QR Code)

### Request (Frontend → N8N) - Gerar QR Code
```json
{
  "action": "connect",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "ev_instance_key": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "ev_instance_id": "877c7dd3-f044-40c1-9077-cbae9aff2965",
    "ev_integration": "WHATSAPP-BAILEYS",
    "ev_webhook_wa_business": null,
    "ev_access_token_wa_business": "",
    "ev_status": "close",
    "action_type": "generate_qr"
  }
}
```

**Estrutura do Payload:**
- **`action`**: Controle do nosso sistema - indica etapa "connect"
- **`instance_id`**: Controle do nosso sistema - ID da instância no nosso banco
- **`metadata`**: Controle do nosso sistema - informações de rastreamento
- **`data`**: Dados para Evolution API - contém:
  - **Campos do nosso sistema:** `instance_name`, `company_id`
  - **Campos da Evolution API (com prefixo ev_):** `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_status`
  - **Campos de controle:** `action_type: "generate_qr"`

### Response (N8N → Frontend) - QR Code
```json
{
  "success": true,
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
  "message": "QR Code gerado com sucesso"
}
```

### Request - Verificar Status
```json
{
  "action": "connect",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "ev_instance_key": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "ev_instance_id": "877c7dd3-f044-40c1-9077-cbae9aff2965",
    "ev_integration": "WHATSAPP-BAILEYS",
    "ev_webhook_wa_business": null,
    "ev_access_token_wa_business": "",
    "ev_status": "close",
    "action_type": "instance_connect"
  }
}
```

**Nota:** Os campos `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_webhook_wa_business`, `ev_access_token_wa_business` e `ev_status` são automaticamente incluídos pelo `executeSetupStep` a partir do `step_create_data` salvo no banco.

### Response - Status Conectado
```json
{
  "success": true,
  "status": "open",
  "phoneNumber": "5511999999999",
  "message": "Instância conectada"
}
```

---

## 5. IMPORT CONTACTS

### Request (Frontend → N8N)
```json
{
  "action": "import_contacts",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "ev_instance_key": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "ev_instance_id": "877c7dd3-f044-40c1-9077-cbae9aff2965",
    "ev_integration": "WHATSAPP-BAILEYS",
    "ev_webhook_wa_business": null,
    "ev_access_token_wa_business": "",
    "ev_status": "close",
    "import_all": true
  }
}
```

**Estrutura do Payload:**
- **`action`**: Controle do nosso sistema - indica etapa "import_contacts"
- **`instance_id`**: Controle do nosso sistema - ID da instância no nosso banco
- **`metadata`**: Controle do nosso sistema - informações de rastreamento
- **`data`**: Dados para Evolution API - contém:
  - **Campos do nosso sistema:** `instance_name`, `company_id`
  - **Campos da Evolution API (com prefixo ev_):** `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_status`
  - **Campos de controle:** `import_all`

### Response (N8N → Frontend)
```json
{
  "success": true,
  "total": 150,
  "imported": 150,
  "message": "Contatos importados com sucesso"
}
```

---

## 6. IMPORT MESSAGES

### Request (Frontend → N8N)
```json
{
  "action": "import_messages",
  "instance_id": "12f9ad7f-ab85-41a4-8d80-e86b4d7f7c45",
  "metadata": {
    "setup_id": "8a3f9d2e-1234-5678-9abc-def012345678",
    "timestamp": "2025-01-27T10:30:00.000Z",
    "user_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "data": {
    "instance_name": "minha-instancia",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "ev_instance_key": "37B312C4-E0E4-4881-901A-FF27AAA4D918",
    "ev_instance_id": "877c7dd3-f044-40c1-9077-cbae9aff2965",
    "ev_integration": "WHATSAPP-BAILEYS",
    "ev_webhook_wa_business": null,
    "ev_access_token_wa_business": "",
    "ev_status": "close",
    "days": 7,
    "import_media": true
  }
}
```

**Estrutura do Payload:**
- **`action`**: Controle do nosso sistema - indica etapa "import_messages"
- **`instance_id`**: Controle do nosso sistema - ID da instância no nosso banco
- **`metadata`**: Controle do nosso sistema - informações de rastreamento
- **`data`**: Dados para Evolution API - contém:
  - **Campos do nosso sistema:** `instance_name`, `company_id`
  - **Campos da Evolution API (com prefixo ev_):** `ev_instance_key`, `ev_instance_id`, `ev_integration`, `ev_webhook_wa_business`, `ev_access_token_wa_business`, `ev_status`
  - **Campos de controle:** `days`, `import_media`

### Response (N8N → Frontend)
```json
{
  "success": true,
  "total": 5420,
  "imported": 5420,
  "message": "Mensagens importadas com sucesso"
}
```

---

## Tratamento de Erros

Todos os responses de erro devem seguir o padrão:

```json
{
  "success": false,
  "error": "Descrição do erro",
  "message": "Mensagem amigável para o usuário"
}
```

## Logs

Todas as requisições são automaticamente logadas na tabela `mod_comercial_atendimento_whatsapp_n8n_logs` com:
- Request payload
- Response payload
- Status code
- Success/failure
- Duration (ms)
- Error message (se houver)

