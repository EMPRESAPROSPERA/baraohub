# Plano de Migrations - Sistema Madeiras
**Data:** 2026-03-30  
**Status:** Auditado, NÃO executado  
**Escopo:** Apenas Madeiras (não mexe em Móveis, Corretora ou camada compartilhada)

---

## A. Tabelas Base que Precisam Existir

### ✅ JÁ EXISTEM no banco:

| Schema | Tabela | Status |
|--------|--------|--------|
| `mod_production` | `orders` | ✅ Existe |
| `mod_production` | `order_history` | ✅ Existe |
| `mod_production` | `pauses` | ✅ Existe |
| `mod_production` | `quality_control` | ✅ Existe |
| `mod_production` | `step_templates` | ✅ Existe |
| `mod_production` | `order_steps` | ✅ Existe |
| `mod_production` | `work_centers` | ✅ Existe |
| `mod_production` | `models` | ✅ Existe |
| `mod_production` | `pause_reasons` | ✅ Existe |
| `mod_logistics` | `deliveries` | ✅ Existe |
| `mod_logistics` | `mod_logistics_vehicles` | ✅ Existe |
| `mod_supply` | `purchase_orders` | ✅ Existe |
| `mod_supply` | `purchase_order_items` | ✅ Existe |
| `mod_finance` | `cost_profiles` | ✅ Existe |
| `mod_finance` | `payment_terms` | ✅ Existe |
| `mod_crm` | `price_lists` | ✅ Existe |
| `mod_crm` | `price_list_items` | ✅ Existe |

### ❌ NÃO EXISTEM (Precisam ser criadas):

| Schema | Tabela | Módulo |
|--------|--------|--------|
| `mod_rh` | `funcionarios` | RH |
| `mod_rh` | `controle_ponto` | RH |
| `mod_rh` | `candidatos` | RH |
| `mod_rh` | `entrevistas` | RH |
| `mod_rh` | `historico_funcionario` | RH |
| `mod_logistics` | `drivers` | Logística |

---

## B. Views Públicas que Precisam Existir

### ❌ TODAS ausentes no schema `public`:

| View Pública | Tabela Base | Módulo | Prioridade |
|---|---|---|---|
| `vw_mod_production_orders` | `mod_production.orders` | Produção | **P0** |
| `vw_mod_production_quality_control` | `mod_production.quality_control` | Produção | **P0** |
| `vw_mod_production_order_history` | `mod_production.order_history` | Produção | **P1** |
| `vw_mod_production_pause_reasons` | `mod_production.pause_reasons` | Produção | P2 |
| `vw_mod_production_step_templates` | `mod_production.step_templates` | Produção | P2 |
| `vw_mod_production_order_steps` | `mod_production.order_steps` | Produção | P2 |
| `vw_mod_logistics_deliveries` | `mod_logistics.deliveries` | Logística | **P0** |
| `vw_mod_logistics_vehicles` | `mod_logistics.mod_logistics_vehicles` | Logística | P1 |
| `vw_mod_supply_pedidos_compra` | `mod_supply.purchase_orders` | Fornecedores | **P0** |
| `vw_mod_rh_funcionarios` | `mod_rh.funcionarios` | RH | **P0** |
| `vw_mod_rh_controle_ponto` | `mod_rh.controle_ponto` | RH | **P1** |
| `vw_mod_rh_candidatos` | `mod_rh.candidatos` | RH | P2 |
| `vw_mod_rh_entrevistas` | `mod_rh.entrevistas` | RH | P2 |
| `vw_mod_rh_historico_funcionario` | `mod_rh.historico_funcionario` | RH | P2 |
| `vw_mod_finance_cost_profiles` | `mod_finance.cost_profiles` | Precificação | **P0** |
| `vw_mod_finance_price_lists` | `mod_crm.price_lists` | Precificação | **P0** |
| `vw_mod_finance_price_list_items` | `mod_crm.price_list_items` | Precificação | **P1** |
| `vw_mod_finance_payment_terms` | `mod_finance.payment_terms` | Precificação | P1 |

### ✅ JÁ EXISTEM:
| View | Status |
|---|---|
| `vw_mod_supply_fornecedores` | ✅ |
| `vw_mod_supply_pedidos_compra_itens` | ✅ |
| `vw_mod_supply_supplier_products` | ✅ |
| `vw_mod_finance_payment_methods` | ✅ |

---

## C. Relação Módulo ↔ Tabela/View

### 1. PRODUÇÃO (`/producao`)
| Componente/Hook | Constante TABLES | View Esperada | Status |
|---|---|---|---|
| `Producao.tsx` query principal | `PRODUCTION_ORDERS` | `vw_mod_production_orders` | ❌ |
| `Producao.tsx` qualidade | `PRODUCTION_QUALITY_CONTROL` | `vw_mod_production_quality_control` | ❌ |
| `Producao.tsx` histórico | `PRODUCTION_ORDER_HISTORY` | `vw_mod_production_order_history` | ❌ |
| `ProductionOrderCard.tsx` pausas | `PRODUCTION_PAUSES` | **⚠️ NÃO ESTÁ EM TABLES** | ❌ precisa validar |
| `ProductionOrderCard.tsx` pause reasons | `PRODUCTION_PAUSE_REASONS` | `vw_mod_production_pause_reasons` | ❌ |
| `ProductionHistoryTimeline.tsx` | `PRODUCTION_ORDER_HISTORY` | `vw_mod_production_order_history` | ❌ |

### 2. LOGÍSTICA (`/logistica`)
| Componente/Hook | Constante TABLES | View Esperada | Status |
|---|---|---|---|
| `Logistica.tsx` query principal | `DELIVERIES` | `mod_logistics_deliveries` (físico) | ❌ view ausente |
| `DeliveryCard.tsx` updates | `LOGISTICS_DELIVERIES` | `vw_mod_logistics_deliveries` | ❌ |
| Insert da QC (Producao.tsx) | `LOGISTICS_DELIVERIES` | `vw_mod_logistics_deliveries` | ❌ |

### 3. FORNECEDORES (`/fornecedores`)
| Componente/Hook | Constante TABLES | View Esperada | Status |
|---|---|---|---|
| `Fornecedores.tsx` query | `SUPPLY_PURCHASE_ORDERS` | `vw_mod_supply_pedidos_compra` | ❌ |
| `PurchaseOrderForm.tsx` insert | `SUPPLY_PURCHASE_ORDERS` | `vw_mod_supply_pedidos_compra` | ❌ |
| `PurchaseOrderForm.tsx` items | `SUPPLY_PURCHASE_ORDER_ITEMS` | `vw_mod_supply_pedidos_compra_itens` | ✅ |
| `useSuppliers.ts` | `SUPPLIERS` | `vw_mod_supply_fornecedores` | ✅ |

### 4. RH (`/rh`)
| Componente/Hook | Constante TABLES | View Esperada | Status |
|---|---|---|---|
| `RHAlt.tsx` funcionários | `RH_EMPLOYEES` | `vw_mod_rh_funcionarios` | ❌ |
| `RHAlt.tsx` ponto | `RH_TIME_TRACKING` | `vw_mod_rh_controle_ponto` | ❌ |
| Talent Pool | `RH_CANDIDATES` | `vw_mod_rh_candidatos` | ❌ |
| Interview Manager | `RH_INTERVIEWS` | `vw_mod_rh_entrevistas` | ❌ |
| Employee History | `RH_EMPLOYEE_HISTORY` | `vw_mod_rh_historico_funcionario` | ❌ |

### 5. PRECIFICAÇÃO (`/precificacao`)
| Componente/Hook | Constante TABLES | View Esperada | Status |
|---|---|---|---|
| `usePriceLists.ts` | `PRICE_LISTS` | `vw_mod_finance_price_lists` | ❌ |
| `usePriceLists.ts` items | `PRICE_LIST_ITEMS` | `vw_mod_finance_price_list_items` | ❌ |
| `useCostProfiles.ts` | direto `vw_mod_finance_cost_profiles` | `vw_mod_finance_cost_profiles` | ❌ |

---

## D. Campos Mínimos Esperados por Cada Tela/Hook

### PRODUÇÃO - `vw_mod_production_orders`
Fonte: `Producao.tsx` (select `*`, filtro `hub_company_id`), `ProductionOrderCard.tsx`
```
id, hub_company_id, company_id, order_id, customer_id, mod_customer_id,
product_name, quantity, status, issue_notes, delivery_address,
customer_phone, payment_terms, dof_lote_id, dof_number, dof_color_tag,
production_paused_at, created_at, updated_at
```
**Tabela base** `mod_production.orders` - campos existentes: `id, hub_company_id, company_id, customer_id, mod_customer_id, product_id, product_name, quantity, unit, status, priority, notes, issue_notes, delivery_address, customer_name, customer_phone, payment_terms, expected_start, expected_end, actual_start, actual_end, dof_lote_id, dof_number, dof_color_tag, order_id, production_started_at, production_paused_at, production_completed_at, total_pause_duration_minutes, assigned_to, created_at, updated_at`

### PRODUÇÃO - `vw_mod_production_quality_control`
Fonte: `Producao.tsx` (select `*`, filtro `company_id`)
```
id, production_order_id, company_id, inspector_id, status,
inspection_notes, issues_found, inspected_at, created_at
```
**Tabela base** `mod_production.quality_control` - verificar colunas exatas ⚠️ precisa validar

### PRODUÇÃO - `vw_mod_production_order_history`
Fonte: `Producao.tsx`, `ProductionHistoryTimeline.tsx` (filtro `company_id` e `production_order_id`)
```
id, production_order_id, company_id, action, description,
performed_by, created_at
```
**Tabela base** `mod_production.order_history` - verificar colunas exatas ⚠️ precisa validar

### LOGÍSTICA - `vw_mod_logistics_deliveries`
Fonte: `Logistica.tsx` (select `*`, filtro `hub_company_id`), `DeliveryCard.tsx`
```
id, hub_company_id, company_id, order_id, customer_id, mod_customer_id,
delivery_address, customer_phone, payment_terms, status,
scheduled_date, notes, driver_name, vehicle_info,
dof_lote_id, dof_number, dof_color_tag, created_at, updated_at
```
**Tabela base** `mod_logistics.deliveries` - campos existentes: `id, company_id, hub_company_id, order_id, customer_id, mod_customer_id, delivery_address, customer_phone, payment_terms, status, scheduled_date, delivered_date, notes, driver_name, vehicle_info, signature_url, photo_urls, dof_lote_id, dof_number, dof_color_tag, distance_km, created_at, updated_at`

### FORNECEDORES - `vw_mod_supply_pedidos_compra`
Fonte: `Fornecedores.tsx` (select `*, supplier:vw_mod_supply_fornecedores(*)`)
```
id, hub_company_id, company_id, supplier_id, order_number,
status, total_amount, notes, expected_delivery_date,
created_at, updated_at
```
**Tabela base** `mod_supply.purchase_orders` - campos: `id, hub_company_id, supplier_id, order_number, status, total_amount, notes, expected_delivery_date, created_at, updated_at, created_by`

### RH - `vw_mod_rh_funcionarios`
Fonte: `RHAlt.tsx` (select `*`, filtro `hub_company_id`)
```
id, hub_company_id, user_id, name, email, phone, role, department,
hire_date, salary, status, is_archived, avatar_url,
created_at, updated_at
```
**Tabela base** `mod_rh.funcionarios` - ❌ NÃO EXISTE, precisa criar

### RH - `vw_mod_rh_controle_ponto`
Fonte: `RHAlt.tsx` (filtro `company_id`, `date`)
```
id, company_id, user_id, date, check_in_time, check_out_time,
break_start_time, break_end_time, total_hours, overtime_hours,
status, notes, created_at
```
**Tabela base** `mod_rh.controle_ponto` - ❌ NÃO EXISTE, precisa criar

### PRECIFICAÇÃO - `vw_mod_finance_price_lists`
Fonte: `usePriceLists.ts` (filtro `company_id`)
```
id, company_id, hub_company_id, name, channel, rounding_rule,
min_mc_percent, created_at, updated_at
```
**Tabela base** `mod_crm.price_lists` - ✅ Existe (tem `hub_company_id`)
⚠️ Hook usa `company_id` mas tabela tem `hub_company_id` - **precisa validar**

### PRECIFICAÇÃO - `vw_mod_finance_price_list_items`
Fonte: `usePriceLists.ts` items (filtro `price_list_id`)
```
id, price_list_id, product_id, sell_unit, target_margin_percent,
suggested_price, calc_snapshot, created_at, updated_at
```
**Tabela base** `mod_crm.price_list_items` - ✅ Existe

### PRECIFICAÇÃO - `vw_mod_finance_cost_profiles`
Fonte: `useCostProfiles.ts` (filtro `hub_company_id`)
```
id, hub_company_id, hub_unit_id, product_id, channel,
purchase_unit, purchase_cost, freight_cost, loss_percent,
tax_out_percent, card_fee_percent, marketplace_fee_percent,
commission_percent, logistics_out_cost, created_at, updated_at
```
**Tabela base** `mod_finance.cost_profiles` - ✅ Existe

---

## E. Dependências Entre Módulos

```
Produção → Logística (QC aprovado cria delivery automaticamente)
Produção → Estoque/Catálogo (product_id, dof_lote_id)
Produção → CRM/Clientes (customer_id, mod_customer_id)
Logística → CRM/Clientes (enriquecimento de dados do cliente)
Logística → Produção (order_id referencia ordens de produção)
Fornecedores → CRM/Clientes (supplier_id vem de mod_supply.suppliers)
Precificação → Estoque/Catálogo (product_id do catálogo)
Precificação → Financeiro (cost_profiles, payment_terms)
RH → Core (user_id referencia auth.users, profiles)
```

---

## F. Ordem Correta de Criação das Migrations

### Fase 1 - Schema e Tabelas RH (não existe nada)
```
Migration 001: CREATE SCHEMA mod_rh
Migration 002: CREATE TABLE mod_rh.funcionarios
Migration 003: CREATE TABLE mod_rh.controle_ponto
Migration 004: CREATE TABLE mod_rh.candidatos (P2)
Migration 005: CREATE TABLE mod_rh.entrevistas (P2)
Migration 006: CREATE TABLE mod_rh.historico_funcionario (P2)
```

### Fase 2 - Views P0 (desbloqueiam módulos principais)
```
Migration 010: CREATE VIEW vw_mod_production_orders (security_invoker=on)
Migration 011: CREATE VIEW vw_mod_production_quality_control (security_invoker=on)
Migration 012: CREATE VIEW vw_mod_logistics_deliveries (security_invoker=on)
Migration 013: CREATE VIEW vw_mod_supply_pedidos_compra (security_invoker=on)
Migration 014: CREATE VIEW vw_mod_finance_cost_profiles (security_invoker=on)
Migration 015: CREATE VIEW vw_mod_finance_price_lists (security_invoker=on)
Migration 016: CREATE VIEW vw_mod_rh_funcionarios (security_invoker=on)
```

### Fase 3 - INSTEAD OF Rules para DML via views
```
Migration 020: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_production_orders
Migration 021: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_production_quality_control
Migration 022: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_logistics_deliveries
Migration 023: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_supply_pedidos_compra
Migration 024: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_finance_cost_profiles
Migration 025: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_finance_price_lists
Migration 026: INSTEAD OF INSERT/UPDATE/DELETE ON vw_mod_rh_funcionarios
```

### Fase 4 - Views P1 (funcionalidades secundárias)
```
Migration 030: CREATE VIEW vw_mod_production_order_history
Migration 031: CREATE VIEW vw_mod_logistics_vehicles
Migration 032: CREATE VIEW vw_mod_rh_controle_ponto + INSTEAD OF rules
Migration 033: CREATE VIEW vw_mod_finance_price_list_items + INSTEAD OF rules
Migration 034: CREATE VIEW vw_mod_finance_payment_terms
```

### Fase 5 - Views P2 (funcionalidades terciárias)
```
Migration 040: CREATE VIEW vw_mod_production_pause_reasons
Migration 041: CREATE VIEW vw_mod_production_step_templates
Migration 042: CREATE VIEW vw_mod_production_order_steps
Migration 043: CREATE VIEW vw_mod_rh_candidatos + INSTEAD OF rules
Migration 044: CREATE VIEW vw_mod_rh_entrevistas + INSTEAD OF rules
Migration 045: CREATE VIEW vw_mod_rh_historico_funcionario + INSTEAD OF rules
```

### Fase 6 - RLS Policies nas tabelas base
```
Migration 050: RLS em mod_rh.funcionarios
Migration 051: RLS em mod_rh.controle_ponto
Migration 052: Verificar/ajustar RLS em mod_production.orders (hub_company_id)
Migration 053: Verificar/ajustar RLS em mod_logistics.deliveries (hub_company_id)
Migration 054: Verificar/ajustar RLS em mod_supply.purchase_orders (hub_company_id)
Migration 055: Verificar/ajustar RLS em mod_finance.cost_profiles (hub_company_id)
```

---

## G. Riscos de RLS / Policies

| Risco | Descrição | Severidade |
|---|---|---|
| **RLS ausente em mod_rh** | Schema inteiro não existe; ao criar, RLS é obrigatório desde o início | 🔴 ALTO |
| **SECURITY INVOKER vs DEFINER** | Views devem usar `security_invoker=on` para herdar RLS da tabela base | 🔴 ALTO |
| **company_id vs hub_company_id** | Produção usa `company_id` em quality_control e `hub_company_id` em orders. Inconsistência pode causar vazamento de dados | 🟡 MÉDIO |
| **INSTEAD OF RETURNING** | Rules precisam de `RETURNING *` para compatibilidade com PostgREST | 🟡 MÉDIO |
| **RLS recursiva** | Policies que verificam roles devem usar `SECURITY DEFINER` functions, não queries diretas | 🟡 MÉDIO |
| **price_lists em mod_crm** | Tabela está em schema compartilhado; view de Madeiras precisa filtrar corretamente | 🟡 MÉDIO |
| **Tabela PRODUCTION_PAUSES** | Referenciada no código como `TABLES.PRODUCTION_PAUSES` mas **não existe** no TABLES constants - código usa diretamente | 🟡 MÉDIO |

---

## H. Classificação P0 / P1 / P2

### P0 - Crítico (Desbloqueia módulo inteiro)
- `vw_mod_production_orders` → sem ela, `/producao` não lista nada
- `vw_mod_production_quality_control` → sem ela, QC não funciona
- `vw_mod_logistics_deliveries` → sem ela, `/logistica` não lista nada
- `vw_mod_supply_pedidos_compra` → sem ela, `/fornecedores` não lista pedidos
- `vw_mod_finance_cost_profiles` → sem ela, `/precificacao` não carrega perfis de custo
- `vw_mod_finance_price_lists` → sem ela, listas de preço não funcionam
- Schema `mod_rh` + `vw_mod_rh_funcionarios` → sem ela, `/rh` não funciona
- INSTEAD OF rules para todas as views P0 → sem elas, INSERT/UPDATE/DELETE falham

### P1 - Importante (Funcionalidades secundárias)
- `vw_mod_production_order_history` → histórico de ordens
- `vw_mod_logistics_vehicles` → gestão de veículos
- `vw_mod_rh_controle_ponto` → controle de ponto
- `vw_mod_finance_price_list_items` → itens das listas de preço
- `vw_mod_finance_payment_terms` → condições de pagamento

### P2 - Desejável (Pode esperar próxima fase)
- `vw_mod_production_pause_reasons` → motivos de pausa
- `vw_mod_production_step_templates` → templates de etapas
- `vw_mod_production_order_steps` → etapas da ordem
- `vw_mod_rh_candidatos` → banco de talentos
- `vw_mod_rh_entrevistas` → gestão de entrevistas
- `vw_mod_rh_historico_funcionario` → histórico do funcionário

---

## ⚠️ Itens Marcados como "Precisa Validar"

1. **`mod_production.quality_control`** - colunas exatas precisam ser confirmadas com query ao banco
2. **`mod_production.order_history`** - colunas exatas precisam ser confirmadas
3. **`TABLES.PRODUCTION_PAUSES`** - referenciado no código mas ausente do mapeamento TABLES; o hook usa string direta?
4. **`price_lists.company_id` vs `hub_company_id`** - hook `usePriceLists.ts` filtra por `company_id` mas tabela usa `hub_company_id`
5. **`mod_logistics.drivers`** - tabela não existe; código referencia `mod_logistics_drivers` diretamente mas não há queries reais encontradas
6. **RLS existente em `mod_production`, `mod_logistics`, `mod_supply`** - precisam ser auditadas antes de criar views

---

**PRÓXIMO PASSO:** Após aprovação deste plano, executar as migrations na ordem definida, começando pelas P0.
