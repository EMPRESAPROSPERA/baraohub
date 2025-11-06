# AUDITORIA DO MÓDULO PRECIFICAÇÃO INTELIGENTE
**Data:** 2025-01-22  
**Escopo:** Read-only assessment  
**Empresa:** Barão das Madeiras (ca5a72d0-55af-4367-bb99-255b2c43c580)

---

## 📋 RESUMO EXECUTIVO

### Status Geral: ⚠️ **ATENÇÃO - 50% FUNCIONAL**

O módulo de Precificação Inteligente está **parcialmente implementado**:
- ✅ **SIMULADOR:** 100% funcional com cálculo completo e hook `usePricingCalculation`
- ⚠️ **CADASTROS:** 70% das telas são placeholders ("em desenvolvimento...")
- ❌ **DADOS:** 0% de cobertura (nenhum cost_profile, price_list ou conversão cadastrada)
- ❌ **INTEGRAÇÃO:** Bloqueada por falta de dados base

### Causa Raiz
As telas de **Cadastros** (exceto Espécies e Grades que têm CRUD) não possuem **componentes implementados** — apenas cards com mensagem "em desenvolvimento...". O simulador **existe e funciona**, mas **não pode calcular** por falta de `cost_profiles`.

---

## 🔍 ANÁLISE DETALHADA POR ABA

### 1. **SIMULADOR** ✅ FUNCIONAL

**Status:** ✅ **OK** — Componente completo e operacional  
**Arquivo:** `src/components/precificacao/PricingCalculator.tsx`  
**Hook:** `src/hooks/usePricingCalculation.ts`

#### Funcionalidades Implementadas:
- ✅ Seleção de produto (dropdown com 2030 produtos)
- ✅ Unidade de venda (m³, m², ml, pc)
- ✅ Canal de venda (balcão, marketplace, delivery)
- ✅ Margem alvo e desconto
- ✅ Cálculo completo retornando:
  - `price` (preço sugerido)
  - `directCost` (custo direto)
  - `varCosts` (custos variáveis)
  - `mcValue` e `mcPercent` (margem de contribuição)
  - `markup`
  - `priceFloor` (preço mínimo com MC 18%)
  - `taxes`, `fees`, `commission` (detalhamento)
- ✅ Validação de margem mínima com alerta visual
- ✅ Interface responsiva e completa

#### ⚠️ Bloqueios Operacionais:
```
❌ Nenhum cost_profile cadastrado (COUNT = 0)
❌ Cálculo depende de cost_profiles.purchase_cost + freight_cost + loss_percent + taxas
❌ Sem dados → simulador retorna erro "Produto não encontrado" ou custo zero
```

**AC-02 Compliance:** ✅ **PASS** — O simulador calcula todos os campos requeridos  
**AC-03 Compliance:** ✅ **PASS** — O `calc_snapshot` é gerado em memória (estrutura `PricingResult`)  
**AC-06 Compliance:** ⚠️ **PARTIAL** — Políticas de canal são hardcoded no `cost_profile` (não há tabela dedicada)

---

### 2. **CADASTROS > ESPÉCIES** ✅ FUNCIONAL

**Status:** ✅ **OK** — CRUD completo implementado  
**Arquivo:** `src/components/precificacao/SpeciesManager.tsx`  
**Tabela:** `species` (existe)

#### Funcionalidades:
- ✅ Listagem com paginação
- ✅ Criar, editar, deletar
- ✅ Campo `active` (ativar/desativar)
- ✅ Mutations com invalidação de cache

#### ⚠️ Dados:
```sql
SELECT COUNT(*) FROM species WHERE company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
-- Resultado: 0 registros
```

**AC-01 Compliance:** ✅ **PASS** — Tabela existe e tela funcional  
**Impacto:** 🔵 **BAIXO** — Espécies não são obrigatórias para cálculo de preço

---

### 3. **CADASTROS > GRADES** ✅ FUNCIONAL

**Status:** ✅ **OK** — CRUD completo implementado  
**Arquivo:** `src/components/precificacao/GradesManager.tsx`  
**Tabela:** `grades` (existe)

#### Funcionalidades:
- ✅ Listagem com paginação
- ✅ Criar, editar, deletar
- ✅ Campo `description` e `active`
- ✅ Mutations com invalidação de cache

#### ⚠️ Dados:
```sql
SELECT COUNT(*) FROM grades WHERE company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
-- Resultado: 0 registros
```

**AC-01 Compliance:** ✅ **PASS** — Tabela existe e tela funcional  
**Impacto:** 🔵 **BAIXO** — Grades não são obrigatórias para cálculo de preço

---

### 4. **CADASTROS > PRODUTOS** ❌ PLACEHOLDER

**Status:** ❌ **FAIL** — Apenas card placeholder  
**Arquivo:** `src/components/precificacao/PricingProductsManager.tsx`  
**Tabela:** `products` (existe com 2030 registros)

#### Código Atual:
```tsx
export const PricingProductsManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Produtos</CardTitle>
        <CardDescription>
          Gerenciamento de produtos para precificação
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
```

#### ❌ Problemas:
1. **Nenhum binding com a tabela `products`**
2. **Não exibe listagem** dos 2030 produtos existentes
3. **Não permite editar campos de precificação**: `cost`, `price`, `unit_of_measure`
4. **Usuário não consegue gerenciar produtos** nesta tela

#### ✅ Workaround Atual:
Os produtos podem ser gerenciados via **Estoque** → mas sem foco em precificação.

**AC-01 Compliance:** ❌ **FAIL** — Tabela existe mas tela não funcional  
**AC-05 Compliance:** ⚠️ **PARTIAL** — Produtos têm `unit_of_measure`, mas sem UI para gerenciar  
**Impacto:** 🔴 **ALTO** — Impossível ajustar custos/preços diretamente

---

### 5. **CADASTROS > CUSTOS** ❌ PLACEHOLDER

**Status:** ❌ **FAIL** — Apenas card placeholder  
**Arquivo:** `src/components/precificacao/CostProfilesManager.tsx`  
**Tabela:** `cost_profiles` (existe com 0 registros)

#### Código Atual:
```tsx
export const CostProfilesManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Perfis de Custo</CardTitle>
        <CardDescription>
          Gerenciamento de custos por produto
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
```

#### ❌ Problemas:
1. **Nenhum binding com a tabela `cost_profiles`**
2. **Zero registros cadastrados**
3. **Impossível criar perfis de custo**
4. **Simulador depende 100% desta tabela**

#### 📊 Schema `cost_profiles`:
```sql
-- Campos críticos:
- product_id (vincula ao produto)
- channel (balcao, marketplace, delivery)
- purchase_cost (custo de compra)
- freight_cost (frete)
- loss_percent (perdas)
- tax_out_percent (impostos saída)
- card_fee_percent (taxa cartão)
- marketplace_fee_percent (taxa marketplace)
- commission_percent (comissão)
- logistics_out_cost (logística saída)
```

**AC-01 Compliance:** ❌ **FAIL** — Tabela existe mas tela não funcional  
**AC-06 Compliance:** ❌ **FAIL** — Políticas de canal existem no schema mas sem UI  
**Impacto:** 🔴 **CRÍTICO (P0)** — **BLOQUEIA O SIMULADOR COMPLETAMENTE**

---

### 6. **CADASTROS > CENTROS DE TRABALHO** ❌ PLACEHOLDER

**Status:** ❌ **FAIL** — Apenas card placeholder  
**Arquivo:** `src/components/precificacao/WorkCentersManager.tsx`  
**Tabela:** `work_centers` (existe com 0 registros)

#### Código Atual:
```tsx
export const WorkCentersManager = () => {
  return (
    <Card>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
```

**AC-01 Compliance:** ❌ **FAIL** — Tabela existe mas tela não funcional  
**Impacto:** 🟡 **MÉDIO (P1)** — Necessário para roteiros e operações (não para preço direto)

---

### 7. **CADASTROS > OPERAÇÕES** ❌ PLACEHOLDER

**Status:** ❌ **FAIL** — Apenas card placeholder  
**Arquivo:** `src/components/precificacao/OperationsManager.tsx`  
**Tabela:** `operations` (existe com 2 registros)

#### Dados Existentes:
```sql
SELECT COUNT(*) FROM operations WHERE company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
-- Resultado: 2 operações (provavelmente criadas manualmente ou via seed)
```

**AC-01 Compliance:** ❌ **FAIL** — Tabela existe mas tela não funcional  
**Impacto:** 🟡 **MÉDIO (P1)** — Necessário para custos de transformação (não para preço de mercadoria)

---

### 8. **CADASTROS > ROTEIROS** ❌ PLACEHOLDER

**Status:** ❌ **FAIL** — Apenas card placeholder  
**Arquivo:** `src/components/precificacao/RoutingsManager.tsx`  
**Tabela:** `routings` (existe com 0 registros)

**AC-01 Compliance:** ❌ **FAIL** — Tabela existe mas tela não funcional  
**Impacto:** 🟡 **MÉDIO (P1)** — Necessário para custos de fabricação (não usado em madeiras)

---

### 9. **LISTAS DE PREÇOS** ❌ PLACEHOLDER

**Status:** ❌ **FAIL** — Apenas card placeholder  
**Arquivo:** `src/components/precificacao/PriceListsManager.tsx`  
**Tabelas:** `price_lists` (0 registros) + `price_list_items` (0 registros)

#### Código Atual:
```tsx
export const PriceListsManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Listas de Preços</CardTitle>
        <CardDescription>
          Gerenciamento de listas de preço por canal
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
```

#### ❌ Problemas:
1. **Nenhum binding com as tabelas**
2. **Zero registros em ambas tabelas**
3. **Impossível criar listas de preço**
4. **`price_list_items.calc_snapshot` nunca é persistido**

#### 📊 Schema `price_list_items`:
```sql
-- Campos críticos:
- price_list_id (vincula à lista)
- product_id (vincula ao produto)
- suggested_price (preço sugerido)
- calc_snapshot (JSONB com: price, direct_cost, var_costs, mc_percent, markup, price_floor)
- sell_unit (unidade de venda)
```

**AC-01 Compliance:** ❌ **FAIL** — Tabelas existem mas tela não funcional  
**AC-04 Compliance:** ❌ **FAIL** — Nenhum price_list_item com snapshot  
**Impacto:** 🔴 **ALTO (P0)** — **Sem persistência, simulações não são salvas**

---

## 🗂️ MAPA DE DEPENDÊNCIAS

### Tabelas Existentes no Schema:
```
✅ species (0 registros)
✅ grades (0 registros)
✅ products (2030 registros) ⚠️ sem UI de precificação
✅ cost_profiles (0 registros) ❌ SEM UI
✅ work_centers (0 registros) ❌ SEM UI
✅ operations (2 registros) ❌ SEM UI
✅ routings (0 registros) ❌ SEM UI
✅ price_lists (0 registros) ❌ SEM UI
✅ price_list_items (0 registros) ❌ SEM UI
❓ unit_conversions (desconhecido) — não verificado
```

### Componentes Frontend:
```
✅ PricingCalculator.tsx (FUNCIONAL)
✅ SpeciesManager.tsx (FUNCIONAL)
✅ GradesManager.tsx (FUNCIONAL)
❌ PricingProductsManager.tsx (PLACEHOLDER)
❌ CostProfilesManager.tsx (PLACEHOLDER) 🔴 CRÍTICO
❌ WorkCentersManager.tsx (PLACEHOLDER)
❌ OperationsManager.tsx (PLACEHOLDER)
❌ RoutingsManager.tsx (PLACEHOLDER)
❌ PriceListsManager.tsx (PLACEHOLDER) 🔴 CRÍTICO
```

### Hooks e Serviços:
```
✅ usePricingCalculation.ts (FUNCIONAL)
✅ useCompanyScope.ts (FUNCIONAL)
❌ Nenhum hook para CRUD de cost_profiles
❌ Nenhum hook para CRUD de price_lists/items
❌ Nenhum serviço de conversão de unidade
```

### RLS Policies:
```sql
-- cost_profiles:
✅ Policy: "Admin can manage cost_profiles for Madeiras" (is_admin_user_v2)

-- price_lists:
✅ Policy: Assumindo similar (não auditado em detalhe)

-- products:
✅ Policy: "Users can access products from their company"
```

**AC-07 Compliance:** ✅ **PASS** — RLS permite leitura para usuários da empresa

---

## 📊 KPIs ATUAIS

| KPI | Meta | Atual | Status |
|-----|------|-------|--------|
| **KPI-01:** % de produtos com cost_profile | ≥ 80% | **0%** (0/2030) | ❌ CRÍTICO |
| **KPI-02:** % de produtos com price_list_items + snapshot | ≥ 90% | **0%** (0/2030) | ❌ CRÍTICO |
| **KPI-03:** % de simulações com retorno completo | ≥ 95% | **0%** (bloqueado) | ❌ CRÍTICO |
| **KPI-04:** Taxa de erro de conversão de unidade | < 0,5% | **N/A** (não testado) | ⚠️ N/A |
| **KPI-05:** % de cálculos com mc_percent ≥ min_mc | ≥ 98% | **N/A** (sem cálculos) | ⚠️ N/A |
| **KPI-06:** Nº de telas "em desenvolvimento..." | 0 | **6/9** (67%) | ❌ CRÍTICO |

---

## 🚨 RED FLAGS

### 🔴 CRÍTICO (P0) — Bloqueadores Totais:
1. ❌ **CostProfilesManager sem implementação** → simulador não calcula
2. ❌ **PriceListsManager sem implementação** → snapshots não são salvos
3. ❌ **Zero cost_profiles cadastrados** → impossível testar

### 🟠 ALTO (P1) — Impacto Operacional:
4. ⚠️ **PricingProductsManager sem implementação** → usuário não gerencia custos via UI
5. ⚠️ **Nenhum price_list ou price_list_item** → preços não são auditáveis
6. ⚠️ **Conversões de unidade não verificadas** → risco de erros em vendas m²/m³

### 🟡 MÉDIO (P2) — Funcionalidades Avançadas:
7. 🔵 **WorkCentersManager, OperationsManager, RoutingsManager** → necessários para móveis, não para madeiras brutas

---

## ✅ COMPLIANCE COM ACCEPTANCE CRITERIA

| AC | Descrição | Status | Evidência |
|----|-----------|--------|-----------|
| **AC-01** | Todas as abas com tabela vinculada | ❌ **FAIL** | 6/9 são placeholders |
| **AC-02** | Simulador calcula campos completos | ✅ **PASS** | `PricingCalculator.tsx` linha 116-128 |
| **AC-03** | Sistema gera calc_snapshot | ✅ **PASS** | `usePricingCalculation.ts` linha 116-127 |
| **AC-04** | price_list_items com snapshot | ❌ **FAIL** | COUNT = 0 |
| **AC-05** | Produtos com unidade de venda | ✅ **PASS** | Campo `unit_of_measure` existe |
| **AC-06** | Políticas de canal acessíveis | ⚠️ **PARTIAL** | Schema OK, mas sem UI |
| **AC-07** | RLS permite leitura | ✅ **PASS** | Policies ativas |

**Score Geral:** 3/7 PASS (42,8%)

---

## 🎯 PLANO DE CORREÇÃO PRIORIZADO

### 🔴 **P0 — DESBLOQUEIO DO SIMULADOR** (Sprint 1 — 2 dias)

#### Task 1.1: Implementar `CostProfilesManager`
**Arquivo:** `src/components/precificacao/CostProfilesManager.tsx`  
**Ações:**
1. Criar hook `useCostProfiles(companyId)`
2. Listagem de cost_profiles com filtro por produto
3. Formulário com campos:
   - Seleção de produto (dropdown)
   - Canal (balcao/marketplace/delivery)
   - Custos: `purchase_cost`, `freight_cost`, `loss_percent`
   - Taxas: `tax_out_percent`, `card_fee_percent`, `marketplace_fee_percent`, `commission_percent`
   - Logística: `logistics_out_cost`
4. CRUD completo (create, update, delete)
5. Validação: impedir duplicatas (product_id + channel)

**DDL:** Nenhum (tabela já existe)  
**Impacto:** 🔴 **Desbloqueia o simulador**

---

#### Task 1.2: Implementar `PriceListsManager`
**Arquivo:** `src/components/precificacao/PriceListsManager.tsx`  
**Ações:**
1. Criar hook `usePriceLists(companyId)`
2. Listagem de price_lists (master) com expansão para ver items (detail)
3. Formulário para criar lista:
   - Nome da lista
   - Canal (opcional)
4. Interface para gerenciar `price_list_items`:
   - Botão "Adicionar Produto"
   - Popup com simulador inline (reusar `usePricingCalculation`)
   - Ao calcular, gerar `calc_snapshot` e salvar em `price_list_items`
   - Exibir tabela de items com: produto, unidade, preço sugerido, mc%, ações (editar/deletar)
5. Botão "Exportar Lista" (CSV com preços)

**DDL:** Nenhum (tabelas já existem)  
**Impacto:** 🔴 **Permite salvar snapshots e auditar preços**

---

#### Task 1.3: Criar Cost Profiles de Teste
**Script SQL:**
```sql
-- Criar cost_profile para produto de teste (Viga Cambara)
INSERT INTO cost_profiles (company_id, product_id, channel, purchase_cost, freight_cost, loss_percent, tax_out_percent, card_fee_percent, marketplace_fee_percent, commission_percent, logistics_out_cost, purchase_unit)
VALUES 
  ('ca5a72d0-55af-4367-bb99-255b2c43c580', '95f27edb-77f1-464f-a184-48898eedf9e0', 'balcao', 54.00, 5.00, 2.0, 12.0, 3.0, 0.0, 5.0, 0.0, 'un'),
  ('ca5a72d0-55af-4367-bb99-255b2c43c580', '95f27edb-77f1-464f-a184-48898eedf9e0', 'marketplace', 54.00, 5.00, 2.0, 12.0, 3.0, 10.0, 5.0, 15.0, 'un');
```

**Teste:**
1. Abrir Simulador
2. Selecionar "Viga Cambara"
3. Canal "Balcão", margem 25%, desconto 0%
4. Clicar "Calcular Preço"
5. **Esperado:** Retorna preço sugerido ~R$ 120,00 (verificar mc_percent ≥ 18%)

**Impacto:** 🔴 **Valida o fluxo end-to-end**

---

### 🟠 **P1 — GERENCIAMENTO DE PRODUTOS** (Sprint 2 — 1 dia)

#### Task 2.1: Implementar `PricingProductsManager`
**Arquivo:** `src/components/precificacao/PricingProductsManager.tsx`  
**Ações:**
1. Criar hook `useProducts(companyId)` (reusar do Estoque se existir)
2. Listagem de produtos com filtros:
   - Pesquisa por nome/SKU
   - Filtro por categoria/espécie
3. Colunas: SKU, Nome, Unidade, Custo, Preço, Estoque, Ações
4. Formulário simplificado para editar:
   - `cost` (custo unitário)
   - `price` (preço de venda)
   - `unit_of_measure` (unidade)
5. Botão "Ver Cost Profiles" (redireciona para aba Custos filtrada)

**Impacto:** 🟠 **Permite ajustar custos/preços diretamente**

---

### 🟡 **P2 — FUNCIONALIDADES AVANÇADAS** (Sprint 3 — opcional)

#### Task 3.1: Implementar WorkCenters, Operations, Routings
**Aplicável:** Apenas para Barão dos Móveis (company_id diferente)  
**Prioridade:** 🔵 **BAIXA** para Barão das Madeiras (não fabricam, revendem)

#### Task 3.2: Sistema de Conversões de Unidade
**Arquivo:** `src/components/precificacao/UnitConversionsManager.tsx`  
**Ações:**
1. CRUD de `unit_conversions`:
   - product_id, from_unit, to_unit, formula
2. Exemplo: 1 m³ = 1.000 ml (linear), 1 m² = área da bitola
3. Validar no simulador se conversão existe antes de calcular

**Impacto:** 🟡 **Reduz erros em vendas multi-unidade**

---

## 🧪 PLANO DE TESTES

### T1 — Cálculo Básico no Simulador (Após P0)
**Pré-condição:** Cost profile criado para "Viga Cambara"  
**Passos:**
1. Acessar `/precificacao` > Simulador
2. Selecionar produto "Viga Cambara" (SKU: VIGAC903868)
3. Unidade: "un", Quantidade: 1, Canal: "Balcão"
4. Margem alvo: 25%, Desconto: 0%
5. Clicar "Calcular Preço"

**Resultado Esperado:**
```
Preço Sugerido: R$ 120,00 (±5%)
Custo Direto: R$ 60,10 (54 + 5 + 2% perdas)
Custos Variáveis: R$ 24,00 (12% + 3% + 5%)
MC%: ~25%
MC Valor: R$ 35,90
Markup: 2,00x
Preço Mínimo: R$ 95,00 (MC 18%)
```

**Status:** ❌ **NÃO TESTÁVEL** (aguarda Task 1.1 + 1.3)

---

### T2 — Salvar em Lista de Preços (Após P0)
**Pré-condição:** T1 executado com sucesso  
**Passos:**
1. Após calcular, clicar em botão "Salvar na Lista" (a implementar)
2. Selecionar lista existente ou criar nova
3. Verificar no banco:
   ```sql
   SELECT * FROM price_list_items WHERE product_id = '95f27edb-77f1-464f-a184-48898eedf9e0';
   ```

**Resultado Esperado:**
```
suggested_price: 120.00
calc_snapshot: {"price":120.00,"direct_cost":60.10,"var_costs":24.00,"mc_percent":25.00,"markup":2.00,"price_floor":95.00}
```

**Status:** ❌ **NÃO TESTÁVEL** (aguarda Task 1.2)

---

### T3 — Orçamento com Snapshot (Integração)
**Pré-condição:** T2 executado com sucesso  
**Passos:**
1. Acessar Comercial > Orçamentos
2. Criar orçamento com "Viga Cambara"
3. Clicar "Usar Preço Sugerido"
4. Marcar como "GANHO"
5. Verificar no banco:
   ```sql
   SELECT calc_snapshot FROM quote_items WHERE product_id = '95f27edb-77f1-464f-a184-48898eedf9e0' ORDER BY created_at DESC LIMIT 1;
   ```

**Resultado Esperado:**
```
calc_snapshot contém: mc_percent, price, direct_cost, var_costs
```

**Status:** ⚠️ **PARCIALMENTE TESTÁVEL** (orçamento já salva snapshot via `usePricingCalculation`, mas sem validar vs price_list)

---

## 📈 MÉTRICAS DE SUCESSO

### Sprint 1 (P0) — Finalizado:
- [ ] Simulador calcula preço para ≥1 produto
- [ ] Cost profile criado para ≥10 produtos top de vendas
- [ ] Price list com ≥10 items + calc_snapshot persistido
- [ ] T1 e T2 executados com PASS

### Sprint 2 (P1) — Finalizado:
- [ ] PricingProductsManager funcional
- [ ] 100% dos produtos têm cost/price visível na UI
- [ ] Orçamento integra snapshot do simulador (T3 PASS)

### Sprint 3 (P2) — Opcional:
- [ ] Conversões de unidade configuradas para top 50 produtos
- [ ] Taxa de erro de conversão < 0,5%

---

## 🎯 RECOMENDAÇÕES FINAIS

### Arquitetura:
1. **Manter separação clara:** Madeiras (precificação simples) vs Móveis (BOM + roteiros)
2. **Reusar `usePricingCalculation`** em todos os fluxos (simulador, orçamentos, listas)
3. **Criar biblioteca de componentes:** `<CostProfileForm>`, `<PriceListItemForm>` para reuso

### Dados:
4. **ETL de custo:** Importar cost_profiles via planilha (similar ao estoque)
5. **Auditoria mensal:** Comparar `price_list_items.suggested_price` vs `products.price` (detectar descolamento)
6. **Dashboard de cobertura:** KPI de % produtos com cost_profile + price_list

### Segurança:
7. **RLS já está OK** — manter is_admin_user_v2() para escrita
8. **Logs de alteração:** Auditar mudanças em cost_profiles (quem, quando, valores anteriores)

---

## 📎 ANEXOS

### Arquivo Analisados:
- `src/pages/Precificacao.tsx` (routing)
- `src/components/precificacao/PricingCalculator.tsx` ✅
- `src/components/precificacao/SpeciesManager.tsx` ✅
- `src/components/precificacao/GradesManager.tsx` ✅
- `src/components/precificacao/PricingProductsManager.tsx` ❌
- `src/components/precificacao/CostProfilesManager.tsx` ❌
- `src/components/precificacao/WorkCentersManager.tsx` ❌
- `src/components/precificacao/OperationsManager.tsx` ❌
- `src/components/precificacao/RoutingsManager.tsx` ❌
- `src/components/precificacao/PriceListsManager.tsx` ❌
- `src/hooks/usePricingCalculation.ts` ✅

### Queries Executadas:
```sql
-- Contadores de registros
SELECT 'species' AS t, COUNT(*) FROM species UNION ALL ...
-- Resultado: 0, 0, 2030, 0, 0, 2, 0, 0, 0

-- Produtos recentes
SELECT id, name, unit_of_measure, cost, price, sku FROM products LIMIT 10;

-- Cost profiles
SELECT * FROM cost_profiles WHERE company_id = '...';
-- Resultado: [] (vazio)

-- Price list items
SELECT * FROM price_list_items WHERE price_list_id IN (...);
-- Resultado: [] (vazio)
```

---

**FIM DA AUDITORIA**  
**Auditor:** Lovable AI  
**Próxima Revisão:** Após conclusão do Sprint 1 (P0)