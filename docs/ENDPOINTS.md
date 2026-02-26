# 📚 API Endpoints Reference

> **Updated:** 2026-02-26
> **Status:** ✅ Complete (40+ endpoints)
> **Base URL:** `http://localhost:3000/api`

---

## 🗂️ Catálogo por Módulo

### 1️⃣ Stock Module (Catálogo & Estoque)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/stock/catalog` | Criar item catálogo |
| GET | `/api/stock/catalog` | Listar itens |
| GET | `/api/stock/catalog/:id` | Obter item |
| PATCH | `/api/stock/catalog/:id` | Atualizar item |
| DELETE | `/api/stock/catalog/:id` | Deletar item |

#### POST `/api/stock/catalog` — Criar Item Catálogo

```typescript
// Request
{
  "product_name": "Mesa Retangular",
  "description": "Mesa de escritório",
  "category_id": "uuid",           // Required
  "sale_price": 1500.00,          // Required (não "price"!)
  "cost_price": 800.00,           // Required
  "stock_quantity": 10,
  "sku": "MESA-001",
  "is_active": true
}

// Response (201)
{
  "id": "uuid",
  "product_name": "Mesa Retangular",
  "sale_price": 1500.00,
  "cost_price": 800.00,
  "created_at": "2026-02-26T10:00:00Z"
}
```

#### GET `/api/stock/catalog` — Listar Itens

```typescript
// Query params (optional)
{
  "skip": 0,
  "take": 10,
  "category_id": "uuid",
  "is_active": true
}

// Response (200)
{
  "items": [
    {
      "id": "uuid",
      "product_name": "Mesa Retangular",
      "sale_price": 1500.00,
      "category_id": "uuid",
      "stock_quantity": 10
    }
  ],
  "total": 25
}
```

#### GET `/api/stock/catalog/:id` — Obter Item

```typescript
// Response (200)
{
  "id": "uuid",
  "product_name": "Mesa Retangular",
  "sale_price": 1500.00,
  "cost_price": 800.00,
  "category_id": "uuid",
  "stock_quantity": 10,
  "sku": "MESA-001"
}
```

#### PATCH `/api/stock/catalog/:id` — Atualizar Item

```typescript
// Request (partial)
{
  "sale_price": 1600.00,
  "stock_quantity": 15
}

// Response (200)
{
  "id": "uuid",
  "sale_price": 1600.00,
  "stock_quantity": 15
}
```

---

### 2️⃣ Sales Module (Propostas & Cotações)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/sales` | Criar proposta |
| GET | `/api/sales` | Listar propostas |
| GET | `/api/sales/:id` | Obter proposta |
| PATCH | `/api/sales/:id` | Atualizar status |
| DELETE | `/api/sales/:id` | Arquivar proposta |

#### POST `/api/sales` — Criar Proposta

```typescript
// Request
{
  "customer_id": "uuid",
  "quote_type": "furniture" | "lumber",
  "status": "draft" | "sent" | "accepted",
  "total": 5000.00,
  "items": [
    {
      "product_id": "uuid",
      "product_name": "Mesa",
      "quantity": 2,
      "unit_price": 1500,
      "total_price": 3000
    }
  ]
}

// Response (201)
{
  "id": "uuid",
  "status": "draft",
  "total": 5000.00,
  "created_at": "2026-02-26T10:00:00Z"
}
```

#### GET `/api/sales` — Listar Propostas

```typescript
// Response (200)
{
  "items": [
    {
      "id": "uuid",
      "status": "draft",
      "total": 5000.00,
      "customer_id": "uuid"
    }
  ],
  "total": 12
}
```

#### PATCH `/api/sales/:id` — Atualizar Status

```typescript
// Request
{
  "status": "sent" | "accepted" | "rejected"
}

// Response (200)
{
  "id": "uuid",
  "status": "sent"
}
```

#### DELETE `/api/sales/:id` — Arquivar

```typescript
// Response (200)
{
  "success": true,
  "archived": true
}

// Error: 409 se status = 'accepted'
{
  "error": "Cannot delete accepted proposals"
}
```

---

### 3️⃣ Messaging Module (Mensagens)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/messaging/send` | Enviar mensagem individual |
| POST | `/api/messaging/bulk-send` | Enviar em massa |

#### POST `/api/messaging/send` — Enviar Mensagem Individual

```typescript
// Request
{
  "conversationId": "uuid",
  "phone": "5511987654321",
  "message": "Olá! Sua proposta está pronta."
}

// Response (200)
{
  "key": {
    "id": "msg-123"
  },
  "timestamp": "2026-02-26T10:00:00Z"
}
```

#### POST `/api/messaging/bulk-send` — Enviar em Massa

```typescript
// Request
{
  "targetLeads": ["lead-id-1", "lead-id-2"],
  "message": "Nova promoção disponível!",
  "campaignName": "Promoção Fevereiro",
  "companyId": "uuid"
}

// Response (200)
{
  "success": true,
  "campaignId": "camp-123",
  "totalLeads": 2,
  "sentCount": 2,
  "failedCount": 0,
  "results": [
    {
      "leadId": "lead-1",
      "phone": "5511987654321",
      "status": "sent"
    }
  ]
}
```

---

### 4️⃣ N8N Module (Webhooks & Integration)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/n8n/test-connection` | Testar conexão N8N |
| POST | `/api/n8n/proxy-webhook` | Proxy request para N8N |
| POST | `/api/n8n/evolution` | Proxy para Evolution API |
| POST | `/api/n8n/webhook` | Receber webhook N8N |
| POST | `/api/n8n/message-webhook` | Webhook de mensagens |

#### POST `/api/n8n/test-connection` — Testar Conexão

```typescript
// Request
{
  "url": "https://n8n.example.com",
  "apiKey": "n8n-api-key"
}

// Response (201)
{
  "success": true,
  "message": "Connection to N8N established successfully",
  "status": 200,
  "authType": "REST API",
  "workflows": 5
}
```

#### POST `/api/n8n/proxy-webhook` — Proxy Request

```typescript
// Request
{
  "webhookUrl": "https://n8n.example.com/webhook/test",
  "method": "POST",
  "body": {
    "data": "test"
  }
}

// Response (201) - JSON
{
  "status": 200,
  "isFile": false,
  "contentType": "application/json",
  "data": { "result": "ok" }
}

// Response (201) - Binary File
{
  "status": 200,
  "isFile": true,
  "contentType": "application/pdf",
  "data": "<binary>"
}
```

#### POST `/api/n8n/webhook` — Receber Webhook

```typescript
// Request
{
  "from": "5511987654321",
  "to": "instance-1",
  "message": "Olá!",
  "direction": "in",
  "message_type": "text"
}

// Response (201)
{
  "lead_id": "lead-1",
  "conversation_id": "conv-1",
  "message": "Message received and processed",
  "success": true
}
```

#### POST `/api/n8n/message-webhook` — Webhook Mensagens Detalhado

```typescript
// Request
{
  "conversation_id": "uuid",
  "content": "Olá!",
  "message_type": "text",
  "direction": "inbound",
  "phone_number": "5511987654321"
}

// Response (200/201)
{
  "success": true,
  "message_id": "msg-123"
}
```

---

### 5️⃣ Marketing Module (Estratégia & Análise)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/marketing/strategy` | Gerar estratégia AI |
| POST | `/api/marketing/campaign-analysis` | Analisar campanha |
| POST | `/api/marketing/generate-copy` | Gerar copy marketing |

#### POST `/api/marketing/strategy` — Gerar Estratégia

```typescript
// Request
{
  "description": "Aumentar vendas de móveis"
}

// Response (201)
{
  "strategy": "Estratégia detalhada gerada por Claude AI...",
  "generated_at": "2026-02-26T10:00:00Z"
}
```

#### POST `/api/marketing/campaign-analysis` — Analisar Campanha

```typescript
// Request
{
  "campaign_name": "Campanha Fevereiro",
  "metrics": {
    "impressions": 10000,
    "clicks": 500,
    "conversions": 50,
    "revenue": 15000
  }
}

// Response (201)
{
  "analysis": "Análise de performance com recomendações...",
  "ctr": 5.0,
  "roas": 2.5
}
```

#### POST `/api/marketing/generate-copy` — Gerar Copy

```typescript
// Request
{
  "product_name": "Mesa Executiva",
  "channels": ["email", "whatsapp", "instagram"],
  "tone": "professional"
}

// Response (201)
{
  "copies": [
    {
      "channel": "email",
      "variations": [
        {
          "copy": "Sua mesa executiva perfeita aguarda...",
          "mental_triggers": ["exclusividade", "qualidade"]
        }
      ]
    }
  ]
}
```

---

### 6️⃣ Finance Module (Análise Financeira)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/finance/analysis` | Análise de dados financeiros |
| POST | `/api/finance/assistant` | Assistente financeiro |

#### POST `/api/finance/analysis` — Análise

```typescript
// Request
{
  "data": {
    "revenue": 100000,
    "expenses": 60000,
    "margin": 0.40
  }
}

// Response (201)
{
  "analysis": "Análise de saúde financeira...",
  "score": 8.5
}
```

#### POST `/api/finance/assistant` — Assistente

```typescript
// Request
{
  "query": "Como melhorar minha margem?"
}

// Response (201)
{
  "response": "Recomendação detalhada do assistente OpenAI...",
  "thread_id": "thread-123"
}
```

---

### 7️⃣ RH Module (Gerenciamento de Usuários)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/rh/employees-with-email` | Criar funcionário com email |
| POST | `/api/rh/users` | Criar usuário |
| POST | `/api/rh/users/approve` | Aprovar usuário |
| POST | `/api/rh/users/reject` | Rejeitar usuário |

#### POST `/api/rh/employees-with-email` — Criar Funcionário

```typescript
// Request
{
  "email": "joao@barao-moveis.com",
  "first_name": "João",
  "last_name": "Silva"
}

// Response (201)
{
  "id": "uuid",
  "email": "joao@barao-moveis.com",
  "temporary_password_sent": true
}
```

#### POST `/api/rh/users/approve` — Aprovar Usuário

```typescript
// Request
{
  "user_id": "uuid"
}

// Response (200)
{
  "status": "approved"
}
```

---

### 8️⃣ Products Module (Análise de Preços)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/products/analysis/pricing` | Análise de pricing |

#### POST `/api/products/analysis/pricing` — Análise de Pricing

```typescript
// Request
{
  "product_id": "uuid",
  "current_price": 1500,
  "cost": 800,
  "market_price": 1600
}

// Response (201)
{
  "analysis": "Análise de estratégia de preço...",
  "recommendation": "Aumentar para $1.600"
}
```

---

### 9️⃣ Audit Module (Logging)

#### Endpoints
| Método | Path | Função |
|--------|------|--------|
| POST | `/api/audit/log` | Registrar ação |

#### POST `/api/audit/log` — Registrar Ação

```typescript
// Request
{
  "action": "CREATE_PROPOSAL",
  "resource": "proposals",
  "resource_id": "uuid",
  "details": { "total": 5000 }
}

// Response (201)
{
  "logged": true,
  "timestamp": "2026-02-26T10:00:00Z"
}
```

---

## 🔐 Autenticação

**Todos os endpoints (exceto webhooks públicos) requerem:**

```bash
Authorization: Bearer <supabase-jwt-token>
```

**Token contém:**
```json
{
  "sub": "user-id",
  "email": "user@barao-moveis.com",
  "role": "authenticated",
  "user_metadata": {
    "company_id": "uuid"
  }
}
```

### RLS (Row Level Security)

Todos os endpoints filtram automaticamente por `company_id`:

```typescript
// Backend filtra automaticamente
const companyId = req.user.user_metadata.company_id;
// Retorna apenas dados da empresa do usuário
```

---

## ❌ Error Responses

### 400 — Bad Request

```json
{
  "statusCode": 400,
  "message": ["Invalid properties"],
  "error": "Bad Request"
}
```

### 401 — Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 403 — Forbidden

```json
{
  "statusCode": 403,
  "message": "Access denied",
  "error": "Forbidden"
}
```

### 404 — Not Found

```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

### 409 — Conflict

```json
{
  "statusCode": 409,
  "message": "Cannot delete accepted proposals",
  "error": "Conflict"
}
```

### 500 — Internal Server Error

```json
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

---

## 📊 Testing Endpoints

### cURL Example

```bash
# Create item
curl -X POST http://localhost:3000/api/stock/catalog \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "product_name": "Mesa",
    "sale_price": 1500,
    "cost_price": 800,
    "category_id": "uuid"
  }'

# List items
curl http://localhost:3000/api/stock/catalog \
  -H "Authorization: Bearer <token>"
```

### Postman Collection

[Download collection](./postman-collection.json) (coming soon)

---

## 📚 Referências

- **Backend README:** [`backend/README.md`](../backend/README.md)
- **Architecture:** [`ARCHITECTURE_MIGRATION.md`](./ARCHITECTURE_MIGRATION.md)
- **Git Commits:** Veja histórico de refatoração em `git log`

---

*Last Updated: 2026-02-26*
