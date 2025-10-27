# 🔍 AUDITORIA COMPLETA DO SISTEMA
**Data:** 27/10/2025
**Objetivo:** Identificar TODOS os problemas de multi-tenant de uma vez

---

## 📊 RESUMO EXECUTIVO

| Categoria | Total | Status |
|-----------|-------|--------|
| **Tabelas Migradas** | 25 | ✅ OK |
| **Tabelas Só company_id** | 58 | ⚠️ PROBLEMA |
| **Tabelas Sem Company** | 16 | ✅ OK (sistema) |
| **Hooks com hub_company_id** | 9 | ✅ OK |
| **Hooks com company_id** | 1 | ⚠️ CORRIGIDO |
| **Componentes com Queries** | 68 | 🔍 REVISAR |
| **Queries Diretas** | 288 | 🔍 REVISAR |

---

## ✅ TABELAS MIGRADAS (25)

Estas tabelas **JÁ TÊM** `hub_company_id` e estão OK:

1. ap_bills
2. ar_invoices
3. atas_reuniao
4. cash_entries
5. commercial_leads
6. commissions
7. conversations
8. cost_profiles
9. customer_interactions
10. customers
11. deliveries
12. leads
13. marketing_campaigns
14. monthly_targets
15. orders
16. planos_acao
17. production_orders
18. products
19. purchase_orders
20. quotes
21. reunioes
22. sales
23. sales_funnels
24. suppliers
25. vehicles

---

## ⚠️ TABELAS SÓ COM COMPANY_ID (58)

### 🔴 **PRIORIDADE ALTA** - Transacionais (devem ser migradas)

1. **accounts_receivable** - Contas a receber
2. **campaigns** - Campanhas de marketing
3. **candidates** - Candidatos RH
4. **content_mining_results** - Resultados de mineração de conteúdo
5. **dashboard_metrics** - Métricas do dashboard
6. **employee_time_tracking** - Ponto de funcionários
7. **fixed_expenses** - Despesas fixas
8. **generated_copies** - Cópias geradas (IA)
9. **generated_creatives** - Criativos gerados (IA)
10. **hr_employees** - Funcionários
11. **interviews** - Entrevistas RH
12. **marketing_ads_integrations** - Integrações de anúncios
13. **marketing_landing_pages** - Landing pages
14. **marketing_leads** - Leads de marketing
15. **marketing_strategies** - Estratégias de marketing
16. **marketing_tracking_events** - Eventos de rastreamento
17. **notifications** - Notificações
18. **order_installments** - Parcelas de pedidos
19. **production_history** - Histórico de produção
20. **production_order_history** - Histórico de ordens de produção
21. **production_order_steps** - Etapas de ordens de produção
22. **production_pause_reasons** - Razões de pausa
23. **production_pauses** - Pausas de produção
24. **quality_control** - Controle de qualidade
25. **scheduled_posts** - Posts agendados
26. **whatsapp_instances** - Instâncias WhatsApp
27. **wood_stock_by_length** - Estoque de madeira por comprimento

### 🟡 **PRIORIDADE MÉDIA** - Configurações (podem usar company_id)

28. **bank_accounts** - Contas bancárias ✅ **CORRIGIDO**
29. **chart_of_accounts** - Plano de contas ✅ **CORRIGIDO**
30. **cost_centers** - Centros de custo ✅ **CORRIGIDO**
31. **payment_methods** - Formas de pagamento ✅ **CORRIGIDO**
32. **price_lists** - Listas de preço ✅ **CORRIGIDO**
33. **bank_transfers** - Transferências bancárias
34. **commission_rules** - Regras de comissão
35. **integration_configs** - Configurações de integração
36. **operations** - Operações (móveis)
37. **payment_terms** - Condições de pagamento
38. **pricing_products** - Produtos de precificação
39. **process_policies** - Políticas de processo
40. **product_categories** - Categorias de produtos
41. **production_step_templates** - Templates de etapas
42. **reference_library** - Biblioteca de referências
43. **routings** - Roteiros (móveis)
44. **species** - Espécies de madeira
45. **grades** - Notas de madeira
46. **unit_conversions** - Conversões de unidade
47. **work_centers** - Centros de trabalho
48. **furniture_*** (15 tabelas)** - Móveis/precificação

### 🔵 **PRIORIDADE BAIXA** - Sistema Multi-Tenant

49. **audit_logs** - Logs de auditoria
50. **core_hub_business_units** - Unidades de negócio
51. **core_hub_module_tenant_configs** - Configs de tenant
52. **core_hub_scope_set_members** - Membros de scope
53. **profiles** - Perfis (antiga) ✅ **CORRIGIDO**

---

## 🔴 TABELAS SEM COMPANY (16) - OK

Estas tabelas **NÃO PRECISAM** de company_id (são globais):

1. ad_metrics
2. companies (antiga)
3. core_access_levels
4. core_audit_logs
5. core_hub_company_types
6. core_hub_companies
7. core_hub_module_resource_scopes
8. core_hub_org_groups
9. core_hub_scope_sets
10. core_module_access_rules
11. core_profiles
12. core_settings
13. core_user_roles
14. furniture_price_list_items
15. messages
16. modules
17. order_items
18. price_list_items
19. quote_items
20. stock_movements
21. supplier_products
22. units
23. user_roles
24. module_permissions
25. interview_answers
26. interview_questions

---

## 🛠️ HOOKS AUDITADOS

### ✅ Hooks Corretos (usando hub_company_id)

1. ✅ `useFinancialExpenses.ts`
2. ✅ `useSalesMetrics.ts`
3. ✅ `useDashboardData.ts`
4. ✅ `useCompanyProducts.ts`
5. ✅ `useIntegrationConfig.ts`
6. ✅ `useMarketingCampaigns.ts`
7. ✅ `usePricingCalculation.ts`
8. ✅ `useRealtimeConversations.ts`
9. ✅ `useCostProfiles.ts`

### ⚠️ Hooks Problemáticos

10. ⚠️ `usePriceLists.ts` - ✅ **JÁ CORRIGIDO** (usa company_id agora)
11. ❌ `useUserCompany.ts` - **OBSOLETO** (retorna company_id: null)

---

## 📄 COMPONENTES COM QUERIES DIRETAS (68)

### 🔴 PRIORIDADE ALTA - Páginas Principais

1. **Financeiro.tsx** ✅ CORRIGIDO
2. **Dashboard.tsx** ✅ CORRIGIDO
3. **RH.tsx** ⚠️ REVISAR
4. **Producao.tsx** ⚠️ REVISAR
5. **Logistica.tsx** ⚠️ REVISAR
6. **Fornecedores.tsx** ⚠️ REVISAR
7. **Estoque.tsx** ⚠️ REVISAR
8. **Relatorios.tsx** ⚠️ REVISAR

### 🟡 PRIORIDADE MÉDIA - Componentes Críticos

9. **ProductForm.tsx** ✅ CORRIGIDO
10. **ContentMiningAI.tsx** ✅ CORRIGIDO
11. **PricingCalculator.tsx** ✅ CORRIGIDO
12. **ConfiguracoesFinanceiras.tsx** ✅ CORRIGIDO
13. **BreakEvenAnalysis.tsx** ✅ CORRIGIDO
14. **ReunioesTab.tsx** ✅ CORRIGIDO
15. **AtasTab.tsx** ✅ CORRIGIDO
16. **PlanoAcaoTab.tsx** ✅ CORRIGIDO
17. **RelatoriosGestaoTab.tsx** ✅ CORRIGIDO

### 🔵 PRIORIDADE BAIXA - Outros (49 componentes)

Ver lista completa em grep results.

---

## 🚨 PROBLEMAS CRÍTICOS IDENTIFICADOS

### 1. **Tabelas Transacionais Sem hub_company_id (27)**

Estas tabelas DEVEM ser migradas urgentemente:
- `accounts_receivable`
- `campaigns`
- `candidates`
- `employee_time_tracking`
- `hr_employees`
- `interviews`
- `marketing_leads`
- `marketing_strategies`
- `notifications`
- `production_history`
- `production_order_steps`
- `production_pauses`
- `quality_control`
- `scheduled_posts`
- `whatsapp_instances`
- `wood_stock_by_length`
- etc.

### 2. **useUserCompany Hook Obsoleto**

- Retorna `companyId: null`
- Usado em 3 lugares ✅ **TODOS CORRIGIDOS**

### 3. **288 Queries Diretas em Componentes**

- Podem estar usando `company_id` errado
- Devem ser auditadas uma a uma

### 4. **RLS Policies Antigas**

Exemplo encontrado em `chart_of_accounts`:
```sql
company_id IN (SELECT profiles.company_id FROM profiles WHERE user_id = auth.uid())
```

Problema: `profiles.company_id` pode ser `null` para superadmins!

---

## ✅ CORREÇÕES JÁ APLICADAS

1. ✅ `profiles.company_id` do superadmin atualizado
2. ✅ `ConfiguracoesFinanceiras.tsx` - 4 queries corrigidas
3. ✅ `ImportadorFinanceiroCompleto.tsx` - 3 queries corrigidas
4. ✅ `FluxoCaixaVisualizado.tsx` - 1 query corrigida
5. ✅ `FinancialImporter.tsx` - 3 queries corrigidas
6. ✅ `DREGerencial.tsx` - 1 query corrigida
7. ✅ `usePriceLists.ts` - 1 query corrigida
8. ✅ `BreakEvenAnalysis.tsx` - useUserCompany → useCompanyScope
9. ✅ `PricingCalculator.tsx` - useUserCompany → useCompanyScope
10. ✅ `ProductForm.tsx` - useUserCompany → useCompanyScope
11. ✅ `ContentMiningAI.tsx` - useUserCompany → useCompanyScope

---

## 📋 PLANO DE AÇÃO

### **FASE 1: URGENTE** (Próximos passos)

1. ⚠️ Auditar páginas principais:
   - RH.tsx
   - Producao.tsx
   - Logistica.tsx
   - Fornecedores.tsx
   - Estoque.tsx
   - Relatorios.tsx

2. ⚠️ Identificar queries problemáticas em cada página

3. ⚠️ Corrigir queries de tabelas já migradas usando company_id errado

### **FASE 2: IMPORTANTE**

4. Migrar tabelas transacionais críticas:
   - employee_time_tracking
   - production_order_steps
   - production_pauses
   - wood_stock_by_length
   - quality_control

5. Atualizar RLS policies para usar hub_company_id

### **FASE 3: MÉDIO PRAZO**

6. Migrar tabelas de marketing
7. Migrar tabelas de RH
8. Migrar tabelas de móveis/precificação

### **FASE 4: LONGO PRAZO**

9. Refatorar todos os 68 componentes com queries diretas
10. Criar hooks especializados
11. Documentar padrões

---

## 🎯 CONCLUSÃO

**Status Atual:**
- ✅ 25 tabelas migradas (core transacional)
- ⚠️ 27 tabelas transacionais precisam migração
- ✅ 31 tabelas de config podem ficar com company_id
- ✅ Hooks principais corretos
- ⚠️ Páginas principais precisam auditoria

**Próximo Passo Imediato:**
Auditar as 6 páginas principais (RH, Produção, Logística, Fornecedores, Estoque, Relatórios) para identificar queries problemáticas.

---

**Fim da Auditoria** 📊

