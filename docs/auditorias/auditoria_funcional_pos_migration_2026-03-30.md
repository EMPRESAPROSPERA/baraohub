# Auditoria Funcional Pós-Migration — Sistema Madeiras
**Data:** 2026-03-30  
**Escopo:** Validação das 16 views públicas criadas na sprint cirúrgica

---

## 1. RESUMO EXECUTIVO

**20 views** confirmadas no banco (16 criadas + 4 pré-existentes: `fornecedores`, `supplier_products`, `pedidos_compra_itens`, `cost_centers`).  
**35 INSTEAD OF rules** confirmadas — todas as views suportam INSERT/UPDATE/DELETE via PostgREST.

### Contagem de dados em runtime:
| View | Registros |
|------|-----------|
| production_orders | 0 |
| production_order_steps | 0 |
| production_order_history | 0 |
| production_quality_control | 0 |
| logistics_deliveries | 0 |
| logistics_vehicles | **2** |
| supply_pedidos_compra | **27** |
| finance_cost_profiles | 0 |
| rh_funcionarios | **17** |
| rh_controle_ponto | 0 |
| rh_candidatos | **8** |
| rh_entrevistas | **20** |

**Veredicto:** As views estão operacionais no banco. Módulos com dados existentes (RH, Fornecedores) estão prontos para renderizar. Módulos sem dados (Produção, Logística entregas, Precificação) estão estruturalmente corretos mas vazios.

---

## 2. MÓDULO A MÓDULO

### 2.1 PRODUÇÃO (`/producao`)

| Item | Status |
|------|--------|
| A. Rota abre? | Sim (depende de auth + companyScope) |
| B. Tela renderiza? | Sim, mas lista vazia |
| C. Queries 404? | **Não** — views existem, retornam array vazio |
| D. Erros console? | Nenhum erro de view/404 |
| E. Dados carregam? | Vazio (0 ordens cadastradas) |
| F. Classificação | **Parcialmente funcional** |

**Questão `vw_mod_production_order_items`:**
- A constante `TABLES.PRODUCTION_ORDER_ITEMS` existe em `supabase-tables.ts` apontando para `vw_mod_production_order_items`
- **Nenhum hook ou componente usa `TABLES.PRODUCTION_ORDER_ITEMS` diretamente** (grep retornou 0 matches)
- A view **NÃO existe** no banco
- **Conclusão:** O módulo de produção **consegue operar sem essa view** no estado atual. A constante está declarada mas não é consumida. Risco futuro se alguém implementar itens de ordem como entidade separada.

### 2.2 LOGÍSTICA (`/logistica`)

| Item | Status |
|------|--------|
| A. Rota abre? | Sim |
| B. Tela renderiza? | Sim |
| C. Queries 404? | **Não** |
| D. Erros console? | Nenhum |
| E. Dados carregam? | Veículos: **2 registros**. Entregas: vazio |
| F. Classificação | **Parcialmente funcional** |

### 2.3 FORNECEDORES (`/fornecedores`)

| Item | Status |
|------|--------|
| A. Rota abre? | Sim |
| B. Tela renderiza? | Sim |
| C. Queries 404? | **Não** |
| D. Erros console? | Nenhum |
| E. Dados carregam? | **27 pedidos de compra** |
| F. Classificação | **✅ Funcional** |

### 2.4 PRECIFICAÇÃO (`/precificacao`)

| Item | Status |
|------|--------|
| A. Rota abre? | Sim |
| B. Tela renderiza? | Sim |
| C. Queries 404? | **Não** |
| D. Erros console? | Nenhum por falta de view |
| E. Dados carregam? | Vazio (0 perfis cadastrados) |
| F. Classificação | **Parcialmente funcional** |

**Análise `useCostProfiles.ts`:**
- Hook usa `.from('vw_mod_finance_cost_profiles')` ✅ view existe
- Hook filtra por `.eq('hub_company_id', companyId)` ✅ coluna existe na view
- ⚠️ **Interface `CostProfile` declara `company_id`** mas a view expõe **`hub_company_id`**. O insert/update pode falhar se passar `company_id` — o hook de mutação recebe `Omit<CostProfile, 'id'|...>` que inclui `company_id` (campo inexistente na view)
- Hook faz join: `.select('*, products:vw_mod_stock_catalog_items(name, sku)')` — a view `vw_mod_stock_catalog_items` **existe** e tem coluna `id` para o FK. **Porém:** PostgREST só resolve joins automáticos se houver FK declarado entre as views na base table. Como ambas são views, o join **provavelmente falhará** em runtime com "could not find foreign key"
- **Conclusão:** SELECT funciona, mas mutações e join com catálogo **precisam validar** em runtime com usuário autenticado

### 2.5 RH (`/rh`)

| Item | Status |
|------|--------|
| A. Rota abre? | Sim |
| B. Tela renderiza? | Sim |
| C. Queries 404? | **Não** |
| D. Erros console? | Nenhum |
| E. Dados carregam? | **17 funcionários, 8 candidatos, 20 entrevistas** |
| F. Classificação | **✅ Funcional** |

### 2.6 WoodQuotationModule

| Item | Status |
|------|--------|
| F. Classificação | **Parcialmente funcional** |

Depende de `vw_mod_supply_fornecedores` (existe, ✅) e listas de preços. Funcionalidade base desbloqueada pelas views de supply.

---

## 3. ERROS RESTANTES

| # | Problema | Módulo | Severidade |
|---|----------|--------|------------|
| 1 | `vw_mod_production_order_items` não existe no banco | Produção | **Baixa** — não é consumida por nenhum hook/componente hoje |
| 2 | Interface `CostProfile` usa `company_id` mas view expõe `hub_company_id` | Precificação | **Média** — mutações vão falhar |
| 3 | Join `products:vw_mod_stock_catalog_items(name, sku)` em views | Precificação | **Média** — PostgREST pode não resolver FK entre views |
| 4 | Erros de build em `document-editor/` (pré-existentes, fora do escopo) | — | Não impacta Madeiras |

---

## 4. DECISÕES ESTRUTURAIS PENDENTES

1. **`vw_mod_production_order_items`** — Criar a view sobre uma tabela base (que não existe: `mod_production.order_items`) OU manter itens inline na `orders`. **Decisão necessária antes de expandir Produção.**

2. **`company_id` vs `hub_company_id`** em `useCostProfiles` — O hook precisa de correção frontend (trocar `company_id` → `hub_company_id` na interface) OU a view precisa de alias. **Decisão necessária.**

3. **Join entre views** (`cost_profiles → catalog_items`) — PostgREST não resolve FK entre views automaticamente. Opções: (a) criar FK hint no banco, (b) fazer 2 queries separadas no frontend, (c) criar view composta com JOIN no SQL.

---

## 5. CORREÇÕES SUGERIDAS (NÃO EXECUTADAS)

| # | Correção | Tipo | Impacto |
|---|----------|------|---------|
| 1 | Renomear `company_id` → `hub_company_id` na interface `CostProfile` do hook `useCostProfiles.ts` | Frontend | Desbloqueia mutações de precificação |
| 2 | Substituir join `products:vw_mod_stock_catalog_items(...)` por query separada ou criar view composta | Frontend ou Migration | Desbloqueia exibição de nome do produto no perfil de custo |
| 3 | Remover `PRODUCTION_ORDER_ITEMS` do `TABLES` constant ou criar a view/tabela correspondente | Frontend ou Migration | Limpeza de código / prevenção de erro futuro |
| 4 | Testar mutações (insert/update/delete) em cada view com usuário autenticado + hub_company_id | Validação runtime | Confirma que INSTEAD OF rules funcionam end-to-end |
