# Epic: SALES-MIGRATION-001

**ID**: SALES-MIGRATION-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 8 horas
**Responsável**: @dev

---

## 📋 Descrição

Migrar todas as queries de vendas/orçamentos para usar `hub_company_id` ao invés de `company_id`. Corrigir erro: "column company_id does not exist".

---

## 🎯 Objetivo de Negócio

- ✅ Permitir visualizar produtos em orçamentos
- ✅ Atualizar status de orçamento sem erro
- ✅ Garantir isolamento de dados entre empresas
- ✅ SQL views funcionando corretamente

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.1 | Audit Sales Queries | 3h |
| 8.2 | Update SQL Views | 3h |
| 8.3 | QA End-to-End Sales | 2h |

---

## ✅ Aceitação de Negócio

- [ ] Todas queries usam `hub_company_id`
- [ ] Produtos aparecem em orçamentos
- [ ] Status atualiza sem erro
- [ ] Dados isolados por empresa
- [ ] SQL views funcionando
- [ ] npm run build → 0 errors

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Implementação | 2 dias |
| QA | 1 dia |
| **Total** | **3 dias** |

---

## 👥 Responsáveis

- **@dev**: Queries e views
- **@data-engineer**: SQL migrations
- **@qa**: Testes end-to-end

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SCHEMA-ALIGNMENT-001 | SALES-DELETE-FIX-001, QUOTE-INITIALIZATION-FIX-001 |

---

## ⚠️ Riscos

- **Dados órfãos**: Verificar integridade após migração
- **Performance**: Adicionar índices em `hub_company_id`
- **Queries complexas**: Testar todas variações

---

## 📊 Métricas de Sucesso

- ✅ 100% queries migradas
- ✅ 0 erros ao listar/atualizar orçamentos
- ✅ Isolamento de dados validado
- ✅ Performance < 1s em queries

