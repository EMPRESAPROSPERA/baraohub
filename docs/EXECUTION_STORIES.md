# EXECUTION_STORIES - Barão Hub - Schema Synchronization & Bug Fixes

**Data Criação**: 21 de Fevereiro de 2026
**Status**: Draft (Pronto para @sm ou @dev implementar)
**Prioridade**: CRÍTICA - Bloqueadores de múltiplos módulos
**Epic**: Barão Hub - Schema Alignment & Multi-Tenancy Hardening

---

## Visão Geral

Conjunto de 5 stories para sincronizar Prisma schema com banco de dados, corrigir vulnerabilidades de segurança (RLS), e validar/corrigir DTOs do backend.

**Impacto**:
- 📍 Bloqueia: Stock, Sales, Customers modules
- 📊 Afeta: 28+ tabelas multi-tenant
- 🔐 Segurança: Multi-tenancy compliance
- ⚡ Performance: RLS query optimization

**Timeline Total**: 2-3 dias

---

## STORY 1: Diagnóstico de Schema - AUDIT_SCHEMA_ISSUES

**ID**: SCHEMA-AUDIT-001
**Título**: Executar auditoria completa de schema Prisma vs Supabase
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 30 minutos
**Responsável**: @data-engineer (Dara) ou @dev

### Descrição

Executar 3 scripts SQL no Supabase SQL Editor para diagnosticar todos os desalinhamentos entre:
- Prisma schema (`backend/prisma/schema.prisma`)
- Supabase database real
- RLS policies
- Indexes

### Acceptance Criteria

- [ ] Script 1 (AUDIT_SCHEMA_ISSUES.sql) executado com sucesso
  - [ ] Todos 10 checks completados
  - [ ] Output capturado (screenshot/arquivo)
  - [ ] Resultado: `product_variations` tem `hub_company_id`? SIM/NÃO
  - [ ] Resultado: `stock_movements` tem `supplier_id`? SIM/NÃO
  - [ ] Resultado: `catalog_item_measurements.schema_id` é nullable? SIM/NÃO

- [ ] Script 2 (VALIDATE_RLS_POLICIES.sql) executado
  - [ ] Nenhuma política com USING (true)
  - [ ] Nenhuma política com WITH CHECK (true)
  - [ ] Todas tabelas com `hub_company_id` têm RLS habilitado

- [ ] Script 3 (VALIDATE_VIEWS.sql) executado
  - [ ] Lista de views existentes documentada
  - [ ] Views faltando identificadas

- [ ] Relatório de achados gerado com:
  - [ ] Status de cada check (✅/❌/⚠️)
  - [ ] Listagem de problemas encontrados
  - [ ] Impacto de cada problema
  - [ ] Prioridade de fix

### Scope IN
- Executar 3 SQL scripts fornecidos
- Documentar achados
- Identificar bloqueadores

### Scope OUT
- Corrigir problemas (próximas stories)
- Alterar código

### Arquivos Envolvidos
- SQL Scripts (fornecidos em PROJECT_CONTEXT.md)
- Output: `docs/qa/schema-audit-20260221.log`

### Checklist
- [ ] Abrir Supabase SQL Editor em production
- [ ] Copiar-colar Script 1 e executar
- [ ] Capturar resultado (screenshot)
- [ ] Repetir para Scripts 2 e 3
- [ ] Documentar achados em arquivo
- [ ] Revisar com @architect

---

## STORY 2: Fix Product Variations Schema - ADD HUB_COMPANY_ID

**ID**: SCHEMA-FIX-002
**Título**: Adicionar hub_company_id a product_variations (se faltando)
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 45 minutos
**Responsável**: @data-engineer (Dara)

### Descrição

Se Story 1 identificou que `product_variations` falta `hub_company_id`:
1. Executar migration SQL para adicionar coluna
2. Atualizar Prisma schema
3. Regenerar Prisma client
4. Validar com testes

**IMPORTANTE**: Este é um change destrutivo. Requer backup e planejamento.

### Acceptance Criteria

- [ ] Script 4 (FIX_PRODUCT_VARIATIONS_SCHEMA.sql) executado (COM BACKUP!)
  - [ ] `product_variations.hub_company_id` adicionado como NOT NULL
  - [ ] Foreign key para `core_companies` criado
  - [ ] Índice `idx_product_variations_company` criado
  - [ ] RLS policy criada
  - [ ] Sem erros na execução

- [ ] Prisma schema atualizado
  - [ ] `product_variations` model tem `hub_company_id` field
  - [ ] FK relation para `core_companies` declarada
  - [ ] @db.Uuid anotação correta

- [ ] Prisma client regenerado
  ```bash
  npx prisma generate
  npm run typecheck  # 0 errors
  ```

- [ ] SQL Validation queries executadas
  ```sql
  SELECT COUNT(*) FROM mod_stock.product_variations
  WHERE hub_company_id IS NULL;
  -- Expected: 0
  ```

- [ ] Testes passam
  ```bash
  npm run test -- src/stock/stock.service.spec.ts
  ```

### Scope IN
- Executar migration SQL
- Atualizar Prisma schema.prisma
- Regenerar Prisma client
- Validar com queries SQL
- Rodar testes

### Scope OUT
- Corrigir outros esquemas
- Atualizar DTOs (próxima story)

### Arquivos Envolvidos
- `supabase/migrations/20260221000004_add_hub_company_id_to_product_variations.sql` (nova)
- `backend/prisma/schema.prisma` (update)
- `backend/src/stock/stock.service.spec.ts` (validate)

### Checklist
- [ ] Fazer backup da database ANTES de começar
- [ ] Ler Script 4 completo antes de executar
- [ ] Executar em staging/dev primeiro (se possível)
- [ ] Capturar output SQL
- [ ] Atualizar Prisma schema
- [ ] npx prisma generate
- [ ] npm run typecheck
- [ ] npm run test
- [ ] Validar SELECT COUNT query
- [ ] Comunicar ao time que migration foi aplicada

### Bloqueadores
- Precisa que Story 1 identifique o problema
- Requer acesso write ao Supabase

---

## STORY 3: Fix CreateCustomerDto - Remove Legacy company_id

**ID**: BACKEND-DTO-003
**Título**: Corrigir CreateCustomerDto - remover company_id legacy, injetar hub_company_id
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 1 hora
**Responsável**: @dev (Dex)

### Descrição

O DTO `CreateCustomerDto` ainda aceitava campo `company_id` (legacy), violando design multi-tenant.

**Mudanças**:
1. Remover field `company_id` do DTO
2. Adicionar `@ApiProperty()` a TODOS campos
3. Adicionar validação CPF/CNPJ
4. Adicionar validação de CEP/estado brasileiro
5. Implementar injeção automática de `hub_company_id` no controller

### Acceptance Criteria

- [ ] CreateCustomerDto refatorizado
  - [ ] REMOVIDO: `company_id` field
  - [ ] ADICIONADO: `@ApiProperty()` em todos campos
  - [ ] ADICIONADO: `@MinLength(3)` em `name`
  - [ ] ADICIONADO: `@Matches()` para CEP formato XXXXX-XXX
  - [ ] ADICIONADO: `@Matches()` para estado (2 letras)
  - [ ] ADICIONADO: `@Matches()` para phone
  - [ ] CustomerType enum criado (PF | PJ)
  - [ ] JSDoc comment explicando que hub_company_id é injetado

- [ ] CustomersController atualizado
  - [ ] `@CompanyScope()` decorator adicionado
  - [ ] `hub_company_id` injetado automaticamente
  - [ ] Validação que companyId não pode vir do cliente

- [ ] Testes atualizados
  - [ ] Unit tests para CreateCustomerDto
  - [ ] Integration test criando customer com empresa correta
  - [ ] Test validando que company_id no body é ignorado/erro

- [ ] Swagger documentação atualizada
  - [ ] `/api/customers POST` mostra novo schema
  - [ ] Exemplo request sem company_id

- [ ] Sem erros de compilação
  ```bash
  npm run typecheck  # 0 errors
  npm run test  # All tests passing
  npm run lint  # 0 warnings
  ```

### Scope IN
- Refatorar CreateCustomerDto
- Atualizar CustomersController
- Adicionar validações
- Criar CustomerType enum
- Atualizar testes e Swagger

### Scope OUT
- Corrigir outros DTOs
- Migração de dados (não há dados legais que precisam conversão)

### Arquivos Envolvidos
- `backend/src/customers/dto/create-customer.dto.ts` (major refactor)
- `backend/src/customers/customers.controller.ts` (update injection)
- `backend/src/customers/customers.service.ts` (no changes needed)
- `backend/src/customers/customers.service.spec.ts` (update tests)

### Código Referência
Veja `docs/PROJECT_CONTEXT.md` seção "FIX 2: CreateCustomerDto" para código pronto.

### Checklist
- [ ] Ler CreateCustomerDto atual
- [ ] Remover company_id
- [ ] Adicionar todos @ApiProperty decorators
- [ ] Adicionar @Matches() validações
- [ ] Criar CustomerType enum
- [ ] Atualizar controller com @CompanyScope()
- [ ] Atualizar testes
- [ ] npm run typecheck
- [ ] npm run test
- [ ] npm run lint

### Bloqueadores
- Nenhum (independent fix)

---

## STORY 4: Fix CreateProposalDto - payment_terms Type & Amounts Validation

**ID**: BACKEND-DTO-004
**Título**: Corrigir CreateProposalDto - payment_terms @IsString e amounts @IsPositive
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 45 minutos
**Responsável**: @dev (Dex)

### Descrição

O DTO `CreateProposalDto` tem dois bugs críticos:
1. `payment_terms` decorado com `@IsUUID()` mas é STRING
2. `gross_amount`, `discount_amount`, `total` faltam `@IsPositive()`

**Mudanças**:
1. Corrigir `payment_terms`: `@IsString()` (não `@IsUUID()`)
2. Adicionar `@IsPositive()` em amounts
3. Adicionar enums `QuoteType` e `ProposalStatus`
4. Adicionar `@ApiProperty()` documentação
5. Type coercion com `@Type(() => Number)`

### Acceptance Criteria

- [ ] CreateProposalDto refatorizado
  - [ ] CORRIGIDO: `payment_terms` é `@IsString()` (não `@IsUUID()`)
  - [ ] ADICIONADO: `@IsPositive()` em `gross_amount`
  - [ ] ADICIONADO: `@IsPositive()` em `discount_amount`
  - [ ] ADICIONADO: `@IsPositive()` em `total`
  - [ ] ADICIONADO: `@Type(() => Number)` para coercion
  - [ ] QuoteType enum criado (WOOD | FURNITURE)
  - [ ] ProposalStatus enum criado (DRAFT | SENT | ACCEPTED | REJECTED)
  - [ ] ADICIONADO: `@ApiProperty()` em todos campos
  - [ ] REMOVIDO: `calc_snapshot` de CreateProposalItemDto (use dedicated endpoint)

- [ ] CreateProposalItemDto refatorizado
  - [ ] ADICIONADO: `@IsPositive()` em `quantity`, `unit_price`, `total_price`
  - [ ] ADICIONADO: `@Type(() => Number)` para coercion
  - [ ] ADICIONADO: `@ApiProperty()` documentação
  - [ ] REMOVIDO: `calc_snapshot` (any type)

- [ ] SalesController atualizado (sem mudanças de comportamento)

- [ ] Testes atualizados
  - [ ] Test creating proposal com amounts positivos
  - [ ] Test rejeitando proposal com amounts negativos
  - [ ] Test que payment_terms aceita string

- [ ] Sem erros de compilação
  ```bash
  npm run typecheck  # 0 errors
  npm run test -- src/sales/sales.service.spec.ts
  ```

### Scope IN
- Refatorar CreateProposalDto
- Refatorar CreateProposalItemDto
- Criar enums QuoteType, ProposalStatus
- Adicionar validações
- Atualizar testes

### Scope OUT
- Corrigir lógica de cálculo de preços
- Corrigir outros DTOs

### Arquivos Envolvidos
- `backend/src/sales/dto/create-proposal.dto.ts` (major refactor)
- `backend/src/sales/sales.controller.ts` (no changes)
- `backend/src/sales/sales.service.spec.ts` (update tests)

### Código Referência
Veja `docs/PROJECT_CONTEXT.md` seção "FIX 3: CreateProposalDto" para código pronto.

### Checklist
- [ ] Ler CreateProposalDto atual
- [ ] CORRIGIR payment_terms: @IsString()
- [ ] ADICIONAR @IsPositive() em amounts
- [ ] Criar QuoteType enum
- [ ] Criar ProposalStatus enum
- [ ] Adicionar @ApiProperty() documentação
- [ ] Remover calc_snapshot
- [ ] Adicionar @Type(() => Number)
- [ ] Atualizar testes
- [ ] npm run typecheck
- [ ] npm run test

### Bloqueadores
- Nenhum (independent fix)

---

## STORY 5: Fix CreateStockMovementDto - Validação Completa

**ID**: BACKEND-DTO-005
**Título**: Validar e completar CreateStockMovementDto - supplier_id, quantities, documentação
**Prioridade**: 🟠 ALTO
**Estimativa**: 45 minutos
**Responsável**: @dev (Dex)

### Descrição

O DTO `CreateStockMovementDto` tem validações incompletas:
1. `supplier_id` falta `@IsUUID()`
2. `quantity`, `unit_price`, `total_amount` faltam `@IsPositive()`
3. Falta `@ApiProperty()` documentação
4. MovementType não é enum TypeScript

**Mudanças**:
1. Adicionar `@IsUUID()` em `supplier_id`
2. Adicionar `@IsPositive()` em quantidades/preços
3. Criar `MovementType` como enum
4. Adicionar `@Type(() => Number)` para coercion
5. Adicionar `@ApiProperty()` documentação

### Acceptance Criteria

- [ ] CreateStockMovementDto validado
  - [ ] ADICIONADO: `@IsUUID()` em `supplier_id`
  - [ ] ADICIONADO: `@IsPositive()` em `quantity`, `unit_price`, `total_amount`
  - [ ] ADICIONADO: `@Type(() => Number)` para coercion
  - [ ] ADICIONADO: `@ApiProperty()` em todos campos
  - [ ] MovementType criado como enum TypeScript
  - [ ] Mensagens de erro customizadas para validação

- [ ] StockController sem mudanças

- [ ] Testes atualizados
  - [ ] Test rejeitando supplier_id inválido
  - [ ] Test rejeitando quantity negativa
  - [ ] Test acceptando supplier_id válido (novo campo)

- [ ] Sem erros de compilação
  ```bash
  npm run typecheck  # 0 errors
  npm run test -- src/stock/stock.service.spec.ts
  ```

### Scope IN
- Validar CreateStockMovementDto
- Criar MovementType enum
- Adicionar @IsPositive(), @IsUUID()
- Documentar com @ApiProperty()
- Type coercion

### Scope OUT
- Corrigir outros DTOs (fazer em stories separadas)
- Lógica de stock movements (apenas validação)

### Arquivos Envolvidos
- `backend/src/stock/dto/create-stock-movement.dto.ts` (update)
- `backend/src/stock/stock.service.spec.ts` (update tests)

### Código Referência
Veja `docs/PROJECT_CONTEXT.md` seção "FIX 1: CreateStockMovementDto" para código pronto.

### Checklist
- [ ] Ler CreateStockMovementDto atual
- [ ] Criar MovementType enum
- [ ] Adicionar @IsUUID() a supplier_id
- [ ] Adicionar @IsPositive() a quantidades
- [ ] Adicionar @Type(() => Number)
- [ ] Adicionar @ApiProperty() documentação
- [ ] Melhorar mensagens de erro
- [ ] Atualizar testes
- [ ] npm run typecheck
- [ ] npm run test

### Bloqueadores
- Nenhum (independent fix)

---

## STORY 6: Prisma Schema Sync & Validation

**ID**: SCHEMA-SYNC-006
**Título**: Sincronizar Prisma schema com banco e validar compilação
**Prioridade**: 🟠 ALTO
**Estimativa**: 30 minutos
**Responsável**: @dev (Dex)

### Descrição

Após Stories 2-5 (schema fixes e DTO updates), sincronizar Prisma client e validar compilação.

### Acceptance Criteria

- [ ] Prisma client regenerado
  ```bash
  cd backend
  npx prisma generate
  # Output: ✓ Generated Prisma Client
  ```

- [ ] TypeScript compilation OK
  ```bash
  npm run typecheck
  # Expected: 0 errors
  ```

- [ ] ESLint validation OK
  ```bash
  npm run lint
  # Expected: 0 errors
  ```

- [ ] Testes passam
  ```bash
  npm run test
  # Expected: All tests passing
  ```

- [ ] Prisma migrations status
  ```bash
  npx prisma migrate status
  # Expected: All migrations up to date
  ```

- [ ] No warnings na compilação NestJS
  ```bash
  npm run build
  # Expected: Build successful with 0 warnings
  ```

### Scope IN
- Regenerar Prisma client
- Validar TypeScript
- Validar linter
- Rodar tests
- Compilar backend

### Scope OUT
- Corrigir erros de compilação (resolve separadamente)

### Arquivos Envolvidos
- `backend/prisma/schema.prisma` (should be in sync)
- `backend/package.json` (scripts)

### Checklist
- [ ] npx prisma generate
- [ ] npm run typecheck
- [ ] npm run lint
- [ ] npm run test
- [ ] npx prisma migrate status
- [ ] npm run build
- [ ] Todos os comandos OK

### Bloqueadores
- Depende de Stories 2-5 completadas

---

## STORY 7: QA Validation & Smoke Tests

**ID**: QA-VALIDATION-007
**Título**: Validar todas as correções com QA checklist e smoke tests
**Prioridade**: 🟠 ALTO
**Estimativa**: 1 hora
**Responsável**: @qa (QA team)

### Descrição

Validar que todas as correções (Stories 1-6) foram bem-sucedidas. Executar QA checklist e smoke tests.

### Acceptance Criteria

**RLS Security Validation**
- [ ] Executar script de validação RLS (Script 2 da Story 1)
  - [ ] Nenhuma policy com USING (true)
  - [ ] Nenhuma policy com WITH CHECK (true)
  - [ ] Todas tabelas com hub_company_id têm RLS

**Schema Validation**
- [ ] product_variations tem hub_company_id
- [ ] stock_movements tem supplier_id
- [ ] catalog_item_measurements.schema_id é nullable
- [ ] Todos índices RLS existem

**DTO Validation**
- [ ] CreateCustomerDto swagger mostra novo schema (sem company_id)
- [ ] CreateProposalDto swagger mostra payment_terms como string
- [ ] CreateStockMovementDto swagger mostra supplier_id com @IsUUID

**Functional Tests**
- [ ] Criar customer via API (não com company_id)
  - [ ] Hub company ID injetado automaticamente
  - [ ] Customer criado com hub_company_id correto

- [ ] Criar stock movement com supplier_id
  - [ ] Validação UUID em supplier_id funciona
  - [ ] Quantity positiva requerida

- [ ] Criar proposal com payment_terms
  - [ ] Aceita string (não UUID)
  - [ ] Amounts precisam ser positivos

**Regression Tests**
- [ ] Existing functionality não quebrou
- [ ] Stock module ainda funciona
- [ ] Customers module ainda funciona
- [ ] Sales module ainda funciona

**Performance Tests**
- [ ] RLS queries com hub_company_id usam index
  ```sql
  EXPLAIN ANALYZE SELECT * FROM inventory_cycles
  WHERE hub_company_id = '...'
  LIMIT 10;
  -- Expected: Index Scan
  ```

### Scope IN
- Executar validation scripts
- Validar schema
- Testar DTOs
- Functional tests
- Regression tests
- Performance baseline

### Scope OUT
- Corrigir erros encontrados (escalate)

### Arquivos Envolvidos
- SQL Validation scripts
- QA Test Suite (backend/test/)
- Swagger/OpenAPI docs

### Checklist
- [ ] RLS validation script executado
- [ ] Schema validation OK
- [ ] DTO swagger updated
- [ ] Customer creation test passed
- [ ] Stock movement test passed
- [ ] Proposal creation test passed
- [ ] Regression tests passed
- [ ] Performance baseline acceptable
- [ ] Documentar resultados

### Bloqueadores
- Depende de Stories 1-6 completadas

---

## Roadmap de Execução

### Dia 1 (2-3 horas)
```
STORY 1 (30 min) → Diagnóstico
   ↓
STORY 2 (45 min) → Fix product_variations (se necessário)
   ↓
STORY 3 (1h) + STORY 4 (45 min) → Fixes DTOs (paralelo possível)
```

### Dia 2 (1-2 horas)
```
STORY 5 (45 min) → Fix CreateStockMovementDto
   ↓
STORY 6 (30 min) → Prisma Sync & Validate
   ↓
STORY 7 (1h) → QA Validation
```

---

## Dependências Entre Stories

```
STORY 1 (Audit)
  ├─→ STORY 2 (Fix product_variations) [if needed]
  │     ├─→ STORY 6 (Prisma Sync)
  │     │     └─→ STORY 7 (QA)
  │
  └─→ STORY 3 (Fix CreateCustomerDto) [independent]
        ├─→ STORY 6
        │
  └─→ STORY 4 (Fix CreateProposalDto) [independent]
        ├─→ STORY 6
        │
  └─→ STORY 5 (Fix CreateStockMovementDto) [independent]
        └─→ STORY 6
```

**Execução Paralela Possível**:
- Stories 3, 4, 5 podem rodar em paralelo
- Story 2 depende de Story 1
- Story 6 depende de Stories 2-5
- Story 7 depende de Story 6

---

## Notas Importantes

### Para @data-engineer (Dara):
- Focar em Stories 1 e 2
- Usar scripts SQL fornecidos
- Fazer BACKUP antes de Story 2
- Testar em staging primeiro

### Para @dev (Dex):
- Focar em Stories 3, 4, 5
- Código pronto disponível em `docs/PROJECT_CONTEXT.md`
- Copiar-colar dos exemplos
- Rodar npm run typecheck depois

### Para @qa:
- Validar todos os steps de cada story
- Usar checklist de validação
- Reportar problemas imediatamente
- Performance baseline importante

### General:
- Não implementar features novas até Stories 1-7 completadas
- Não mergear PRs que usem stock/customers/sales até DTO fixes
- Comunicar bloqueadores imediatamente
- Atualizar status diariamente

---

## Scripts SQL Fornecidos

Todos os scripts estão documentados em `docs/PROJECT_CONTEXT.md`:

1. **AUDIT_SCHEMA_ISSUES.sql** - 10 checks de validação
2. **VALIDATE_RLS_POLICIES.sql** - 9 testes de segurança
3. **VALIDATE_VIEWS.sql** - Mapeamento de views
4. **FIX_PRODUCT_VARIATIONS_SCHEMA.sql** - Adiciona hub_company_id
5. **GENERATE_PRISMA_MIGRATION.sql** - Instruções para sync

---

## Problemas Conhecidos

### Se Story 1 não encontrar problemas:
- `product_variations` já tem `hub_company_id` ✅
- `stock_movements` já tem `supplier_id` ✅
- Skip Story 2, ir direto para Stories 3-5

### Se Story 6 falhar na compilação:
- Verificar `backend/prisma/schema.prisma` sintaxe
- Rodar `npx prisma validate`
- Escalate se erros não conseguem ser resolvidos

### Se Story 7 encontrar falhas de RLS:
- Executar Script 2 novamente
- Verificar se migration 20260221000001 foi aplicada
- Escalate para @architect

---

**Documento criado por**: @architect (Aria)
**Para execução por**: @data-engineer (Dara), @dev (Dex), @qa (QA team)
**Status**: Pronto para @sm (River) criar as stories formais ou para execução direta
