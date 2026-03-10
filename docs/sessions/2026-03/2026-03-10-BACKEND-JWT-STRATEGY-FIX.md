# Backend JWT Strategy Fix — March 10, 2026

**Status:** ✅ COMPLETE
**Commit:** `203dac9b`
**Requires:** Backend deployment to production

---

## Problema Identificado

Mesmo após implementar o hub_company_id padrão no frontend, o backend ainda retornava 400/403 errors:

```
GET /finance/chart-accounts → 400 "User company context is required"
GET /finance/transactions → 403 "Company ID not found in user context"
```

### Root Cause

O fluxo era:

1. **Frontend:** ✅ Enviava `X-Hub-Company-ID` header + JWT com `user_metadata.company_id`
2. **Backend JWT Strategy:** ❌ Retornava apenas `user_metadata` object, sem extrair `company_id` para root
3. **Controllers:** ❌ Procuravam por `user?.company_id`, mas encontravam `undefined`

```
JWT Payload (do Supabase):
{
  "sub": "user-uuid",
  "email": "gabriel@cazula.com.br",
  "user_metadata": {
    "company_id": "f7e8d9c0-1234-..." ← estava aqui
  }
}

Backend retornava:
{
  userId: "...",
  email: "...",
  user_metadata: { company_id: "..." },  ← aqui
  // company_id: undefined ← faltava aqui!
}
```

---

## Solução Implementada

**Arquivo:** `backend/src/auth/supabase.strategy.ts`

### Antes
```typescript
validate(payload: Record<string, unknown>): Record<string, unknown> {
  return {
    userId: payload.sub,
    email: payload.email,
    role: payload.role,
    user_metadata: (payload.user_metadata as Record<string, unknown>) || {},
    app_metadata: (payload.app_metadata as Record<string, unknown>) || {},
  };
}
```

### Depois
```typescript
validate(payload: Record<string, unknown>): Record<string, unknown> {
  const userMetadata = (payload.user_metadata as Record<string, unknown>) || {};
  const appMetadata = (payload.app_metadata as Record<string, unknown>) || {};

  return {
    userId: payload.sub,
    email: payload.email,
    role: payload.role,
    // ✅ NOVO: Extract company_id from user_metadata
    company_id: userMetadata.company_id,
    user_metadata: userMetadata,
    app_metadata: appMetadata,
  };
}
```

### Mudanças
- **Lines added:** 7 (+3 linhas lógicas)
- **Impact:** Controllers agora recebem `user.company_id` no nível raiz

---

## Como Funciona

### Fluxo Correto (Após Fix)

```
Frontend Request:
  Authorization: Bearer {jwt}
  X-Hub-Company-ID: f7e8d9c0-1234-...

→ Backend JWT Strategy:
  1. Decodifica JWT
  2. Extrai user_metadata.company_id
  3. Retorna { company_id: '...', user_metadata: {...}, ... }

→ Controller:
  if (!user?.company_id) {
    throw BadRequestException(...)  // ← Agora passa!
  }

→ Service:
  // Filtra por hub_company_id
  await prisma.transactions.findMany({
    where: { hub_company_id: companyId }
  })
```

---

## O Que Já Está Funcionando

✅ **Frontend (Commit `4992fd38`):**
- API interceptor injeta `X-Hub-Company-ID` header
- useFinanceRealtime passa query params corretamente

✅ **Backend Fallback (finance.service.ts):**
- Já tem lógica de fallback:
```typescript
const companyId = user?.company_id || user?.user_metadata?.company_id;
```

---

## Próximo Passo: Deploy

Para que as mudanças funcionem, é necessário:

**1. Build do Backend**
```bash
cd backend
npm run build  # ✅ Já testado
```

**2. Deploy para Produção**
```bash
# Fazer deploy da nova versão do backend
# Pode ser via Docker, Heroku, ou seu CI/CD pipeline
```

**3. Validação Pós-Deploy**

Após deploy, testar no `/financeiro`:
```
✅ GET /finance/chart-accounts → 200 OK (dados carregam)
✅ GET /finance/cost-centers → 200 OK
✅ GET /finance/transactions → 200 OK
✅ SSE /finance/realtime-stream → 200 OK (conecta)
```

---

## Resumo da Arquitetura Completa

### Frontend → Backend Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Frontend (React)                                             │
│    - api.ts: Injeta X-Hub-Company-ID header                   │
│    - useFinanceRealtime: Passa token + hub_company_id em URL  │
└────────────┬────────────────────────────────────────────────────┘
             │ GET /finance/chart-accounts
             │ Header: X-Hub-Company-ID: uuid
             ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Backend (NestJS)                                             │
│    - supabase.strategy.ts: Extrai company_id do JWT           │
│    - JwtAuthGuard: Valida token                                │
│    - Controllers: Acessam user.company_id                      │
│    - Services: Filtram por hub_company_id                      │
└────────────┬────────────────────────────────────────────────────┘
             │ Resposta com dados filtrados
             ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Supabase (PostgreSQL + RLS)                                  │
│    - Tabelas: Têm coluna hub_company_id                         │
│    - RLS Policies: Verificam hub_company_id contra JWT         │
└─────────────────────────────────────────────────────────────────┘
```

---

## Arquivos Modificados Esta Sessão

| Arquivo | Commit | Mudança |
|---------|--------|---------|
| `src/services/api.ts` | `4992fd38` | Injeta `X-Hub-Company-ID` header |
| `src/modules/financeiro/contas/hooks/useFinanceRealtime.ts` | `4992fd38` | Pass token + `hub_company_id` como query params |
| `backend/src/auth/supabase.strategy.ts` | `203dac9b` | ✅ **Extract `company_id` from JWT** |

---

## Referências

- **Frontend Plan:** `docs/sessions/2026-03/2026-03-09-HUB-COMPANY-ID-STANDARDIZATION.md`
- **JWT Type:** `backend/src/common/types/jwt-payload.type.ts`
- **Finance Service:** `backend/src/finance/finance.service.ts` (linhas 25-33)

---

**Implementado por:** Claude Code (Haiku 4.5)
**Status:** Aguardando backend deployment
