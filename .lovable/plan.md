

## Plano: Unificar fonte de dados Form ↔ Configurações + corrigir Forma de Pagamento

### Causa-raiz (auditada)

A página real em uso é `src/modules/financeiro/contas/pages/Financeiro.tsx` (form `FinanceiroDialogs.tsx`, dados via `useAllFinanceData`). A `ConfiguracoesFinanceiras` está duplicada e usa **filtros e cache keys diferentes** dos hooks consumidos pelo formulário.

**3 bugs:**

1. **`PaymentTermsSelect` recebe `companyId={undefined}` hard-coded** (`FinanceiroDialogs.tsx` linha 239). Isso desabilita TODOS os queries internos (`payment-methods`, `payment-rules`, `payment-configs`) → "Forma de Pagamento" fica vazia.

2. **Cache keys divergentes** entre form e Configurações:
   - Form (`useFinanceData.ts`): `['chart-of-accounts', companyId]`, filtro `.eq('hub_company_id', companyId)`
   - Config (`ConfiguracoesFinanceiras.tsx`): `['chart-of-accounts', companyId, sisterCompanyIds]`, filtro `.in('hub_company_id', sharedScopeIds)`
   - Resultado: dois caches independentes → criar conta em Configurações não aparece no form (e vice-versa); listas podem divergir.

3. **Configurações exibe "Nenhuma conta"** apesar do banco ter 90 contas Móveis. Como `sharedScopeIds = [...sisterCompanyIds, companyId]` e `sisterCompanyIds` aqui vem de `useSisterCompanies` que retorna `[companyId]`, o `.in()` deveria funcionar. Investigar se `companyId` está chegando vazio na Configurações no momento da renderização (timing/condition `!!companyId`) ou se a query está em cache antigo de quando companyId era nulo.

### Correções (escopo cirúrgico — apenas Móveis/forms compartilhados)

**1. `src/modules/financeiro/contas/components/FinanceiroDialogs.tsx`**
- Adicionar prop `companyId` à interface
- Passar `companyId={companyId}` para `<PaymentTermsSelect>` (linha 239)

**2. `src/modules/financeiro/contas/pages/Financeiro.tsx`**
- Passar `companyId={effectiveCompanyId}` ao montar `<FinanceiroDialogs>`

**3. Unificar fonte (cache keys + filtros idênticos) — `ConfiguracoesFinanceiras.tsx`** (`components/`)
- Substituir as queries internas (`chart-of-accounts`, `cost-centers`, `payment-methods`, `bank-accounts`, `payment-rules`, `payment-configs`, `card-brands`) por **chamadas aos mesmos hooks** já usados pelo form: `useChartOfAccounts(companyId)`, `useCostCenters(companyId)`, etc. de `useFinanceData.ts`.
- Isso garante: mesma query key, mesmo filtro `.eq('hub_company_id', companyId)`, mesmo cache → criar/editar em Configurações reflete instantaneamente no formulário Novo Lançamento.
- Mutations (criar/editar/excluir) já invalidam a key `['chart-of-accounts', companyId]` etc. — confirmar que estão usando o mesmo padrão de invalidação.

**4. Validação no preview (live)**
- Abrir `/financeiro` como Móveis
- Configurações → Plano de Contas: deve listar as 90 contas seedadas
- Configurações → Centros de Custo: deve listar os 7 centros
- Configurações → Formas de Pagamento: listar os métodos
- Aba Dashboard → Novo Lançamento: confirmar que Plano de Contas, Centro de Custo e Forma de Pagamento estão preenchidos com **a mesma lista** que aparece em Configurações
- Criar nova conta em Configurações → abrir form Novo Lançamento → conta nova aparece imediatamente (sem reload)

### Escopo NÃO alterado

- Madeiras: zero alterações
- `madereira/pages/Financeiro.tsx` e `madereira/components/ConfiguracoesFinanceiras.tsx`: intactos
- Schema do banco, RLS, Edge functions: sem mudanças
- Cores: tema azul Móveis preservado

### Risco
Baixo. Substituições de queries por hooks já testados e em uso pelo formulário; correção pontual de prop `companyId`.

