# 🔌 API Reference - Backend Endpoints

**Data:** 5 Março 2026 | **Versão:** 1.0 | **Base URL:** `/api/v1`

---

## 📑 Índice de Endpoints

### **Comercial (Sales/CRM)**
- [GET /comercial/leads](#getleads) - Listar leads
- [POST /comercial/leads](#postleads) - Criar lead
- [GET /comercial/customers](#getcustomers) - Listar clientes
- [POST /comercial/customers](#postcustomers) - Criar cliente
- [GET /comercial/quotations](#getquotations) - Listar orçamentos
- [POST /comercial/quotations](#postquotations) - Criar orçamento
- [PATCH /comercial/quotations/:id](#patchquotation) - Atualizar orçamento
- [DELETE /comercial/quotations/:id](#deletequotation) - Deletar orçamento

### **Operacional (Catalog/Stock)**
- [GET /operacional/catalog](#getcatalog) - Listar produtos
- [POST /operacional/catalog](#postcatalog) - Criar produto
- [GET /operacional/stock](#getstock) - Saldo de estoque
- [POST /operacional/stock/movements](#poststockmovements) - Registrar movimento

### **Financeiro (Finance)**
- [GET /financeiro/contas-receber](#getcontasreceber) - Contas a receber
- [GET /financeiro/contas-pagar](#getcontaspagar) - Contas a pagar
- [POST /financeiro/pagamentos](#postpagamentos) - Registrar pagamento

### **Marketing (AI/Content)**
- [POST /marketing/copywriter](#postcopywrit) - Gerar copywriting
- [POST /marketing/content-mining](#postcontent) - Analisar conteúdo
- [POST /marketing/creative-generator](#postcreative) - Gerar criativo
- [POST /marketing/strategy](#poststrategy) - Planejar estratégia

### **Plataforma (Core)**
- [GET /auth/profile](#getprofile) - Perfil do usuário
- [POST /auth/logout](#postlogout) - Logout
- [GET /companies](#getcompanies) - Empresas do usuário

### **Atendimento (Support)**
- [GET /atendimento/conversations](#getconversations) - Listar chats
- [GET /atendimento/messages/:conversation_id](#getmessages) - Mensagens
- [POST /atendimento/messages](#postmessages) - Enviar mensagem

---

## 🔴 COMERCIAL Endpoints

### <a name="getleads"></a>GET /comercial/leads

**Descrição:** Lista leads da empresa atual

**Query Parameters:**
```
?page=1                    // Paginação (default: 1)
&pageSize=50              // Itens por página (default: 50)
&status=active            // Filtro por status
&search=termo             // Busca por nome/email
&sortBy=created_at        // Campo para ordenar
&sortOrder=DESC           // ASC ou DESC
```

**Request Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
X-Company-ID: {company_id}     // Automático via JWT
```

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "uuid-123",
      "name": "João Silva",
      "email": "joao@example.com",
      "phone": "(11) 98765-4321",
      "status": "active",
      "source": "zapier",
      "created_at": "2024-03-01T10:00:00Z",
      "tags": ["madeira", "cliente-novo"]
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 150,
    "totalPages": 3
  }
}
```

**Errors:**
- `400 Bad Request` - Query inválida
- `401 Unauthorized` - Sem autenticação
- `403 Forbidden` - Sem acesso à empresa

---

### <a name="postleads"></a>POST /comercial/leads

**Descrição:** Criar novo lead

**Request Body:**
```json
{
  "name": "Maria Santos",
  "email": "maria@example.com",
  "phone": "(11) 99999-8888",
  "company": "Empresa XYZ",
  "source": "zapier",
  "tags": ["madeira", "b2b"],
  "notes": "Interessada em madeira de lei"
}
```

**Validações:**
- `name` (required): string, min 3 chars
- `email` (required): valid email
- `phone` (optional): valid phone
- `source` (required): zapier|form|manual|import
- `tags` (optional): array of strings

**Response (201 Created):**
```json
{
  "id": "uuid-456",
  "name": "Maria Santos",
  "email": "maria@example.com",
  "status": "new",
  "created_at": "2024-03-05T14:30:00Z"
}
```

**Errors:**
- `400 Bad Request` - Validação falhou
- `409 Conflict` - Lead com email já existe

---

### <a name="getquotations"></a>GET /comercial/quotations

**Descrição:** Listar orçamentos de madeira

**Query Parameters:**
```
?page=1
&pageSize=50
&status=draft|pending|approved|rejected
&customer_id=uuid
&date_from=2024-01-01
&date_to=2024-03-31
```

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "quote-123",
      "number": "ORC-2024-001",
      "customer_id": "cust-456",
      "customer_name": "João Silva",
      "total": 15000.00,
      "status": "approved",
      "items_count": 5,
      "created_at": "2024-03-01T10:00:00Z",
      "valid_until": "2024-04-01T23:59:59Z",
      "items": [
        {
          "id": "item-1",
          "product_id": "prod-789",
          "product_name": "Madeira de Lei - Ipê",
          "quantity": 100,
          "unit_price": 150.00,
          "total": 15000.00
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 42
  }
}
```

---

### <a name="postquotations"></a>POST /comercial/quotations

**Descrição:** Criar novo orçamento

**Request Body:**
```json
{
  "customer_id": "cust-456",
  "items": [
    {
      "product_id": "prod-789",
      "quantity": 100,
      "unit_price": 150.00
    },
    {
      "product_id": "prod-790",
      "quantity": 50,
      "unit_price": 200.00
    }
  ],
  "payment_terms": "30 dias",
  "notes": "Entrega em 2 semanas",
  "valid_days": 30
}
```

**Response (201 Created):**
```json
{
  "id": "quote-789",
  "number": "ORC-2024-002",
  "customer_id": "cust-456",
  "total": 25000.00,
  "status": "draft",
  "created_at": "2024-03-05T15:00:00Z"
}
```

---

### <a name="patchquotation"></a>PATCH /comercial/quotations/:id

**Descrição:** Atualizar orçamento

**Request Body (parcial):**
```json
{
  "status": "approved",
  "notes": "Cliente aprovou",
  "items": [/* nova lista */]
}
```

**Response (200 OK):**
```json
{
  "id": "quote-123",
  "status": "approved",
  "updated_at": "2024-03-05T16:00:00Z"
}
```

---

### <a name="deletequotation"></a>DELETE /comercial/quotations/:id

**Descrição:** Deletar orçamento (soft delete)

**Response (204 No Content):**
```
(vazio)
```

---

## 🟡 OPERACIONAL Endpoints

### <a name="getcatalog"></a>GET /operacional/catalog

**Descrição:** Listar produtos do catálogo

**Query Parameters:**
```
?category_id=uuid
&search=madeira
&in_stock=true
&sort_by=name
```

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "prod-123",
      "name": "Madeira de Lei - Ipê",
      "category": "Madeira de Lei",
      "wood_species": "Ipê",
      "wood_caliber": "50x50mm",
      "unit_of_measure": "m³",
      "price": 150.00,
      "stock_quantity": 500,
      "status": "active"
    }
  ]
}
```

---

### <a name="getstock"></a>GET /operacional/stock

**Descrição:** Saldo atual de estoque

**Query Parameters:**
```
?product_id=uuid        // Estoque específico
&low_stock=true         // Só produtos com estoque baixo
```

**Response (200 OK):**
```json
{
  "data": [
    {
      "product_id": "prod-123",
      "product_name": "Madeira de Lei - Ipê",
      "stock_quantity": 500,
      "min_threshold": 100,
      "status": "ok"  // ok | low | critical
    }
  ]
}
```

---

### <a name="poststockmovements"></a>POST /operacional/stock/movements

**Descrição:** Registrar movimento de estoque

**Request Body:**
```json
{
  "product_id": "prod-123",
  "type": "entrada",    // entrada | saída | ajuste
  "quantity": 100,
  "reference_id": "po-456",  // Purchase Order ID
  "notes": "Compra de fornecedor"
}
```

**Response (201 Created):**
```json
{
  "id": "mov-789",
  "product_id": "prod-123",
  "type": "entrada",
  "quantity": 100,
  "new_stock": 600,
  "created_at": "2024-03-05T15:30:00Z"
}
```

---

## 🟣 MARKETING Endpoints

### <a name="postcopywrit"></a>POST /marketing/copywriter

**Descrição:** Gerar copywriting com IA

**Request Body:**
```json
{
  "topic": "Madeira de Lei para Construção",
  "style": "profissional",  // profissional | casual | técnico
  "tone": "persuasivo",     // persuasivo | informativo | amigável
  "length": "medium",       // short | medium | long
  "keywords": ["qualidade", "durabilidade"],
  "target_audience": "Arquitetos e Construtores"
}
```

**Response (200 OK):**
```json
{
  "id": "content-123",
  "text": "A Madeira de Lei oferece qualidade excepcional...",
  "variations": [
    "Variação 1...",
    "Variação 2..."
  ],
  "created_at": "2024-03-05T15:45:00Z",
  "usage": {
    "tokens_used": 450,
    "model": "gpt-4"
  }
}
```

---

### <a name="postcontent"></a>POST /marketing/content-mining

**Descrição:** Analisar trends e conteúdo

**Request Body:**
```json
{
  "hashtags": ["#madeira", "#construção"],
  "platform": "instagram",  // instagram | twitter | linkedin
  "period": "7d",          // 7d | 30d | 90d
  "language": "pt-BR"
}
```

**Response (200 OK):**
```json
{
  "analysis": {
    "top_posts": [/* array of posts */],
    "trending_topics": ["madeira sustentável", "decoração"],
    "sentiment": {
      "positive": 75,
      "neutral": 20,
      "negative": 5
    },
    "engagement_metrics": {
      "avg_likes": 450,
      "avg_comments": 25,
      "avg_shares": 12
    }
  }
}
```

---

### <a name="postcreative"></a>POST /marketing/creative-generator

**Descrição:** Gerar imagens/criativos com IA

**Request Body:**
```json
{
  "prompt": "Madeira de lei de alta qualidade em ambiente de construção",
  "style": "fotorealistic",  // fotorealistic | illustrative | minimalist
  "dimensions": "1200x630",  // Tamanho da imagem
  "quantity": 3              // Número de variações
}
```

**Response (200 OK):**
```json
{
  "id": "creative-456",
  "images": [
    {
      "url": "https://cdn.example.com/img-1.jpg",
      "alt": "Madeira de lei em construção"
    },
    {
      "url": "https://cdn.example.com/img-2.jpg"
    }
  ],
  "model": "dall-e-3",
  "created_at": "2024-03-05T16:00:00Z"
}
```

---

### <a name="poststrategy"></a>POST /marketing/strategy

**Descrição:** Gerar plano de estratégia de marketing

**Request Body:**
```json
{
  "business_type": "madeiras",
  "target_market": "Construtoras B2B",
  "budget": "R$ 5.000/mês",
  "goals": ["aumentar leads", "brand awareness"],
  "current_channels": ["email", "instagram"]
}
```

**Response (200 OK):**
```json
{
  "strategy": {
    "overview": "Plano de 3 meses focado em...",
    "months": [
      {
        "month": 1,
        "objectives": ["Build brand awareness"],
        "tactics": ["Content marketing", "Social ads"],
        "kpis": {
          "reach": 10000,
          "engagement_rate": "3-5%"
        }
      }
    ],
    "budget_allocation": {
      "content": "30%",
      "ads": "50%",
      "tools": "20%"
    }
  }
}
```

---

## 🔐 Autenticação

### Headers Obrigatórios
```
Authorization: Bearer {jwt_token}
Content-Type: application/json
X-Company-ID: {company_id}  // Extraído do JWT automaticamente
```

### JWT Token
```
Header:  { "alg": "HS256", "typ": "JWT" }
Payload: {
  "sub": "user-uuid",
  "email": "user@example.com",
  "company_id": "company-uuid",
  "role": "admin|user|viewer",
  "iat": 1614100000,
  "exp": 1614103600
}
```

---

## ⚠️ Error Responses

### 400 Bad Request
```json
{
  "error": "validation_error",
  "message": "Nome é obrigatório",
  "details": {
    "field": "name",
    "rule": "required"
  }
}
```

### 401 Unauthorized
```json
{
  "error": "unauthorized",
  "message": "Token inválido ou expirado"
}
```

### 403 Forbidden
```json
{
  "error": "forbidden",
  "message": "Acesso negado a esta empresa"
}
```

### 404 Not Found
```json
{
  "error": "not_found",
  "message": "Recurso não encontrado"
}
```

### 409 Conflict
```json
{
  "error": "conflict",
  "message": "Registro duplicado",
  "details": {
    "field": "email",
    "value": "duplicate@example.com"
  }
}
```

### 429 Too Many Requests
```json
{
  "error": "rate_limited",
  "message": "Limite de requisições excedido",
  "retry_after": 60
}
```

### 500 Internal Server Error
```json
{
  "error": "internal_error",
  "message": "Erro no servidor",
  "error_id": "err-abc123def456"
}
```

---

## 📊 Rate Limits

| Endpoint | Limite | Janela |
|----------|--------|--------|
| GET /comercial/* | 100 | 1 min |
| POST /comercial/* | 50 | 1 min |
| GET /marketing/* | 20 | 1 min |
| POST /marketing/* | 10 | 1 min |

**Header de Resposta:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1614103680
```

---

## 🔄 Webhooks (n8n Integration)

### Events Disponíveis
```
webhook/leads/created
webhook/leads/updated
webhook/quotation/created
webhook/quotation/approved
webhook/quotation/rejected
webhook/payment/received
webhook/stock/low
webhook/message/received
```

### Exemplo de Payload
```json
{
  "event": "quotation/approved",
  "timestamp": "2024-03-05T16:00:00Z",
  "data": {
    "quotation_id": "quote-123",
    "total": 25000.00,
    "customer_name": "João Silva"
  }
}
```

---

## 📚 Exemplos de Requisição (cURL)

### Criar Lead
```bash
curl -X POST https://api.example.com/api/v1/comercial/leads \
  -H "Authorization: Bearer token123" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Maria",
    "email": "maria@example.com",
    "source": "zapier"
  }'
```

### Listar Orçamentos
```bash
curl -X GET "https://api.example.com/api/v1/comercial/quotations?status=approved&page=1" \
  -H "Authorization: Bearer token123"
```

### Gerar Copywriting
```bash
curl -X POST https://api.example.com/api/v1/marketing/copywriter \
  -H "Authorization: Bearer token123" \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Madeira de Lei",
    "style": "profissional",
    "length": "medium"
  }'
```

---

## 🔧 Ambiente

| Variável | Valor |
|----------|-------|
| Base URL | `https://api.example.com/api/v1` |
| Timeout | 30 segundos |
| Max Payload | 10 MB |
| Allowed Origins | `*.example.com` |

---

**Versão:** 1.0
**Última Atualização:** 5 Março 2026
**Mantido por:** Equipe Backend
