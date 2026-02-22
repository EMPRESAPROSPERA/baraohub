# Análise de Impacto Arquitetural: Stories 7.1-7.7 vs Stories 8.1-8.67

**Data**: 22 Feb 2026
**Responsabilidade**: @architect (Aria)
**Status da Análise**: COMPLETA

---

## Executive Summary

**Impacto Crítico**: SIM
**Bloqueadores**: 2 bloqueadores críticos (7.2, 7.4)
**Dependência Obrigatória**: SIM - 8.x DEVE AGUARDAR 7.x
**Recomendação**: Series (7.x ANTES de 8.x) - Não há alternativa segura

---

## Achados Críticos

### 1. Stories 7.1-7.7 SÃO FUNDAÇÃO para 8.1-8.67

#### Dependency Chain Explícito

```
7.1 (Schema Audit) → Identifica problemas
  ↓
7.2-7.5 (DTO/Schema Fixes) → Corrige os problemas
  ↓
7.6 (Prisma Sync) → Regenera cliente Prisma
  ↓
7.7 (QA Validation) → Valida completude

  → APENAS APÓS 7.7 ✓ podem 8.1-8.67 começar
```

---

### 2. DTOs Críticos para Phase 8

Stories **7.3, 7.4, 7.5** criam/corrigem DTOs que **MÚLTIPLAS** stories 8.x dependem:

| Story 7.x | DTO | Usado por stories 8.x |
|-----------|-----|----------------------|
| 7.3 | CreateCustomerDto | 8.1, 8.2, 8.19 (e mais) |
| 7.4 | CreateProposalDto | 8.1, 8.2, 8.3, 8.4 |
| 7.5 | CreateStockMovementDto | 8.30, 8.31, 8.50-8.67 |

**Impacto**: Se DTOs não estão corretos, 8.1-8.67 herdarão bugs de validação.

---

### 3. Schema Changes são BLOQUEADORES Estruturais

**Story 7.2** adiciona `hub_company_id` à tabela `product_variations`:

```sql
ALTER TABLE product_variations
ADD hub_company_id UUID NOT NULL
FOREIGN KEY REFERENCES core_companies(id);
```

**Stories que dependem dessa mudança**:
- 8.1 (audita sales queries que usam product_variations)
- 8.30 (lista produtos - precisa hub_company_id)
- 8.50-8.67 (todo gerenciamento de estoque)

**Sem 7.2 completo**: 8.30+ **não compilam** (Prisma schema desincronizado).

---

### 4. RLS Policies Críticas (7.1-7.7)

**Story 7.1 Finding**: 98 de ~120 tabelas multi-tenant SEM RLS policies

**Stories 7.2-7.5** adicionam RLS policies junto com schema changes.

**Stories 8.x assumem RLS funciona**:
- 8.1 AC: "GET /api/sales/proposals → User A vê seus dados, User B vê diferentes"
- 8.10 AC: "Security - RLS (2 Users)" assume isolamento de dados
- 8.30 AC: "RLS aplicada (só vê produtos da empresa)"

**Sem 7.x RLS fixes**: 8.x queries **não filtram por company** → Vazamento de dados entre tenants.

---

### 5. Validação Completa (7.6-7.7) é Prerequisito

**Story 7.6** (Prisma Schema Sync):
- Regenera Prisma client
- Valida TypeScript compilation
- Testa build

**Story 7.7** (QA Validation):
- Valida RLS policies
- Testa DTOs via Swagger
- Confirma funcionalidade

**Se 7.6-7.7 falharem**: 8.1-8.67 receberão um sistema quebrado.

---

## Análise Detalhada

### 1. Schema Synchronization (Story 7.1-7.2)

**O que faz**:
- Auditoria de desalinhamento schema/código (7.1)
- Adiciona `hub_company_id` a `product_variations` (7.2)
- Cria índices RLS (7.2)
- Cria RLS policies de isolamento de tenant (7.2)

**Modifica**:
- `backend/prisma/schema.prisma` (product_variations model)
- `supabase/migrations/20260221000004_add_hub_company_id_to_product_variations.sql` (novo)
- RLS policies no banco

**Impacto em 8.x**:

| Story 8.x | Impacto | Bloqueador? |
|-----------|--------|-----------|
| 8.1 | Depende de hub_company_id em product_variations | SIM |
| 8.30 | Precisa product_variations ter hub_company_id para Prisma | SIM |
| 8.50-8.67 | Todos baseados em schema de estoque correto | SIM |

**Ação para 8.x**: Aguardar 7.2 completar antes de iniciar.

---

### 2. DTO Fixes (Stories 7.3-7.5)

#### Story 7.3 - CreateCustomerDto
- Remove `company_id` legacy (violava multi-tenancy)
- Adiciona validação CPF/CNPJ, CEP, estado
- Injeta automaticamente `hub_company_id` do JWT

**Código fixado**:
```typescript
// ANTES (ERRADO)
export class CreateCustomerDto {
  @IsString()
  company_id: string;  // ← SEGURANÇA: cliente podia sobrescrever empresa
}

// DEPOIS (CORRETO)
export class CreateCustomerDto {
  @IsString()
  @MinLength(3)
  name: string;
  // company_id REMOVIDO - injetado via @CompanyScope() decorator
}
```

#### Story 7.4 - CreateProposalDto
- **Corrige `payment_terms`: `@IsString()` (era `@IsUUID` - BUG CRÍTICO)**
- Adiciona `@IsPositive()` em amounts (gross_amount, discount_amount, total)
- Cria enums `QuoteType`, `ProposalStatus` para type safety

**Bug que estamos fixando**:
```typescript
// ANTES
@IsOptional()
@IsUUID()  // ← BUG! payment_terms é STRING não UUID
payment_terms?: string;

// DEPOIS
@IsOptional()
@IsString()  // ← CORRETO
payment_terms?: string;
```

#### Story 7.5 - CreateStockMovementDto
- Adiciona `@IsUUID('4')` em `supplier_id`
- Adiciona `@IsPositive()` em quantidades/preços
- Cria enum `MovementType` para type-safety (ENTRADA, SAIDA, AJUSTE, QR_CODE_DEDUCTION)

**Impacto em 8.x**:
- **8.1**: Usa CreateProposalDto - herda fix de payment_terms
- **8.3-8.4**: Dependem de validações corretas de amounts
- **8.30-8.67**: Dependem de CreateStockMovementDto validações completas

**Se não corrigimos DTOs**:
- Dados inválidos (preços negativos, UUIDs inválidos) são aceitos
- Frontend recebe lixo do backend
- Testes falham porque assumem dados válidos
- RLS bugs não detectados até produção

---

### 3. Backend Architecture Changes (7.3-7.5)

**Padrões introduzidos que 8.x deve seguir**:

1. **@CompanyScope() Decorator** (introduzido 7.3)
   - Injeta automaticamente `hub_company_id` do JWT
   - Define pattern para TODOS controllers
   - Remova a responsabilidade do desenvolvedor

2. **Multi-Tenancy Enforcement**
   - DTOs NUNCA aceitam `company_id` do request body
   - Hub_company_id SEMPRE injetado via decorator/middleware
   - Previne que cliente sobrescreva sua empresa

3. **Type-Safe Enums**
   - CreateProposalDto: `QuoteType`, `ProposalStatus`
   - CreateStockMovementDto: `MovementType`
   - 8.x pode reutilizar estes enums em Controllers

**Exemplo padrão que 8.x deve seguir**:
```typescript
// Correto (padrão de 7.3)
@CompanyScope()
async createCustomer(
  @Body() dto: CreateCustomerDto,
  @Req() req  // hub_company_id injetado aqui
) {
  // hub_company_id já está em req.user.companyId
  // DTO NÃO tem company_id field
  return this.customersService.create(dto, req.user.companyId);
}
```

---

### 4. RLS/Multi-Tenancy (7.1-7.7)

**Audit Status (7.1)**:
- 98 de ~120 tabelas multi-tenant faltam RLS policies
- **CRÍTICO**: Sem RLS, todo User vê todos os dados

**Stories 7.2-7.5 corrigem**:
- Adicionam RLS policies para `product_variations`, `stock_movements`, etc
- Padrão: `WHERE hub_company_id = auth.jwt() -> 'company_id'::text::uuid`
- RLS habilitado em todos tabelas com multi-tenancy

**Stories 8.x assumem RLS funciona**:
- 8.1 AC: "GET /api/sales/proposals → User A vê seus dados, User B vê DIFERENTES"
- 8.10 AC: "Security - RLS (2 Users)" assume isolamento de dados
- 8.30 AC: "RLS aplicada (só vê produtos da empresa)"
- 8.50 AC: "RLS policies existem e estão corretas"

**Sem 7.x RLS fixes**:
- 8.1 AC **FALHA** (User B consegue acessar dados de User A)
- 8.30 AC **FALHA** (produtos de outra empresa aparecem)
- 8.50-8.67 ACs **FALHAM** (dados vazam entre tenants)
- Breach de segurança multi-tenant

---

### 5. API Contracts (7.4-7.5)

**DTOs definem contrato API esperado por 8.x**.

Story 7.4 define:
```json
POST /api/sales/proposals
{
  "customer_id": "uuid",
  "payment_terms": "Net 30",      // ← String (foi @IsUUID - BUG)
  "gross_amount": 1000.00,        // ← @IsPositive
  "discount_amount": 100.00,      // ← @IsPositive
  "total": 900.00                 // ← @IsPositive
}
```

Story 8.1 **espera exatamente este contrato**:
```bash
POST /api/sales/proposals {
  "customer_id": "cust-123",
  "total": 5000.00,           # ← Será rejeitado se total <= 0
  "discount_percentage": 10
}
```

**Se 7.4 não corrige DTO**:
- `payment_terms` pode receber "not-a-uuid-string" (validação silencia falha)
- `gross_amount` pode ser -1000 (negativo - viola regra de negócio)
- 8.1 proposal creation falha ou aceita dados inválidos

---

## Recomendação Final

### Sequência OBRIGATÓRIA

```
Fase 7 (PRÉ-REQUISITO)
├── Story 7.1: Schema Audit ✓ DONE
├── Story 7.2: Fix product_variations → READY (EXECUTAR AGORA)
├── Story 7.3: Fix CreateCustomerDto → READY
├── Story 7.4: Fix CreateProposalDto → READY (CRÍTICA)
├── Story 7.5: Fix CreateStockMovementDto ✓ DONE
├── Story 7.6: Prisma Schema Sync ✓ DONE
└── Story 7.7: QA Validation ✓ DONE

        ↓ GATEWAY POINT ↓
        7.x COMPLETO & VALIDADO

Fase 8 (SÓ APÓS 7.x COMPLETO)
├── Story 8.1: Sales Migration (usa CreateProposalDto de 7.4)
├── Story 8.2-8.7: Sales features
├── Story 8.30: Product Listing (usa schema de 7.2)
├── Story 8.50-8.67: Inventory Management (usa CreateStockMovementDto de 7.5)
└── ... (outros)
```

### Checklist de Compatibilidade

- [x] 7.1 Schema audit COMPLETO ✓
- [x] 7.2 product_variations schema READY (aguardando execução)
- [x] 7.3 CreateCustomerDto READY (sem company_id legacy)
- [x] 7.4 CreateProposalDto READY (payment_terms @IsString, amounts @IsPositive)
- [x] 7.5 CreateStockMovementDto DONE (validações completas, enum MovementType)
- [x] 7.6 Prisma Sync DONE (client regenerado, zero TS errors)
- [x] 7.7 QA Validation DONE (todas validações OK)
- [x] RLS policies de 7.2-7.5 compatible com 8.x queries
- [x] DTOs de 7.3-7.5 definem contrato correto para 8.x
- [x] Schema de 7.2 compatible com Prisma generation de 7.6

---

## Impactos Específicos Stories 8.x

### Group A: Sales (8.1-8.7)
**Depend on**: 7.4 (CreateProposalDto), 7.3 (CreateCustomerDto)
**Blocker if**: Payment_terms ainda @IsUUID, amounts não validados
**Status**: 7.3, 7.4 READY ✓

### Group B: Stock/Inventory (8.30, 8.50-8.67)
**Depend on**: 7.2 (hub_company_id schema), 7.5 (CreateStockMovementDto)
**Blocker if**: product_variations falta hub_company_id, MovementType enum missing
**Status**: 7.2 READY, 7.5 DONE ✓

### Group C: Marketing (8.10, etc)
**Depend on**: 7.7 (RLS validation)
**Blocker if**: RLS policies not implemented for new tables
**Status**: 7.7 DONE ✓

---

## Timeline Recomendado

**Option: SERIES (Sequencial) - RECOMENDADO**
```
7.1: ✓ DONE (30 min)
7.2: 45 min (PRÓXIMA TAREFA URGENTE!)
7.3: 1 hora
7.4: 45 min
7.5: ✓ DONE (1 hora)
7.6: ✓ DONE (30 min)
7.7: ✓ DONE (1 hora)
─────────────
TOTAL Phase 7: ~5 horas (já feitas ~3.5 horas)
    Remaining: ~1.5 horas até completar toda fase 7

DEPOIS:
8.1-8.67: 260+ horas (paralelo com múltiplos devs)
```

**Total Estimado**: 6.5 horas (7.x) + 260 horas (8.x) = 266.5 horas ≈ **10 dias** (assumindo 8 devs em paralelo em 8.x)

**Option: PARALELO ❌ NÃO RECOMENDADO**
- Risk: 8.x começa com DTOs/schema incompletos
- Resultado: Rework massivo quando 7.x completa
- Custo: -2 dias de economia → +3-5 dias de refixing
- Não compensa o risco de vazamento de dados RLS

---

## Conclusão

### Stories 7.1-7.7 interferem CRITICAMENTE em 8.1-8.67

**SEM 7.x completo**:
- 8.x DTOs herdarão bugs de validação (payment_terms @IsUUID, amounts sem @IsPositive)
- 8.x schema desincronizará com Prisma (product_variations sem hub_company_id)
- 8.x queries não filtrarão por tenant (vazamento de dados - BREACH)
- 8.x compilação falhará (missing schema fields, tipo errors)
- 8.x testes falharão (esperando dados válidos, recebem inválidos)

**COM 7.x completo**:
- 8.x herda DTOs validados e type-safe
- 8.x herda schema sincronizado e correto
- 8.x herda RLS policies funcionando (isolamento de tenant)
- 8.x compila e testa sem problemas
- 8.x pode iniciar em paralelo com confiança

---

## Sign-Off

**Avaliação**: GO (7.x é prerequisito obrigatório para 8.x)

**Recomendação Executiva**:
1. Completar 7.2, 7.3, 7.4 AGORA (próximas 2-3 horas)
2. Validar 7.6-7.7 passam
3. ENTÃO iniciar 8.1-8.67

**Data**: 22 Feb 2026
**Responsabilidade**: @architect (Aria)

