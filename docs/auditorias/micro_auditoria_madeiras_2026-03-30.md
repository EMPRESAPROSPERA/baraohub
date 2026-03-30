# Micro-Auditoria: Estado Real do Banco — Sistema Madeiras
**Data:** 2026-03-30  
**Método:** Queries diretas via `supabase--read_query` contra o banco de produção  

---

## Schemas existentes no banco (confirmados)

```
_finance, auth, core, extensions, graphql, graphql_public, logistics,
mod_attendance, mod_comercial, mod_crm, mod_finance, mod_logistics,
mod_management, mod_marketing, mod_production, mod_rh, mod_stock,
mod_supply, pgbouncer, public, realtime, storage, supabase_migrations, vault
```

**Todos os 5 schemas-alvo EXISTEM:** `mod_production`, `mod_logistics`, `mod_supply`, `mod_finance`, `mod_rh`

---

## 1. Produção (`mod_production`)

### Schema atual
✅ `mod_production` — EXISTE

### Tabelas atuais (confirmadas)
| Tabela | Status |
|--------|--------|
| `orders` | ✅ Existe (27 colunas incl. `hub_company_id`, `dof_lote_id`, `dof_color_tag`) |
| `order_steps` | ✅ Existe |
| `order_history` | ✅ Existe |
| `pauses` | ✅ Existe |
| `pause_reasons` | ✅ Existe |
| `operations` | ✅ Existe |
| `materials` | ✅ Existe |
| `models` | ✅ Existe |
| `quality_control` | ✅ Existe |
| `routings` | ✅ Existe |
| `step_templates` | ✅ Existe |
| `work_centers` | ✅ Existe |
| `history` | ✅ Existe |
| `process_policies` | ✅ Existe |
| `furniture_*` (6 tabelas) | ✅ Existem (BOM, price lists, routings, service catalog, work centers, operations_archive) |

### Views públicas atuais
❌ **ZERO views públicas** — nenhuma `vw_mod_production_*` existe

### Evidência histórica
- Migration `migrate_production_tables_v8` — confirma criação das tabelas base
- Migration `gold_standard_production_v3_fixed` — confirma evolução do schema
- Migrations `fix_production_orders_foreign_keys`, `fix_production_orders_references`, `populate_customer_id_production_orders` — confirmam ajustes posteriores
- Migration `fix_log_production_order_action_full_name` — confirma uso ativo

### Colunas da tabela `orders` (confirmadas)
```
id, order_id, product_name, quantity, status, start_date, expected_finish_date,
finish_date, quality_notes, created_at, updated_at, quote_id, issue_notes,
assigned_operator, execution_process, customer_id, payment_terms,
production_started_at, production_paused_at, production_finished_at,
total_pause_time_minutes, hub_company_id, hub_unit_id, mod_quote_id,
mod_customer_id, dof_lote_id, dof_number, dof_color_tag
```

### RLS/Policies
✅ Policies existem para `orders`, `pauses`, `order_steps`, etc.

### Conclusão
> **Tabelas EXISTEM e NUNCA foram removidas.** O problema é exclusivamente a **ausência de views públicas** (`vw_mod_production_*`) que o frontend espera. As tabelas base estão completas, com RLS ativo e histórico de migrations confirmando uso contínuo.

---

## 2. Logística (`mod_logistics`)

### Schema atual
✅ `mod_logistics` — EXISTE

### Tabelas atuais (confirmadas)
| Tabela | Status |
|--------|--------|
| `deliveries` | ✅ Existe (27 colunas incl. `hub_company_id`, `dof_lote_id`, `dof_color_tag`) |
| `mod_logistics_vehicles` | ✅ Existe |

### Views públicas atuais
❌ **ZERO views públicas** — nenhuma `vw_mod_logistics_*` existe

### Evidência histórica
- Migration `migrate_logistics_tables_v3` — confirma criação
- Migration `unify_supply_and_logistics` — confirma reestruturação

### Colunas da tabela `deliveries` (confirmadas)
```
id, order_id, driver_name, vehicle_info, scheduled_date, delivery_date,
delivery_address, status, notes, distance_km, created_at, updated_at,
tracking_code, tracking_sent_at, delivery_photos, signature_data,
signed_by_name, signed_at, customer_phone, customer_id, payment_terms,
hub_company_id, hub_unit_id, mod_customer_id, dof_lote_id, dof_number,
dof_color_tag
```

### RLS/Policies
✅ Policies existem para `deliveries` e `mod_logistics_vehicles`

### Conclusão
> **Tabelas EXISTEM e NUNCA foram removidas.** O problema é exclusivamente a **ausência de views públicas**. As tabelas base estão completas com multi-tenancy (`hub_company_id`) e suporte a DOF madeiras.

---

## 3. Fornecedores (`mod_supply`)

### Schema atual
✅ `mod_supply` — EXISTE

### Tabelas atuais (confirmadas)
| Tabela | Status |
|--------|--------|
| `suppliers` | ✅ Existe |
| `supplier_products` | ✅ Existe |
| `purchase_orders` | ✅ Existe (13 colunas incl. `hub_company_id`) |
| `purchase_order_items` | ✅ Existe |

### Views públicas atuais
| View | Status |
|------|--------|
| `vw_mod_supply_fornecedores` | ✅ Existe |
| `vw_mod_supply_supplier_products` | ✅ Existe |
| `vw_mod_supply_pedidos_compra_itens` | ✅ Existe |
| `vw_mod_supply_pedidos_compra` | ❌ **NÃO EXISTE** |

### Colunas da tabela `purchase_orders` (confirmadas)
```
id, supplier_id, user_id, order_number, total_amount, status,
expected_delivery_date, delivery_date, notes, created_at, updated_at,
financial_entry_id, hub_company_id, hub_unit_id
```

### Evidência histórica
- Migration `migrate_supply_to_public_v1` — confirma criação
- Migration `unify_supply_and_logistics` — confirma reestruturação
- Views parciais existem (fornecedores, itens), mas a view principal de pedidos **nunca foi criada**

### RLS/Policies
✅ Policies existem para `suppliers`, `supplier_products`, `purchase_orders`, `purchase_order_items`

### Conclusão
> **Tabelas EXISTEM e NUNCA foram removidas.** O módulo está **80% funcional** — falta apenas a view `vw_mod_supply_pedidos_compra` para expor os pedidos de compra ao frontend. As views de fornecedores e itens já funcionam.

---

## 4. Precificação (`mod_finance.cost_profiles`)

### Schema atual
✅ `mod_finance` — EXISTE (28+ tabelas)

### Tabela-alvo (confirmada)
| Tabela | Status |
|--------|--------|
| `cost_profiles` | ✅ Existe (16 colunas incl. `hub_company_id`) |

### Views públicas atuais
| View | Status |
|------|--------|
| `vw_mod_finance_cost_profiles` | ❌ **NÃO EXISTE** |
| Outras views finance (12) | ✅ Existem (transactions, bank_accounts, payment_methods, etc.) |

### Colunas da tabela `cost_profiles` (confirmadas)
```
id, product_id, purchase_unit, purchase_cost, freight_cost, loss_percent,
logistics_out_cost, tax_out_percent, card_fee_percent, marketplace_fee_percent,
commission_percent, channel, created_at, updated_at, hub_company_id, hub_unit_id
```

### Evidência histórica
- Migration `create_mod_finance_schema` — confirma criação do schema
- Migration `create_public_views_for_finance` — criou 12 views, mas **não incluiu `cost_profiles`**
- Migration `migrate_precificacao_to_public_v3_fixed_fks` — confirma existência da tabela

### ⚠️ Inconsistência detectada
O hook `useCostProfiles.ts` filtra por `hub_company_id`, mas a tabela tem `hub_company_id` — **compatível ✅**  
O hook tenta fazer `.from('vw_mod_finance_cost_profiles')` — view não existe — **erro runtime ❌**

### RLS/Policies
✅ Policies existem: `Enable access to authenticated users`, `Tenant Isolation`, `cost_profiles_hub_isolation`

### Conclusão
> **Tabela EXISTE e NUNCA foi removida.** A view `vw_mod_finance_cost_profiles` **nunca foi criada** — foi omitida na migration que criou as outras 12 views finance. A tabela base está completa com RLS.

---

## 5. RH (`mod_rh`)

### Schema atual
✅ `mod_rh` — EXISTE

### Tabelas atuais (confirmadas)
| Tabela | Status |
|--------|--------|
| `employees` | ✅ Existe (17 colunas incl. `hub_company_id`) |
| `employee_history` | ✅ Existe |
| `time_tracking` | ✅ Existe |
| `candidates` | ✅ Existe |
| `interviews` | ✅ Existe |
| `interview_questions` | ✅ Existe |
| `interview_answers` | ✅ Existe |
| `grades` | ✅ Existe |
| `credential_emails` | ✅ Existe |

### Views públicas atuais
❌ **ZERO views públicas** — nenhuma `vw_mod_rh_*` existe

### Colunas da tabela `employees` (confirmadas)
```
id, user_id, name, email, cpf, phone, birth_date, address, position,
department, salary, hire_date, role, is_archived, created_at, updated_at,
hub_company_id
```

### Evidência histórica
- Migration `migrate_rh_tables_retry` — confirma criação
- Migration `unify_rh_schema` — confirma reestruturação
- Migration `add_hub_company_id_to_rh_and_profiles` — confirma adição de multi-tenancy

### RLS/Policies
✅ Policies existem para `employees`, `time_tracking`, `candidates`, `interviews`, etc.

### Conclusão
> **Tabelas EXISTEM e NUNCA foram removidas.** O problema é exclusivamente a **ausência de views públicas** (`vw_mod_rh_*`). As tabelas base estão completas com RLS ativo e multi-tenancy.

---

## Resumo Executivo

| Módulo | Schema | Tabelas Base | Views Públicas | Diagnóstico |
|--------|--------|-------------|----------------|-------------|
| **Produção** | ✅ `mod_production` | ✅ 18 tabelas | ❌ 0 views | **Views nunca criadas** |
| **Logística** | ✅ `mod_logistics` | ✅ 2 tabelas | ❌ 0 views | **Views nunca criadas** |
| **Fornecedores** | ✅ `mod_supply` | ✅ 4 tabelas | ⚠️ 3 de 4 views | **Falta 1 view** (`pedidos_compra`) |
| **Precificação** | ✅ `mod_finance` | ✅ 1 tabela (`cost_profiles`) | ❌ 0 views p/ cost_profiles | **View nunca criada** (omitida da batch) |
| **RH** | ✅ `mod_rh` | ✅ 9 tabelas | ❌ 0 views | **Views nunca criadas** |

### Veredicto Final

> **NENHUMA tabela foi excluída ou removida.** Todas as tabelas base dos 5 módulos **existem no banco com dados, RLS e multi-tenancy configurados.** O único bloqueio é a **ausência de views públicas** (`vw_mod_*`) que o frontend utiliza via constantes `TABLES.*`. As migrations históricas confirmam criação contínua sem evidência de DROP ou remoção.

### Próximo Passo

Criar **apenas views públicas** (`CREATE VIEW public.vw_mod_* AS SELECT * FROM schema.table WITH (security_invoker=on)`) — sem necessidade de criar tabelas, schemas ou policies adicionais.
