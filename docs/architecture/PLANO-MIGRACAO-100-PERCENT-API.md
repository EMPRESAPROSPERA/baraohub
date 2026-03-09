# 🚀 PLANO DE MIGRAÇÃO: 100% API - FINANCEIRO

**Status:** 📋 PLANEJAMENTO
**Prioridade:** 🔴 CRÍTICO
**Timeline:** Fase 1 (Financeiro) - 1 semana

---

## 📍 Objetivo

Remover **100% das queries direto Supabase** do módulo Financeiro.
- ❌ **Antes:** Frontend → Supabase direto
- ✅ **Depois:** Frontend → API NestJS → Supabase

---

## 🗺️ MAPA DE QUERIES A MIGRAR

### Frontend Financeiro (7 arquivos, ~35 queries)

```
1. 📄 contas/pages/Financeiro.tsx (16 refs fetch/api)
   ✅ Já usa API - SKIP

2. 📄 contas/pages/FinanceiroAlt.tsx (14 refs fetch/api)
   ✅ Já usa API - SKIP

3. 📄 contas/components/ConfiguracoesFinanceiras.tsx (27 hub_company_id queries)
   ❌ MIGRAR para API endpoints

4. 📄 contas/components/CommissionRulesManager.tsx (1+1 hub/legacy)
   ❌ MIGRAR para API endpoints

5. 📄 precificacao/nicho/madereira/components/GradesManager.tsx (1+1)
   ❌ MIGRAR para API endpoints

6. 📄 precificacao/nicho/madereira/components/SpeciesManager.tsx (1+1)
   ❌ MIGRAR para API endpoints

7. 📄 precificacao/.../precificacao-madeiras/components/GradesManager.tsx (1+1)
   ❌ MIGRAR para API endpoints

8. 📄 precificacao/.../precificacao-madeiras/components/SpeciesManager.tsx (1+1)
   ❌ MIGRAR para API endpoints
```

---

## 📋 QUERIES A MIGRAR (Detalhado)

### ConfiguracoesFinanceiras.tsx (MAIOR - 27 queries)

```typescript
// QUERIES DIRETAS QUE PRECISA VIRAR ENDPOINTS:

// 1. BANK ACCOUNTS (Contas Bancárias)
GET /api/finance/bank-accounts  // Lista
POST /api/finance/bank-accounts  // Criar
PUT /api/finance/bank-accounts/:id  // Atualizar
DELETE /api/finance/bank-accounts/:id  // Deletar

// 2. CHART OF ACCOUNTS (Plano de Contas)
GET /api/finance/chart-of-accounts  // Lista
POST /api/finance/chart-of-accounts  // Criar
PUT /api/finance/chart-of-accounts/:id  // Atualizar
DELETE /api/finance/chart-of-accounts/:id  // Deletar

// 3. COST CENTERS (Centros de Custo)
GET /api/finance/cost-centers  // Lista
POST /api/finance/cost-centers  // Criar
PUT /api/finance/cost-centers/:id  // Atualizar
DELETE /api/finance/cost-centers/:id  // Deletar

// 4. PAYMENT METHODS (Formas de Pagamento)
GET /api/finance/payment-methods  // Lista
POST /api/finance/payment-methods  // Criar
PUT /api/finance/payment-methods/:id  // Atualizar
DELETE /api/finance/payment-methods/:id  // Deletar

// 5. PAYMENT RULES (Regras de Pagamento)
GET /api/finance/payment-rules  // Lista
POST /api/finance/payment-rules  // Criar
PUT /api/finance/payment-rules/:id  // Atualizar
DELETE /api/finance/payment-rules/:id  // Deletar

// 6. MONTHLY TARGETS (Metas Mensais)
GET /api/finance/monthly-targets  // Lista
POST /api/finance/monthly-targets  // Criar
PUT /api/finance/monthly-targets/:id  // Atualizar
DELETE /api/finance/monthly-targets/:id  // Deletar

// 7. CHART CATEGORIES (Categorias de Contas)
GET /api/finance/chart-categories  // Lista
POST /api/finance/chart-categories  // Criar
DELETE /api/finance/chart-categories/:id  // Deletar

// 8. CHART SUBCATEGORIES (Subcategorias)
GET /api/finance/chart-subcategories  // Lista
POST /api/finance/chart-subcategories  // Criar
DELETE /api/finance/chart-subcategories/:id  // Deletar

// 9. CARD BRANDS (Bandeiras de Cartão)
GET /api/finance/card-brands  // Lista
POST /api/finance/card-brands  // Criar
PUT /api/finance/card-brands/:id  // Atualizar
DELETE /api/finance/card-brands/:id  // Deletar

// 10. PAYMENT CONFIGS (Configurações de Pagamento)
GET /api/finance/payment-configs  // Lista
POST /api/finance/payment-configs  // Criar/Upsert
PUT /api/finance/payment-configs/:id  // Atualizar
DELETE /api/finance/payment-configs/:id  // Deletar
```

### CommissionRulesManager.tsx (3 queries)

```typescript
GET /api/finance/commission-rules  // Lista
POST /api/finance/commission-rules  // Criar
PUT /api/finance/commission-rules/:id  // Atualizar
```

### GradesManager.tsx & SpeciesManager.tsx (8 queries)

```typescript
// Grades
GET /api/finance/pricing/grades  // Lista
POST /api/finance/pricing/grades  // Criar
PUT /api/finance/pricing/grades/:id  // Atualizar
DELETE /api/finance/pricing/grades/:id  // Deletar

// Species
GET /api/finance/pricing/species  // Lista
POST /api/finance/pricing/species  // Criar
PUT /api/finance/pricing/species/:id  // Atualizar
DELETE /api/finance/pricing/species/:id  // Deletar
```

---

## 🏗️ ESTRUTURA DO BACKEND (A CRIAR)

```
backend/src/finance/
├── finance.controller.ts (EXPANDIR com novos endpoints)
├── finance.service.ts (ADICIONAR novos métodos)
├── services/
│   ├── financial-assistant.service.ts (EXISTENTE)
│   ├── bank-accounts.service.ts (NOVO)
│   ├── chart-of-accounts.service.ts (NOVO)
│   ├── cost-centers.service.ts (NOVO)
│   ├── payment-methods.service.ts (NOVO)
│   ├── payment-rules.service.ts (NOVO)
│   ├── payment-configs.service.ts (NOVO)
│   ├── card-brands.service.ts (NOVO)
│   ├── commission-rules.service.ts (NOVO)
│   └── pricing.service.ts (NOVO - grades + species)
├── dto/
│   ├── financial-assistant.dto.ts (EXISTENTE)
│   ├── bank-accounts.dto.ts (NOVO)
│   ├── chart-of-accounts.dto.ts (NOVO)
│   ├── cost-centers.dto.ts (NOVO)
│   ├── payment-methods.dto.ts (NOVO)
│   ├── payment-rules.dto.ts (NOVO)
│   ├── payment-configs.dto.ts (NOVO)
│   ├── card-brands.dto.ts (NOVO)
│   ├── commission-rules.dto.ts (NOVO)
│   └── pricing.dto.ts (NOVO)
└── finance.module.ts (ATUALIZAR imports)
```

---

## 📊 FASE 1: ESTRUTURA DO ENDPOINT

### Padrão a seguir:

```typescript
// backend/src/finance/finance.controller.ts

// Exemplo: Bank Accounts
@Controller('finance')
export class FinanceController {

  /**
   * GET /api/finance/bank-accounts
   * Listar contas bancárias da empresa do usuário
   */
  @Get('bank-accounts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getBankAccounts(
    @UserPayload() user: JwtPayload,
    @Query('active_only') activeOnly?: boolean,
  ) {
    return this.bankAccountsService.findByCompany(
      user.company_id,
      activeOnly
    );
  }

  /**
   * POST /api/finance/bank-accounts
   * Criar nova conta bancária
   */
  @Post('bank-accounts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createBankAccount(
    @UserPayload() user: JwtPayload,
    @Body() createBankAccountDto: CreateBankAccountDto,
  ) {
    return this.bankAccountsService.create(
      user.company_id,
      createBankAccountDto
    );
  }

  /**
   * PUT /api/finance/bank-accounts/:id
   * Atualizar conta bancária
   */
  @Put('bank-accounts/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateBankAccount(
    @UserPayload() user: JwtPayload,
    @Param('id') id: string,
    @Body() updateBankAccountDto: UpdateBankAccountDto,
  ) {
    return this.bankAccountsService.update(
      user.company_id,
      id,
      updateBankAccountDto
    );
  }

  /**
   * DELETE /api/finance/bank-accounts/:id
   * Deletar conta bancária
   */
  @Delete('bank-accounts/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async deleteBankAccount(
    @UserPayload() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.bankAccountsService.delete(user.company_id, id);
  }
}
```

### Service Pattern:

```typescript
// backend/src/finance/services/bank-accounts.service.ts

@Injectable()
export class BankAccountsService {

  // SEMPRE validar company_id no backend!
  async findByCompany(companyId: string, activeOnly?: boolean) {
    return this.supabase
      .from('vw_mod_finance_bank_accounts')
      .select('*')
      .eq('hub_company_id', companyId)  // ← VALIDAÇÃO
      .eq('is_active', activeOnly ?? true)
      .order('bank_name');
  }

  async create(companyId: string, dto: CreateBankAccountDto) {
    // Validar que usuário pertence à company
    await this.validateUserCompanyAccess(companyId);

    return this.supabase
      .from('bank_accounts')
      .insert([{
        hub_company_id: companyId,  // ← FORÇADO no backend
        ...dto,
      }]);
  }

  async update(companyId: string, id: string, dto: UpdateBankAccountDto) {
    // Validar ownership
    const record = await this.getRecord(companyId, id);
    if (!record) throw new NotFoundException();

    return this.supabase
      .from('bank_accounts')
      .update(dto)
      .eq('id', id)
      .eq('hub_company_id', companyId);  // ← DUPLA VALIDAÇÃO
  }

  async delete(companyId: string, id: string) {
    const record = await this.getRecord(companyId, id);
    if (!record) throw new NotFoundException();

    return this.supabase
      .from('bank_accounts')
      .delete()
      .eq('id', id)
      .eq('hub_company_id', companyId);  // ← DUPLA VALIDAÇÃO
  }
}
```

---

## ✅ CHECKLIST DE IMPLEMENTAÇÃO

### Phase 1: BANK ACCOUNTS (3 dias)
- [ ] Criar `BankAccountsService`
- [ ] Criar `bank-accounts.dto.ts`
- [ ] Adicionar endpoints no controller (GET, POST, PUT, DELETE)
- [ ] Migrar ConfiguracoesFinanceiras.tsx
- [ ] Testar isolamento multi-tenant
- [ ] Commit

### Phase 2: CHART OF ACCOUNTS + CATEGORIES (2 dias)
- [ ] Criar `ChartOfAccountsService`
- [ ] Criar DTOs
- [ ] Endpoints
- [ ] Migrar frontend
- [ ] Commit

### Phase 3: COST CENTERS (1 dia)
- [ ] Criar `CostCentersService`
- [ ] Endpoints
- [ ] Migrar frontend
- [ ] Commit

### Phase 4: PAYMENT METHODS + RULES + CONFIGS (2 dias)
- [ ] Criar `PaymentMethodsService`, `PaymentRulesService`, `PaymentConfigsService`
- [ ] Endpoints
- [ ] Migrar frontend
- [ ] Commit

### Phase 5: CARD BRANDS + COMMISSION RULES (1 dia)
- [ ] Criar services
- [ ] Endpoints
- [ ] Migrar frontend
- [ ] Commit

### Phase 6: PRICING (1 dia)
- [ ] Criar `PricingService`
- [ ] Endpoints (grades + species)
- [ ] Migrar frontend
- [ ] Commit

---

## 🎯 BENEFÍCIOS FINAIS

```
✅ Isolamento garantido no backend (dupla validação)
✅ Auditoria centralizada (todas ops no backend)
✅ RLS como segunda camada (não primeira)
✅ Fácil adicionar regras de negócio
✅ API documentada (Swagger automático)
✅ ZERO vazamentos de dados
```

---

**Próximo passo:** Você quer que eu comece pela **Phase 1: BANK ACCOUNTS**?

Vou:
1. ✅ Criar `BankAccountsService` completo
2. ✅ Adicionar DTOs
3. ✅ Expandir controller
4. ✅ Migrar ConfiguracoesFinanceiras.tsx
5. ✅ Testar e commitar

**Vamos começar?** 🚀
