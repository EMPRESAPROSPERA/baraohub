# 📚 Story Improvement Examples

**Objetivo**: Mostrar como melhorar as stories ANTES de @po validar.

---

## Exemplo 1: Story 8.1 (ANTES vs DEPOIS)

### ❌ ANTES (Atual)

```markdown
## ✅ Acceptance Criteria

### Code Audit
- [ ] `grep -r "company_id"` retorna 0 resultados
- [ ] Todas queries usam `hub_company_id`
- [ ] WHERE clauses implementam RLS corretamente

### API Testing
- [ ] npm run build → 0 errors
- [ ] GET /api/sales/proposals retorna apenas propostas do usuário
- [ ] POST /api/sales/proposals com dados válidos → sucesso
- [ ] PATCH /api/sales/proposals/{id} atualiza status → sucesso

### Security
- [ ] RLS: Usuário não consegue acessar proposta de outra empresa
- [ ] hub_company_id vem do JWT
```

**Problemas**:
- ❌ Sem exemplos JSON
- ❌ Sem cenários de erro
- ❌ RLS vago ("não consegue" - como saber que funciona?)
- ❌ Sem performance expectations
- ❌ AC técnica misturada (npm run build)

---

### ✅ DEPOIS (Melhorado)

```markdown
## ✅ Acceptance Criteria - Negócio

### Query Audit
- [ ] Procurar `company_id` em sales.service.ts → encontrar 0 ocorrências
- [ ] Todas queries filtrando por empresa usam `hub_company_id`
- [ ] Comentário junto ao código: "// RLS: filtrado por hub_company_id do JWT"

### Happy Path
- [ ] POST /api/sales/proposals:
  ```json
  Request: {
    "customer_id": "cust-123",
    "total": 5000.00,
    "discount_percentage": 10
  }
  Response (201): {
    "proposal_id": "prop-456",
    "status": "DRAFT",
    "hub_company_id": "baraomoveis-uuid"
  }
  ```

- [ ] GET /api/sales/proposals (User A - Barão Móveis):
  ```json
  Response (200): {
    "data": [
      { "proposal_id": "prop-456", "customer": "Cliente ABC" },
      { "proposal_id": "prop-789", "customer": "Cliente XYZ" }
    ],
    "meta": { "total": 2, "company": "baraomoveis" }
  }
  ```

- [ ] PATCH /api/sales/proposals/prop-456:
  ```json
  Request: { "status": "SENT" }
  Response (200): {
    "status": "SENT",
    "sent_at": "2026-02-22T14:30:00Z"
  }
  ```

### Error Cases
- [ ] GET /api/sales/proposals sem JWT:
  ```json
  Response (401): { "error": "Unauthorized" }
  ```

- [ ] PATCH /api/sales/proposals/prop-789 (de outra empresa):
  ```json
  Response (404): { "error": "Proposal not found" }
  // NÃO 403 (que exporia a existência)
  ```

- [ ] POST com dados inválidos (missing required fields):
  ```json
  Response (400): {
    "error": "Validation failed",
    "details": ["customer_id required", "total must be number"]
  }
  ```

### Security - RLS com 2 Users
- [ ] **User A** (Barão Móveis - baraomoveis-uuid):
  - GET /api/sales/proposals → retorna 2 propostas
  - PATCH prop-456 → sucesso (200)

- [ ] **User B** (Barão Madeiras - baraomadera-uuid):
  - GET /api/sales/proposals → retorna 3 propostas DIFERENTES
  - PATCH prop-456 (de User A) → falha (404)
  - Never returns 403 (para não expor dados de outra empresa)

### Performance
- [ ] GET /api/sales/proposals (sem filtro): < 500ms
- [ ] GET com 5 filtros: < 1s
- [ ] POST novo proposal: < 2s

---

## 📋 Dev Checklist (NÃO é AC, é "como fazer")

- [ ] Abrir `backend/src/sales/sales.service.ts`
- [ ] Procurar cada ocorrência de "company_id"
- [ ] Substituir por "hub_company_id"
- [ ] npm run build
- [ ] npx eslint
- [ ] npm run test
```

---

## Exemplo 2: Story 8.24 (ANTES vs DEPOIS)

### ❌ ANTES

```markdown
## ✅ Acceptance Criteria

### Data Cleanup
- [ ] Identificar dados persistentes
- [ ] Deletar dados fake
- [ ] Verificar integridade

### Delete Endpoint
- [ ] DELETE /api/internal-management/5w2h-plans/{id} → sucesso
- [ ] Plano deletado de database
```

**Problemas**:
- ❌ "Dados fake" é subjetivo
- ❌ Quantos registros?
- ❌ Risk de deletar dados reais
- ❌ Sem validação de integridade

---

### ✅ DEPOIS

```markdown
## ✅ Acceptance Criteria - Negócio

### Data Audit & Backup
- [ ] SQL Query identifica dados persistentes:
  ```sql
  SELECT COUNT(*) FROM mod_internal_management_5w2h_plans
  WHERE created_at < '2026-01-01'
    AND (title LIKE '%test%' OR title LIKE '%example%')
  ```
  Resultado esperado: ~150 registros

- [ ] Backup criado ANTES de deletar:
  ```sql
  CREATE TABLE backup_5w2h_plans AS
  SELECT * FROM mod_internal_management_5w2h_plans
  WHERE created_at < '2026-01-01'
    AND (title LIKE '%test%' OR title LIKE '%example%');
  ```
  Arquivo: `docs/backups/5w2h-cleanup-2026-02-22.sql`

### Data Cleanup
- [ ] SQL cleanup executa:
  ```sql
  DELETE FROM mod_internal_management_5w2h_plans
  WHERE created_at < '2026-01-01'
    AND (title LIKE '%test%' OR title LIKE '%example%');
  ```

- [ ] Verify cleanup:
  ```sql
  SELECT COUNT(*) FROM mod_internal_management_5w2h_plans;
  -- Must match: original_count - deleted_count
  ```

### Delete Endpoint Validation
- [ ] DELETE /api/internal-management/5w2h-plans/plan-123:
  ```json
  Response (204): [No content]
  Verify: SELECT * FROM mod_internal_management_5w2h_plans
          WHERE id='plan-123' → 0 rows
  ```

- [ ] DELETE plan that doesn't exist:
  ```json
  Response (404): { "error": "Plan not found" }
  ```

- [ ] Cascade validation - deleting plan also deletes related:
  ```sql
  -- Before delete:
  SELECT COUNT(*) FROM mod_internal_management_5w2h_answers
  WHERE plan_id = 'plan-123'; → 5 records

  -- After delete plan:
  SELECT COUNT(*) FROM mod_internal_management_5w2h_answers
  WHERE plan_id = 'plan-123'; → 0 records (cascade worked)
  ```

### RLS Validation
- [ ] User A (Barão Móveis) cannot delete User B's plan:
  ```json
  DELETE /api/internal-management/5w2h-plans/plan-456
  (owned by Barão Madeiras)
  Response (404): { "error": "Plan not found" }
  ```

### Data Integrity
- [ ] Verify no orphaned records exist:
  ```sql
  -- Orphaned answers (plan doesn't exist):
  SELECT COUNT(*) FROM mod_internal_management_5w2h_answers
  WHERE plan_id NOT IN
    (SELECT id FROM mod_internal_management_5w2h_plans);
  -- Result: 0 (no orphans)

  -- Orphaned action items:
  SELECT COUNT(*) FROM mod_internal_management_5w2h_actions
  WHERE plan_id NOT IN
    (SELECT id FROM mod_internal_management_5w2h_plans);
  -- Result: 0
  ```

---

## 📋 Dev Checklist

- [ ] Criar backup SQL ANTES de qualquer delete
- [ ] Testar cleanup script em staging FIRST
- [ ] Executar cleanup em produção
- [ ] Executar integridade checks
- [ ] npm run build
- [ ] Testar DELETE endpoint manualmente
- [ ] Testar RLS (2 users)
```

---

## Exemplo 3: Story 8.38 (Scheduling) - APENAS DEPOIS

```markdown
## ✅ Acceptance Criteria

### Schema
- [ ] Tabela criada com campos:
  | Campo | Type | Null | Unique | Comments |
  |-------|------|------|--------|----------|
  | id | UUID | N | Y | Primary key |
  | candidate_id | UUID | N | N | FK → candidates |
  | interviewer_id | UUID | N | N | FK → employees |
  | scheduled_date | TIMESTAMP | N | N | Agendamento |
  | location | VARCHAR(255) | Y | N | Local |
  | interview_type | ENUM | N | N | phone/video/in_person |
  | status | ENUM | N | N | scheduled/completed/cancelled |
  | hub_company_id | UUID | N | N | Multi-tenancy |

### Enum InterviewStatus
- [ ] Valores: SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED, NO_SHOW
- [ ] Ordem natural: SCHEDULED → IN_PROGRESS → COMPLETED
- [ ] Não é possível: COMPLETED → SCHEDULED

### Enum InterviewType
- [ ] Valores: PHONE, VIDEO, IN_PERSON
- [ ] Requisito por tipo:
  | Type | Required Field |
  |------|----------------|
  | PHONE | phone_number |
  | VIDEO | meeting_url |
  | IN_PERSON | location |

### API - Create Interview
- [ ] POST /api/rh/interview-schedules:
  ```json
  Request: {
    "candidate_id": "cand-123",
    "interviewer_id": "emp-456",
    "scheduled_date": "2026-02-28T14:00:00Z",
    "location": "Sala 1",
    "interview_type": "in_person",
    "notes": "Entrevista técnica"
  }
  Response (201): {
    "id": "int-789",
    "status": "SCHEDULED",
    "created_at": "2026-02-22T10:00:00Z"
  }
  ```

### Conflict Detection
- [ ] Cannot schedule same interviewer in overlapping times:
  ```json
  // First schedule succeeds
  POST /api/rh/interview-schedules
  { "interviewer_id": "emp-456", "scheduled_date": "2026-02-28T14:00:00Z" }
  Response (201): { "id": "int-1" }

  // Second schedule 15 min later FAILS (15-min buffer)
  POST /api/rh/interview-schedules
  { "interviewer_id": "emp-456", "scheduled_date": "2026-02-28T14:05:00Z" }
  Response (409): {
    "error": "Schedule conflict",
    "existing_interview_id": "int-1",
    "existing_time": "2026-02-28T14:00:00Z"
  }

  // But 30 min later SUCCEEDS
  POST /api/rh/interview-schedules
  { "interviewer_id": "emp-456", "scheduled_date": "2026-02-28T14:30:00Z" }
  Response (201): { "id": "int-2" }
  ```

- [ ] Cannot schedule same candidate in overlapping times (same logic)

### Error Cases
- [ ] candidate_id doesn't exist:
  ```json
  Response (400): { "error": "Candidate not found" }
  ```

- [ ] interviewer_id doesn't exist:
  ```json
  Response (400): { "error": "Interviewer not found" }
  ```

- [ ] scheduled_date in the past:
  ```json
  Response (400): { "error": "Cannot schedule in the past" }
  ```

- [ ] interview_type = VIDEO but no meeting_url:
  ```json
  Response (400): { "error": "meeting_url required for VIDEO interviews" }
  ```

### Performance
- [ ] Create interview: < 2s
- [ ] Check conflict: < 500ms
- [ ] List interviews (100 records): < 1s

### RLS - 2 Companies
- [ ] User A (Barão Móveis) schedules interview → succeeds
- [ ] User B (Barão Madeiras) cannot see User A's interview:
  ```json
  GET /api/rh/interview-schedules/int-789 (belongs to User A)
  Response (404): { "error": "Interview not found" }
  ```
```

---

## 🎯 Padrão de Melhoria (Aplique para Todas)

### Para cada Story, ADICIONE:

1. **JSON Examples** (não descrição textual)
2. **Error Cases** (2-3 cenários)
3. **RLS Validation** (com 2 users distintos)
4. **Performance SLAs** (< Xs)
5. **Data Validation** (especifico, não vago)
6. **Cascade/Integrity** (se aplicável)

### Estrutura Recomendada:

```markdown
## ✅ Acceptance Criteria

### Happy Path
- [ ] [JSON example 1]
- [ ] [JSON example 2]

### Error Cases
- [ ] [Error case 1 + expected response]
- [ ] [Error case 2 + expected response]
- [ ] [Error case 3 + expected response]

### Security - RLS (2 Users)
- [ ] User A: [ação] → [resultado]
- [ ] User B: [mesma ação] → [resultado diferente]

### Performance
- [ ] [Operação]: < [tempo]s

### Data Integrity
- [ ] [Verificação]
```

---

## ⏱️ Tempo para Aplicar Melhorias

| Grupo de Stories | Quantidade | Tempo/Story | Total |
|---|---|---|---|
| Sales (8.1-8.3) | 3 | 45min | 2.25h |
| Finance (8.4-8.6) | 3 | 40min | 2h |
| Marketing (8.7-8.10) | 4 | 50min | 3.3h |
| Product (8.11-8.29) | 19 | 35min | 11h |
| RH (8.14-8.25) | 12 | 40min | 8h |
| Inventory (8.26-8.27, 8.63-8.65) | 5 | 45min | 3.75h |
| Outros (8.30-8.45, 8.46-8.62) | 17 | 30min | 8.5h |
| **TOTAL** | **51** | **~40min** | **~38.8h** |

**Realista**: 30-40 horas aplicando com foco (1 semana com dedicação)

---

## ✅ Checklist de Melhoria

### Antes de enviar para @po:

- [ ] Cada story tem 3+ exemplos JSON/SQL
- [ ] Cada story tem 2-3 cenários de erro
- [ ] RLS testado com 2 companies diferentes
- [ ] Performance SLAs definidos (< Xs)
- [ ] Data migrations especificadas (se aplicável)
- [ ] Integridade/cascade validada
- [ ] AC técnica separada em Checklist
- [ ] Definition of Done implementado

---

**Tempo estimado**: 30-40 horas
**Benefício**: 95%+ redução de dúvidas durante implementação

