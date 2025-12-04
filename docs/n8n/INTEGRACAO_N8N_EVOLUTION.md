# Integração N8N - Setup Automatizado Evolution API

## 📋 Visão Geral

A integração N8N foi projetada para **orquestrar automaticamente** todo o processo de criação e configuração de instâncias WhatsApp usando a Evolution API. Em vez de configurar manualmente cada instância, o N8N gerencia todas as etapas através de um workflow único.

## 🎯 Objetivo

O N8N atua como o **gerenciador principal** para criar e configurar instâncias Evolution, executando **6 etapas sequenciais**:

1. **Criar Instância** → N8N cria a instância na Evolution
2. **Conectar Instância** → N8N gera QR Code e gerencia a conexão
3. **Configurar Settings** → N8N define todas as configurações da instância
4. **Configurar Webhooks** → N8N configura os webhooks da Evolution
5. **Importar Contatos** → N8N importa todos os contatos do WhatsApp
6. **Importar Mensagens** → N8N importa o histórico de mensagens

## 🏗️ Arquitetura

### Componentes Principais

```
┌─────────────────────────────────────────────────────────────┐
│                    Baron Uni Nexus                          │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │        WhatsApp Evolution API → N8N                 │   │
│  │                                                      │   │
│  │  ┌──────────────────────────────────────────────┐  │   │
│  │  │  1. Configuração Webhook N8N                 │  │   │
│  │  │     (N8nWebhookConfig.tsx)                   │  │   │
│  │  │     - URL do webhook                         │  │   │
│  │  │     - API Key (opcional)                     │  │   │
│  │  └──────────────────────────────────────────────┘  │   │
│  │                                                      │   │
│  │  ┌──────────────────────────────────────────────┐  │   │
│  │  │  2. Setup Evolution (EvolutionN8nSetup.tsx) │  │   │
│  │  │                                              │  │   │
│  │  │     Aba 1: Criar Instância                  │  │   │
│  │  │     Aba 2: Conectar (QR Code)               │  │   │
│  │  │     Aba 3: Configurar Settings              │  │   │
│  │  │     Aba 4: Configurar Webhooks              │  │   │
│  │  │     Aba 5: Importar Contatos                │  │   │
│  │  │     Aba 6: Importar Mensagens               │  │   │
│  │  └──────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │  Serviço: n8nSetupService.ts                      │    │
│  │  - Gerencia comunicação com N8N                   │    │
│  │  - Tracking de etapas                             │    │
│  │  - Logging de requisições                         │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Webhook N8N                              │
│                                                              │
│  Recebe: { action, instance_id, data, metadata }           │
│                                                              │
│  Switch baseado no campo "action":                          │
│  - create           → Cria instância Evolution             │
│  - connect          → Gera QR Code / Conecta               │
│  - settings         → Aplica configurações                 │
│  - webhooks         → Configura webhooks Evolution         │
│  - import_contacts  → Importa contatos                     │
│  - import_messages  → Importa mensagens                    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              WhatsApp Evolution API                         │
│  - Gerencia instâncias WhatsApp                            │
│  - Conecta dispositivos                                     │
│  - Envia/recebe mensagens                                   │
└─────────────────────────────────────────────────────────────┘
```

## 📊 Estrutura de Dados

### Tabelas Supabase

#### 1. `mod_comercial_atendimento_whatsapp_n8n_setup`

Tabela principal que rastreia todo o processo de setup de uma instância.

```sql
CREATE TABLE mod_comercial_atendimento_whatsapp_n8n_setup (
  id UUID PRIMARY KEY,
  instance_id UUID,
  company_id UUID,
  
  -- Etapa 1: Criar Instância
  step_create_status TEXT CHECK (step_create_status IN ('pending', 'processing', 'completed', 'failed')),
  step_create_data JSONB,
  step_create_completed_at TIMESTAMPTZ,
  step_create_error TEXT,
  
  -- Etapa 2: Conectar (similar structure)
  step_connect_status TEXT,
  step_connect_qr_code TEXT,
  step_connect_data JSONB,
  step_connect_completed_at TIMESTAMPTZ,
  step_connect_error TEXT,
  
  -- Etapas 3-6: Similar structure...
  
  overall_status TEXT CHECK (overall_status IN ('not_started', 'in_progress', 'completed', 'failed')),
  n8n_webhook_url TEXT NOT NULL,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);
```

#### 2. `mod_comercial_atendimento_whatsapp_n8n_logs`

Logs detalhados de todas as requisições ao N8N.

```sql
CREATE TABLE mod_comercial_atendimento_whatsapp_n8n_logs (
  id UUID PRIMARY KEY,
  setup_id UUID,
  instance_id UUID,
  action_type TEXT CHECK (action_type IN ('create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages')),
  request_payload JSONB,
  response_payload JSONB,
  status_code INTEGER,
  success BOOLEAN,
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ
);
```

## 🔄 Fluxo de Trabalho

### 1. Configuração Inicial

```typescript
// Usuário configura o webhook N8N
{
  webhookUrl: 'https://n8n.minhaempresa.com/webhook/evolution-setup',
  apiKey: 'opcional_se_necessario'
}
```

### 2. Criação de Instância (Etapa 1)

**Frontend → N8N:**
```json
{
  "action": "create",
  "instance_id": "uuid-da-instancia",
  "instance_name": "minha-instancia",
  "instance_key": "chave-secreta",
  "company_id": "uuid-da-empresa",
  "data": {
    "instance_name": "minha-instancia",
    "instance_key": "chave-secreta"
  },
  "metadata": {
    "setup_id": "uuid-do-setup",
    "timestamp": "2025-01-01T00:00:00Z",
    "user_id": "uuid-do-usuario"
  }
}
```

**N8N → Evolution API:**
```bash
POST https://evolution-api.com/instance/create
{
  "instanceName": "minha-instancia",
  "token": "chave-secreta"
}
```

**N8N → Frontend (resposta):**
```json
{
  "success": true,
  "data": {
    "instance": {
      "instanceName": "minha-instancia",
      "status": "created"
    }
  }
}
```

### 3. Conectar Instância (Etapa 2)

**Frontend → N8N:**
```json
{
  "action": "connect",
  "instance_id": "uuid",
  "instance_name": "minha-instancia",
  "data": {
    "action_type": "generate_qr"
  }
}
```

**N8N → Evolution API:**
```bash
GET https://evolution-api.com/instance/connect/minha-instancia
```

**Resposta com QR Code:**
```json
{
  "success": true,
  "data": {
    "qr_code": "data:image/png;base64,iVBORw0KG...",
    "status": "qr"
  }
}
```

### 4. Configurar Settings (Etapa 3)

**Payload:**
```json
{
  "action": "settings",
  "data": {
    "settings": {
      "reject_call": true,
      "msg_call": "Não atendemos chamadas",
      "groups_ignore": true,
      "always_online": true,
      "read_messages": false,
      "sync_full_history": true
    }
  }
}
```

### 5. Configurar Webhooks (Etapa 4)

**Payload:**
```json
{
  "action": "webhooks",
  "data": {
    "webhook_url": "https://baron.com/api/webhooks/evolution/minha-instancia",
    "events": [
      "messages.upsert",
      "messages.update",
      "connection.update",
      "chats.upsert",
      "contacts.upsert"
    ]
  }
}
```

### 6. Importar Contatos (Etapa 5)

**Payload:**
```json
{
  "action": "import_contacts",
  "data": {
    "import_all": true
  }
}
```

### 7. Importar Mensagens (Etapa 6)

**Payload:**
```json
{
  "action": "import_messages",
  "data": {
    "days": 30,
    "import_media": true
  }
}
```

## 🎨 Interface do Usuário

### Estrutura de Abas

```
┌───────────────────────────────────────────────────────────────┐
│ WhatsApp Evolution API → Configurações → N8N                  │
├───────────────────────────────────────────────────────────────┤
│                                                                │
│  [Configuração Webhook N8N]                                   │
│   URL: https://n8n.empresa.com/webhook/evolution-setup        │
│   API Key: ••••••••                                            │
│   [Salvar] [Testar]                                            │
│                                                                │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ Setup Evolution via N8N              [Progress: 66%]   │   │
│  ├────────────────────────────────────────────────────────┤   │
│  │                                                         │   │
│  │  [✓ Criar] [✓ Conectar] [✓ Settings] [✓ Webhooks]     │   │
│  │  [⏳ Contatos] [⏱️ Mensagens]                            │   │
│  │                                                         │   │
│  │  ┌─────────────────────────────────────────────────┐   │   │
│  │  │ Importar Contatos                               │   │   │
│  │  │                                                  │   │   │
│  │  │ [████████████░░░░░░░░] 65%                      │   │   │
│  │  │ 650 de 1000 contatos importados                 │   │   │
│  │  │                                                  │   │   │
│  │  │ [Importar Contatos]                             │   │   │
│  │  └─────────────────────────────────────────────────┘   │   │
│  └────────────────────────────────────────────────────────┘   │
└───────────────────────────────────────────────────────────────┘
```

## 🛠️ Configuração do N8N

### Workflow Sugerido

```
┌─────────────┐
│  Webhook    │ (Recebe requisição do Baron)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Switch    │ (Baseado no campo "action")
└──────┬──────┘
       │
       ├─[create]────────► [HTTP Request] → Evolution API (POST /instance/create)
       │
       ├─[connect]───────► [HTTP Request] → Evolution API (GET /instance/connect)
       │
       ├─[settings]──────► [HTTP Request] → Evolution API (PUT /instance/settings)
       │
       ├─[webhooks]──────► [HTTP Request] → Evolution API (POST /webhook/set)
       │
       ├─[import_contacts]──► [Function] → Loop contatos → Supabase Insert
       │
       └─[import_messages]──► [Function] → Loop mensagens → Supabase Insert
```

### Exemplo de Switch no N8N

```javascript
// No node Switch, campo "Value": {{ $json.action }}

// Outputs:
// 0: create
// 1: connect
// 2: settings
// 3: webhooks
// 4: import_contacts
// 5: import_messages
```

## 📱 Exemplos de Uso

### Criar uma Nova Instância Completa

```typescript
// 1. Usuário acessa: WhatsApp Evolution API → Configurações → N8N
// 2. Configura o webhook N8N
// 3. Clica na aba "Criar Instância"
// 4. Preenche: instance_name = "vendas-001", instance_key = "secret123"
// 5. Clica em "Criar Instância"
//    → Sistema cria registro no banco
//    → Envia action="create" para N8N
//    → N8N cria instância na Evolution
//    → Retorna sucesso
// 6. Progride para "Conectar" automaticamente
// 7. Clica em "Gerar QR Code"
//    → N8N busca QR Code da Evolution
//    → Exibe QR Code na tela
// 8. Usuário escaneia com WhatsApp
// 9. Sistema verifica conexão periodicamente
// 10. Ao conectar, progride para "Configurações"
// ... e assim por diante
```

## 🔍 Monitoramento e Logs

### Verificar Status de um Setup

```typescript
import { getSetupProcess } from '@/services/n8nSetupService';

const result = await getSetupProcess('instance-uuid');
console.log(result.data.overall_status); // 'in_progress', 'completed', 'failed'
console.log(result.data.step_create_status); // Status de cada etapa
```

### Ver Logs de Comunicação

```typescript
import { getSetupLogs } from '@/services/n8nSetupService';

const logs = await getSetupLogs('setup-uuid');
logs.data.forEach(log => {
  console.log(`${log.action_type}: ${log.success ? '✓' : '✗'}`);
  console.log(`Duration: ${log.duration_ms}ms`);
  console.log(`Request:`, log.request_payload);
  console.log(`Response:`, log.response_payload);
});
```

## 🚀 Vantagens desta Abordagem

1. **Automatização Completa**: Todo o processo de setup é automatizado através do N8N
2. **Rastreabilidade**: Cada etapa é registrada no banco de dados
3. **Logs Detalhados**: Todas as chamadas ao N8N são logadas com request/response
4. **Progresso Visual**: Interface mostra claramente o progresso do setup
5. **Flexibilidade**: N8N permite customizar qualquer etapa do processo
6. **Escalabilidade**: Fácil adicionar novas etapas ou ações
7. **Manutenibilidade**: Lógica centralizada no N8N, fácil de modificar
8. **Resiliência**: Retry automático e tratamento de erros

## 📚 Próximos Passos

### Para Desenvolvedores
1. Execute a migration SQL: `005_n8n_setup_tracking.sql`
2. Configure o webhook no N8N
3. Teste cada etapa individualmente
4. Monitore os logs no Supabase

### Para Administradores
1. Acesse: WhatsApp Evolution API → Configurações → N8N
2. Configure a URL do webhook N8N
3. Crie sua primeira instância usando o setup automatizado
4. Acompanhe o progresso em tempo real

## ❓ FAQ

**Q: O que acontece se uma etapa falhar?**
A: O status da etapa é marcado como 'failed' e o erro é registrado. Você pode tentar novamente clicando no botão da etapa.

**Q: Posso pular etapas?**
A: Não, as etapas devem ser executadas em sequência pois cada uma depende da anterior.

**Q: O N8N é obrigatório?**
A: Sim, para usar o setup automatizado. Alternativamente, você pode configurar instâncias manualmente pela aba "Instâncias".

**Q: Onde ficam armazenados os QR Codes?**
A: Os QR Codes são armazenados temporariamente no campo `step_connect_qr_code` da tabela `whatsapp_n8n_setup`.

**Q: Como importar mensagens antigas?**
A: Na etapa "Importar Mensagens", escolha a quantidade de dias (máximo 365) e clique em "Importar Mensagens".

## 🔗 Links Relacionados

- [Evolution API Documentation](https://doc.evolution-api.com/)
- [N8N Documentation](https://docs.n8n.io/)
- [Supabase Documentation](https://supabase.com/docs)



