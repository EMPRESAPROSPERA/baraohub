# 🗑️ Plano de Exclusão de Tabelas Deprecated
**Data:** 2025-10-30  
**Status:** ⚠️ **AGUARDANDO APROVAÇÃO**  
**Impacto:** Alto - Exclusão permanente de dados backup

---

## 📋 Resumo Executivo

Após a migração para arquitetura modular, as seguintes tabelas antigas foram renomeadas para `*_deprecated` e substituídas por **views de compatibilidade** que apontam para as novas tabelas modulares.

**Estas tabelas podem ser excluídas após validação completa do sistema.**

---

## 🎯 Tabelas a Serem Excluídas

### 1. `customers_deprecated` 
- **Substituída por:** `mod_comercial_clientes`
- **View de compatibilidade:** `customers` (aponta para `mod_comercial_clientes`)
- **Registros:** 407
- **Tamanho:** 656 kB
- **Status:** ✅ Todos os dados migrados

### 2. `quotes_deprecated`
- **Substituída por:** `mod_comercial_orcamentos_propostas`
- **View de compatibilidade:** `quotes` (aponta para `mod_comercial_orcamentos_propostas`)
- **Registros:** 815
- **Tamanho:** 768 kB
- **Status:** ✅ Todos os dados migrados

### 3. `cash_entries_deprecated`
- **Substituída por:** `mod_financeiro_lancamentos_caixa`
- **View de compatibilidade:** `cash_entries` (aponta para `mod_financeiro_lancamentos_caixa`)
- **Registros:** 549
- **Tamanho:** 2.232 kB
- **Status:** ✅ Todos os dados migrados

### 4. `quote_items_deprecated`
- **Substituída por:** `mod_comercial_orcamentos_itens`
- **View de compatibilidade:** `quote_items` (aponta para `mod_comercial_orcamentos_itens`)
- **Registros:** 5
- **Tamanho:** 80 kB
- **Status:** ✅ Todos os dados migrados

### 5. `payment_terms_deprecated`
- **Substituída por:** `mod_comercial_orcamentos_condicoes_pagamento`
- **View de compatibilidade:** `payment_terms` (aponta para `mod_comercial_orcamentos_condicoes_pagamento`)
- **Registros:** 10
- **Tamanho:** 64 kB
- **Status:** ✅ Todos os dados migrados

---

## ⚠️ DEPENDÊNCIAS E FOREIGN KEYS

### Tabelas que ainda têm FK para `customers_deprecated`:
1. **`quotes_deprecated`** - FK: `customer_id` → `customers_deprecated.id`
2. **`accounts_receivable`** - FK: `customer_id` → `customers_deprecated.id`
3. **`production_orders`** - FK: `customer_id` → `customers_deprecated.id`
4. **`deliveries`** - FK: `customer_id` → `customers_deprecated.id`

### Tabelas que ainda têm FK para `quotes_deprecated`:
1. **`quote_items_deprecated`** - FK: `quote_id` → `quotes_deprecated.id`
2. **`order_installments`** - FK: `quote_id` → `quotes_deprecated.id`
3. **`production_orders`** - FK: `quote_id` → `quotes_deprecated.id`

### ✅ Verificação de Uso Atual:
- ❌ **Nenhuma tabela está usando ativamente** essas FKs (todas as queries retornam 0 registros)
- ✅ As FKs para tabelas modulares (`mod_quote_id`, `mod_customer_id`) foram criadas
- ✅ Os dados foram migrados para usar as novas FKs

---

## 🔒 TRIGGERS E RLS

### Triggers nas Tabelas Deprecated:

#### `customers_deprecated`:
- ✅ `update_customers_updated_at` - Atualiza `updated_at`
- ✅ `audit_company_access_customers` - Auditoria de acesso

#### `quotes_deprecated`:
- ✅ `update_quotes_updated_at` - Atualiza `updated_at`
- ✅ `trigger_auto_deduct_stock_on_quote_won` - Deduz estoque quando orçamento é ganho
- ✅ `trigger_validate_min_mc_on_quote` - Valida margem mínima

#### `cash_entries_deprecated`:
- ✅ `update_cash_entries_updated_at` - Atualiza `updated_at`
- ✅ `trigger_create_cogs_on_revenue` - Cria CMV em receitas

#### `payment_terms_deprecated`:
- ✅ `update_payment_terms_updated_at` - Atualiza `updated_at`

#### `quote_items_deprecated`:
- ✅ `update_quote_items_updated_at` - Atualiza `updated_at`

### RLS Policies:
- ✅ Todas as tabelas deprecated possuem RLS ativo
- ✅ Políticas baseadas em `hub_company_id` e roles
- ✅ **As mesmas políticas foram replicadas nas tabelas modulares**

---

## 📦 BACKUPS CRIADOS

### Backups Completos (Todos os Dados):
| Tabela Backup | Registros | Descrição |
|--------------|-----------|-----------|
| `backup_quotes_20251030` | 815 | Todos os orçamentos originais |
| `backup_customers_20251030` | 407 | Todos os clientes originais |
| `backup_cash_entries_20251030` | 549 | Todos os lançamentos financeiros |
| `backup_quote_items_20251030` | 5 | Todos os itens de orçamentos |

### Backups Parciais (Dados Removidos):
| Tabela Backup | Registros | Descrição |
|--------------|-----------|-----------|
| `backup_customers_deleted_20251030` | 384 | Clientes financeiros (1ª leva) |
| `backup_clientes_financeiros_20251030` | 13 | Clientes financeiros (2ª leva) |
| `backup_quotes_financeiros_20251030` | 17 | Orçamentos financeiros (1ª leva) |
| `backup_orcamentos_financeiros_falsos_20251030` | 579 | Orçamentos financeiros (2ª leva) |
| `backup_orcamentos_itens_financeiros_falsos_20251030` | 0 | Itens de orçamentos falsos |
| `backup_order_installments_financeiros_falsos_20251030` | 967 | Parcelas de orçamentos falsos |

### Backups de Auditoria:
| Tabela Backup | Registros | Descrição |
|--------------|-----------|-----------|
| `backup_auditoria_final_20251030_orcamentos` | 583 | Estado antes da limpeza final |
| `backup_auditoria_final_20251030_financeiro` | 549 | Estado final financeiro |
| `backup_auditoria_final_20251030_clientes` | 393 | Estado final clientes |
| `backup_pre_movimentacao_cash_20251030` | 549 | Antes da movimentação de empresa |

**Total de backups:** 14 tabelas  
**Espaço total:** ~5 MB

---

## ✅ VALIDAÇÃO ANTES DA EXCLUSÃO

### Checklist Obrigatório:

- [ ] **1. Validar Views de Compatibilidade**
  ```sql
  -- Verificar se as views retornam os mesmos dados
  SELECT COUNT(*) FROM customers; -- Deve retornar 407
  SELECT COUNT(*) FROM quotes; -- Deve retornar 815
  SELECT COUNT(*) FROM cash_entries; -- Deve retornar 549
  SELECT COUNT(*) FROM quote_items; -- Deve retornar 5
  SELECT COUNT(*) FROM payment_terms; -- Deve retornar 10
  ```

- [ ] **2. Verificar Integridade Referencial**
  ```sql
  -- Verificar se as novas FKs estão funcionando
  SELECT COUNT(*) FROM order_installments WHERE mod_quote_id IS NOT NULL;
  SELECT COUNT(*) FROM production_orders WHERE mod_quote_id IS NOT NULL;
  SELECT COUNT(*) FROM accounts_receivable WHERE mod_customer_id IS NOT NULL;
  SELECT COUNT(*) FROM deliveries WHERE mod_customer_id IS NOT NULL;
  ```

- [ ] **3. Testar Frontend**
  - ✅ Módulo Comercial - MADEIRAS (2 orçamentos)
  - ✅ Módulo Comercial - MOVEIS (2 orçamentos)
  - ✅ Módulo Financeiro - MADEIRAS (811 lançamentos)
  - ✅ Módulo Financeiro - MOVEIS (549 lançamentos)
  - ✅ Cadastro de clientes (407 clientes)
  - ✅ Condições de pagamento (10 termos)

- [ ] **4. Verificar Código Frontend**
  - ✅ Nenhum código usa diretamente `*_deprecated`
  - ✅ Código usa `TABLES.*` ou views de compatibilidade
  - ✅ Subscriptions realtime atualizados

- [ ] **5. Backup Final Antes da Exclusão**
  ```sql
  -- Criar backup final consolidado
  pg_dump -t customers_deprecated -t quotes_deprecated -t cash_entries_deprecated \
          -t quote_items_deprecated -t payment_terms_deprecated \
          > backup_final_deprecated_tables_$(date +%Y%m%d).sql
  ```

---

## 🚨 RISCOS E MITIGAÇÕES

### Riscos Identificados:

| Risco | Probabilidade | Impacto | Mitigação |
|-------|--------------|---------|-----------|
| Perda de dados históricos | Baixa | Alto | Backups múltiplos criados |
| Quebra de FKs antigas | Média | Alto | Migração gradual de FKs |
| Código legado quebrado | Baixa | Médio | Views de compatibilidade mantidas |
| Triggers não migrados | Baixa | Médio | Triggers recriados nas tabelas modulares |

### Plano de Rollback:
1. Manter backups por **90 dias** após exclusão
2. Se necessário, restaurar com:
   ```sql
   -- Renomear tabela modular temporariamente
   ALTER TABLE mod_comercial_clientes RENAME TO mod_comercial_clientes_temp;
   
   -- Restaurar deprecated
   ALTER TABLE customers_deprecated RENAME TO customers;
   
   -- Recriar view apontando para antiga
   DROP VIEW customers;
   CREATE VIEW customers AS SELECT * FROM customers_deprecated;
   ```

---

## 📝 SCRIPT DE EXCLUSÃO

### ⚠️ ATENÇÃO: Execute apenas após validação completa!

```sql
-- ============================================================================
-- EXCLUSÃO DE TABELAS DEPRECATED - NÃO EXECUTE SEM APROVAÇÃO
-- ============================================================================
-- Data: 2025-10-30
-- Autor: Sistema de Migração Modular
-- Aprovação: PENDENTE
-- ============================================================================

-- PASSO 1: Remover Foreign Keys que apontam para tabelas deprecated
-- ============================================================================

-- FKs de accounts_receivable
ALTER TABLE accounts_receivable DROP CONSTRAINT IF EXISTS accounts_receivable_customer_id_fkey CASCADE;

-- FKs de production_orders
ALTER TABLE production_orders DROP CONSTRAINT IF EXISTS production_orders_customer_id_fkey CASCADE;
ALTER TABLE production_orders DROP CONSTRAINT IF EXISTS production_orders_quote_id_fkey CASCADE;

-- FKs de deliveries
ALTER TABLE deliveries DROP CONSTRAINT IF EXISTS deliveries_customer_id_fkey CASCADE;

-- FKs de order_installments
ALTER TABLE order_installments DROP CONSTRAINT IF EXISTS order_installments_quote_id_fkey CASCADE;

-- FKs internas entre tabelas deprecated
ALTER TABLE quotes_deprecated DROP CONSTRAINT IF EXISTS quotes_customer_id_fkey CASCADE;
ALTER TABLE quote_items_deprecated DROP CONSTRAINT IF EXISTS quote_items_quote_id_fkey CASCADE;

-- PASSO 2: Remover Triggers das tabelas deprecated
-- ============================================================================

DROP TRIGGER IF EXISTS update_customers_updated_at ON customers_deprecated;
DROP TRIGGER IF EXISTS audit_company_access_customers ON customers_deprecated;

DROP TRIGGER IF EXISTS update_quotes_updated_at ON quotes_deprecated;
DROP TRIGGER IF EXISTS trigger_auto_deduct_stock_on_quote_won ON quotes_deprecated;
DROP TRIGGER IF EXISTS trigger_validate_min_mc_on_quote ON quotes_deprecated;

DROP TRIGGER IF EXISTS update_cash_entries_updated_at ON cash_entries_deprecated;
DROP TRIGGER IF EXISTS trigger_create_cogs_on_revenue ON cash_entries_deprecated;

DROP TRIGGER IF EXISTS update_payment_terms_updated_at ON payment_terms_deprecated;

DROP TRIGGER IF EXISTS update_quote_items_updated_at ON quote_items_deprecated;

-- PASSO 3: Remover RLS Policies
-- ============================================================================

DROP POLICY IF EXISTS "Users can access customers from their company" ON customers_deprecated;
DROP POLICY IF EXISTS "Users can access quotes from their company" ON quotes_deprecated;
DROP POLICY IF EXISTS "Users can access cash_entries from their company" ON cash_entries_deprecated;
DROP POLICY IF EXISTS "Admins can access all quote_items" ON quote_items_deprecated;
DROP POLICY IF EXISTS "Users can access quote_items from their company" ON quote_items_deprecated;
DROP POLICY IF EXISTS "Users can access quote_items from their company quotes" ON quote_items_deprecated;
DROP POLICY IF EXISTS "Admins can access all payment_terms" ON payment_terms_deprecated;
DROP POLICY IF EXISTS "Users can access payment_terms from their company" ON payment_terms_deprecated;
DROP POLICY IF EXISTS "Users can create payment_terms for their company" ON payment_terms_deprecated;
DROP POLICY IF EXISTS "Users can delete payment_terms from their company" ON payment_terms_deprecated;
DROP POLICY IF EXISTS "Users can update payment_terms from their company" ON payment_terms_deprecated;
DROP POLICY IF EXISTS "Users can view payment_terms from their company" ON payment_terms_deprecated;

-- PASSO 4: Excluir as Tabelas Deprecated
-- ============================================================================

-- ⚠️ ATENÇÃO: Esta ação é IRREVERSÍVEL!
-- Certifique-se de que os backups estão seguros antes de prosseguir.

DROP TABLE IF EXISTS quote_items_deprecated CASCADE;
DROP TABLE IF EXISTS quotes_deprecated CASCADE;
DROP TABLE IF EXISTS cash_entries_deprecated CASCADE;
DROP TABLE IF EXISTS payment_terms_deprecated CASCADE;
DROP TABLE IF EXISTS customers_deprecated CASCADE;

-- PASSO 5: Verificação Final
-- ============================================================================

-- Verificar se as views ainda funcionam
SELECT COUNT(*) as customers_count FROM customers;
SELECT COUNT(*) as quotes_count FROM quotes;
SELECT COUNT(*) as cash_entries_count FROM cash_entries;
SELECT COUNT(*) as quote_items_count FROM quote_items;
SELECT COUNT(*) as payment_terms_count FROM payment_terms;

-- Verificar se as tabelas deprecated foram removidas
SELECT tablename 
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename LIKE '%deprecated'
  AND tablename NOT LIKE 'backup%';

-- Deve retornar 0 linhas se a exclusão foi bem-sucedida
```

---

## 📊 ESTADO ATUAL DAS TABELAS MODULARES

### Tabelas Modulares em Produção:

| Tabela Modular | Registros | Empresa | Tipo |
|---------------|-----------|---------|------|
| `mod_comercial_clientes` | 407 | Multi | Clientes |
| `mod_comercial_orcamentos_propostas` | 4 | Multi | Orçamentos |
| - MADEIRAS | 2 | MADEIRAS | wood |
| - MOVEIS | 2 | MOVEIS | furniture |
| `mod_comercial_orcamentos_itens` | 5 | Multi | Itens |
| `mod_comercial_orcamentos_condicoes_pagamento` | 10 | Multi | Condições |
| `mod_financeiro_lancamentos_caixa` | 1.360 | Multi | Financeiro |
| - MADEIRAS | 811 | MADEIRAS | despesa |
| - MOVEIS | 549 | MOVEIS | despesa |

---

## 🔍 VERIFICAÇÃO DE INTEGRIDADE

### Matemática dos Dados:

#### Clientes:
```
Original: 407
Migrados: 407
Diferença: 0 ✅
```

#### Orçamentos:
```
Original: 815
Legítimos nas tabelas modulares: 4
Convertidos para financeiro (MADEIRAS): 811
Total: 815 ✅
```

#### Financeiro:
```
Original: 549
Migrados para MOVEIS: 549
Convertidos de orçamentos (MADEIRAS): 811
Total nas tabelas modulares: 1.360 ✅
```

#### Payment Terms:
```
Original: 10
Migrados: 10
Diferença: 0 ✅
```

#### Quote Items:
```
Original: 5
Migrados: 5
Diferença: 0 ✅
```

---

## 🔄 VIEWS DE COMPATIBILIDADE

**IMPORTANTE:** As views de compatibilidade devem ser **MANTIDAS** para garantir compatibilidade com código que ainda não foi atualizado.

### Views Existentes:
1. ✅ `customers` → `mod_comercial_clientes`
2. ✅ `quotes` → `mod_comercial_orcamentos_propostas`
3. ✅ `cash_entries` → `mod_financeiro_lancamentos_caixa`
4. ✅ `quote_items` → `mod_comercial_orcamentos_itens`
5. ✅ `payment_terms` → `mod_comercial_orcamentos_condicoes_pagamento`
6. ✅ `v_dre_consolidada` → Atualizada para usar `mod_financeiro_lancamentos_caixa`

**Estas views NÃO devem ser excluídas!**

---

## 📂 ARQUIVOS FRONTEND ATUALIZADOS

### Arquivos que JÁ usam as tabelas modulares via `TABLES.*`:

✅ **Módulo Comercial:**
- `src/components/comercial/QuotationModule.tsx`
- `src/components/comercial/WoodQuotationModule.tsx`
- `src/components/comercial/CustomerManager.tsx`
- `src/components/comercial/PaymentTermsSelect.tsx`

✅ **Módulo Financeiro:**
- `src/pages/Financeiro.tsx`
- `src/hooks/useFinancialIntegration.ts`
- `src/hooks/useFinancialExpenses.ts`
- `src/hooks/useSalesMetrics.ts`

✅ **Helper:**
- `src/lib/supabase-tables.ts` (Mapeamento centralizado)

### Arquivos que usam views de compatibilidade:
⚠️ **Ainda usam names antigos mas através das views:**
- Vários componentes ainda referenciam `'customers'`, `'quotes'`, etc.
- Funcionam normalmente porque as views apontam para as tabelas modulares

---

## ⏱️ CRONOGRAMA RECOMENDADO

### Fase 1: Validação (1-2 semanas)
- ✅ Migração completa executada
- ⏳ Testar todos os módulos em produção
- ⏳ Monitorar logs de erro
- ⏳ Validar relatórios e dashboards

### Fase 2: Preparação (1 semana)
- ⏳ Atualizar código restante para usar `TABLES.*`
- ⏳ Criar backup externo (download do dump SQL)
- ⏳ Documentar procedimento de rollback
- ⏳ Comunicar equipe sobre a exclusão

### Fase 3: Exclusão (1 dia)
- ⏳ Executar script de exclusão
- ⏳ Validar que as views continuam funcionando
- ⏳ Testar frontend completo
- ⏳ Monitorar por 24h

### Fase 4: Limpeza (após 90 dias)
- ⏳ Excluir tabelas de backup antigas
- ⏳ Liberar espaço em disco

---

## 💾 ESPAÇO EM DISCO

### Antes da Exclusão:
- Tabelas deprecated: ~3,8 MB
- Tabelas modulares: ~1,4 MB
- Backups: ~5 MB
- **Total:** ~10,2 MB

### Após Exclusão:
- Tabelas modulares: ~1,4 MB
- Backups: ~5 MB (manter por 90 dias)
- **Economia:** ~3,8 MB imediata
- **Economia final:** ~8,8 MB (após limpeza de backups)

---

## 🎯 RECOMENDAÇÕES FINAIS

### ✅ Pode Excluir COM SEGURANÇA (após validação):
1. `customers_deprecated` (656 kB)
2. `quotes_deprecated` (768 kB)
3. `cash_entries_deprecated` (2.232 kB)
4. `quote_items_deprecated` (80 kB)
5. `payment_terms_deprecated` (64 kB)

### ⚠️ NUNCA Excluir:
1. Views de compatibilidade (`customers`, `quotes`, `cash_entries`, etc.)
2. Tabelas modulares (`mod_comercial_*`, `mod_financeiro_*`)
3. Backups (manter por pelo menos 90 dias)
4. Tabelas do sistema core (`core_hub_*`, `core_profiles`, etc.)

### 📋 Próximos Passos:
1. **Aguardar 1-2 semanas** de uso em produção
2. **Validar** que não há erros ou problemas
3. **Executar** o script de exclusão em horário de baixo uso
4. **Monitorar** por 24h após exclusão
5. **Manter backups** por 90 dias
6. **Documentar** a exclusão no histórico de mudanças

---

## 📞 CONTATOS DE EMERGÊNCIA

Em caso de problemas após a exclusão:
1. Verificar backups em: `backup_*_20251030`
2. Restaurar usando scripts de rollback acima
3. Recriar views se necessário

---

## ✅ APROVAÇÃO

- [ ] Desenvolvedor/Arquiteto: _______________
- [ ] Tech Lead: _______________
- [ ] DBA/Administrador: _______________
- [ ] Gerente de Projeto: _______________

**Data de Aprovação:** _______________  
**Data Prevista para Execução:** _______________

---

**IMPORTANTE:** Este documento deve ser revisado e aprovado por toda a equipe técnica antes de executar a exclusão.


