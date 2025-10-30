# 🔄 Procedimento de Rollback - Migração Modular

**Data da Migração:** 2025-10-30  
**Autor:** Sistema Barão Hub  
**Status:** ✅ Migração Concluída com Sucesso

---

## ✅ Resultado da Migração

| Tabela Modular | Registros | Status |
|----------------|-----------|--------|
| `mod_comercial_clientes` | 406 | ✅ OK |
| `mod_comercial_orcamentos_propostas` | 600 | ✅ OK |
| `mod_comercial_orcamentos_itens` | 5 | ✅ OK |
| `mod_comercial_orcamentos_condicoes_pagamento` | 10 | ✅ OK |
| `mod_financeiro_lancamentos_caixa` | 549 | ✅ OK |

---

## 🔒 Backups Disponíveis

Todos os backups foram criados ANTES da migração e estão seguros no banco:

| Tabela Backup | Registros | Descrição |
|---------------|-----------|-----------|
| `backup_quotes_20251030` | 815 | Orçamentos completos (inclui 215 falsos) |
| `backup_customers_20251030` | 407 | Clientes ativos (após limpeza) |
| `backup_customers_deleted_20251030` | 384 | Clientes deletados (despesas financeiras) |
| `backup_cash_entries_20251030` | 549 | Lançamentos financeiros |
| `backup_quote_items_20251030` | 5 | Itens dos orçamentos |

---

## ⚠️ QUANDO USAR O ROLLBACK

Execute o rollback **APENAS SE:**

1. Houver perda de dados críticos
2. Sistema apresentar erros graves
3. Integridade de dados comprometida
4. Impossível corrigir problemas na nova estrutura

**NÃO execute se:**
- Apenas alguns componentes precisam ajustes (use views de compatibilidade)
- Erros pontuais de código frontend (corrija o código)
- Performance lenta (otimize queries)

---

## 🔧 Procedimento de Rollback Completo

### Passo 1: Backup das Tabelas Modulares Atuais

**IMPORTANTE:** Faça backup das novas tabelas ANTES de dropar!

```sql
-- Backup das tabelas modulares (se tiverem novos dados)
CREATE TABLE rollback_mod_comercial_clientes AS SELECT * FROM mod_comercial_clientes;
CREATE TABLE rollback_mod_comercial_orcamentos_propostas AS SELECT * FROM mod_comercial_orcamentos_propostas;
CREATE TABLE rollback_mod_comercial_orcamentos_itens AS SELECT * FROM mod_comercial_orcamentos_itens;
CREATE TABLE rollback_mod_comercial_orcamentos_condicoes_pagamento AS SELECT * FROM mod_comercial_orcamentos_condicoes_pagamento;
CREATE TABLE rollback_mod_financeiro_lancamentos_caixa AS SELECT * FROM mod_financeiro_lancamentos_caixa;
```

### Passo 2: Dropar Views e Tabelas Modulares

```sql
-- Dropar views de compatibilidade
DROP VIEW IF EXISTS customers CASCADE;
DROP VIEW IF EXISTS quotes CASCADE;
DROP VIEW IF EXISTS quote_items CASCADE;
DROP VIEW IF EXISTS payment_terms CASCADE;
DROP VIEW IF EXISTS cash_entries CASCADE;

-- Dropar tabelas modulares (CASCADE remove dependências)
DROP TABLE IF EXISTS mod_comercial_orcamentos_itens CASCADE;
DROP TABLE IF EXISTS mod_comercial_orcamentos_propostas CASCADE;
DROP TABLE IF EXISTS mod_comercial_orcamentos_condicoes_pagamento CASCADE;
DROP TABLE IF EXISTS mod_comercial_clientes CASCADE;
DROP TABLE IF EXISTS mod_financeiro_lancamentos_caixa CASCADE;
```

### Passo 3: Renomear Tabelas Antigas de Volta

```sql
-- Restaurar nomes originais das tabelas antigas
ALTER TABLE customers_deprecated RENAME TO customers;
ALTER TABLE quotes_deprecated RENAME TO quotes;
ALTER TABLE quote_items_deprecated RENAME TO quote_items;
ALTER TABLE payment_terms_deprecated RENAME TO payment_terms;
ALTER TABLE cash_entries_deprecated RENAME TO cash_entries;
```

### Passo 4: Restaurar Dados dos Backups (Se Necessário)

**APENAS se as tabelas *_deprecated estiverem corrompidas:**

```sql
-- Limpar tabelas antigas
TRUNCATE TABLE customers CASCADE;
TRUNCATE TABLE quotes CASCADE;
TRUNCATE TABLE quote_items CASCADE;
TRUNCATE TABLE payment_terms CASCADE;
TRUNCATE TABLE cash_entries CASCADE;

-- Restaurar dos backups
INSERT INTO customers SELECT * FROM backup_customers_20251030;
INSERT INTO quotes SELECT * FROM backup_quotes_20251030;
INSERT INTO quote_items SELECT * FROM backup_quote_items_20251030;
INSERT INTO payment_terms 
SELECT id, company_id, name, description, is_active, created_at, updated_at, hub_company_id
FROM backup_quotes_20251030 
WHERE id IN (SELECT DISTINCT payment_terms::uuid FROM backup_quotes_20251030 WHERE payment_terms IS NOT NULL);
INSERT INTO cash_entries SELECT * FROM backup_cash_entries_20251030;

-- Restaurar clientes deletados (opcional)
INSERT INTO customers 
SELECT 
  id, company_id, name, document, phone, email, address,
  street_type, street_name, number, block, lot, neighborhood,
  condominium, km, city, customer_type, hub_company_id, hub_unit_id
FROM backup_customers_deleted_20251030;
```

### Passo 5: Remover Colunas Adicionadas em Tabelas Dependentes

```sql
-- Remover colunas mod_* adicionadas
ALTER TABLE order_installments DROP COLUMN IF EXISTS mod_quote_id;
ALTER TABLE production_orders DROP COLUMN IF EXISTS mod_quote_id;
ALTER TABLE production_orders DROP COLUMN IF EXISTS mod_customer_id;
ALTER TABLE deliveries DROP COLUMN IF EXISTS mod_customer_id;
ALTER TABLE accounts_receivable DROP COLUMN IF EXISTS mod_customer_id;
```

### Passo 6: Restaurar View DRE Original

```sql
-- Restaurar view DRE para usar cash_entries (antiga)
CREATE OR REPLACE VIEW v_dre_consolidada AS
SELECT 
  ce.company_id,
  ce.date,
  EXTRACT(year FROM ce.date) AS ano,
  EXTRACT(month FROM ce.date) AS mes,
  coa.dre_classification,
  coa.dre_order,
  coa.category,
  coa.subcategory,
  coa.name AS conta_nome,
  ce.type,
  ce.status,
  SUM(ce.amount) AS valor_total
FROM cash_entries ce
LEFT JOIN chart_of_accounts coa ON ce.chart_account_id = coa.id
WHERE ce.status IN ('pago', 'efetivado')
  AND coa.dre_classification IS NOT NULL
  AND coa.dre_classification <> 'NAO_DRE'
GROUP BY ce.company_id, ce.date, ano, mes, 
  coa.dre_classification, coa.dre_order, coa.category, 
  coa.subcategory, coa.name, ce.type, ce.status;
```

### Passo 7: Reverter Código Frontend

```typescript
// Deletar arquivo helper
// rm src/lib/supabase-tables.ts

// Reverter imports e usar nomes antigos:
// - TABLES.CLIENTES → 'customers'
// - TABLES.ORCAMENTOS_PROPOSTAS → 'quotes'
// - TABLES.ORCAMENTOS_ITENS → 'quote_items'
// - TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO → 'payment_terms'
// - TABLES.FINANCEIRO_LANCAMENTOS_CAIXA → 'cash_entries'
```

---

## 📊 Verificação Pós-Rollback

Após executar rollback, valide:

```sql
-- 1. Verificar contagens
SELECT 'customers' as tabela, COUNT(*) FROM customers
UNION ALL
SELECT 'quotes', COUNT(*) FROM quotes
UNION ALL
SELECT 'quote_items', COUNT(*) FROM quote_items
UNION ALL
SELECT 'payment_terms', COUNT(*) FROM payment_terms
UNION ALL
SELECT 'cash_entries', COUNT(*) FROM cash_entries;

-- 2. Verificar integridade
SELECT 
  'Quotes órfãos' as problema,
  COUNT(*) 
FROM quotes q
LEFT JOIN customers c ON c.id = q.customer_id
WHERE c.id IS NULL;

-- 3. Verificar views
SELECT viewname, definition 
FROM pg_views 
WHERE schemaname = 'public' 
  AND viewname = 'v_dre_consolidada';
```

---

## ⏱️ Tempo Estimado de Rollback

- **Passo 1-3:** ~2 minutos
- **Passo 4:** ~5 minutos (se necessário restaurar dados)
- **Passo 5-7:** ~3 minutos
- **TOTAL:** 5-10 minutos

---

## 🆘 Suporte

Se encontrar problemas durante rollback:

1. **NÃO PROSSIGA** se houver erros
2. Consulte logs: `SELECT * FROM audit_logs WHERE created_at >= NOW() - INTERVAL '1 hour'`
3. Verifique backups: `SELECT * FROM backup_*_20251030 LIMIT 5`
4. Contate o administrador do sistema

---

## 📝 Notas Importantes

- ✅ **Backups verificados e íntegros**
- ✅ **Nenhum dado crítico perdido**
- ✅ **Tabelas antigas preservadas** (_deprecated)
- ⚠️  **215 quotes falsos permaneceram** na tabela antiga (não migrados propositalmente)
- ⚠️  **384 customers foram deletados** antes da migração (são despesas financeiras, não clientes)

---

## 🎯 Rollback Parcial

Se precisar apenas reverter uma tabela específica:

```sql
-- Exemplo: Reverter apenas clientes
DROP VIEW customers;
ALTER TABLE customers_deprecated RENAME TO customers;

-- Ou criar view apontando para antiga
CREATE VIEW mod_comercial_clientes AS SELECT * FROM customers;
```

---

**Última Atualização:** 2025-10-30 21:50 UTC  
**Versão:** 1.0


