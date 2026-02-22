# Epic: SUPPLIERS-INTEGRATION-FIX-001

**ID**: SUPPLIERS-INTEGRATION-FIX-001
**Phase**: 4
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 16 horas

---

## 📋 Descrição

Integrar fornecedores com estoque. Erro: "Fornecedores não está ligado ao estoque".

---

## 🎯 Objetivo de Negócio

- ✅ Fornecedores vinculados a materiais
- ✅ Rastreamento de origem
- ✅ Pedidos de compra
- ✅ Integração end-to-end

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.58 | Audit Relations | 4h |
| 8.59 | CRUD Suppliers | 5h |
| 8.60 | Integration | 5h |
| 8.61 | QA End-to-End | 2h |

---

## ✅ Aceitação de Negócio

- [ ] Fornecedores CRUD
- [ ] Vinculação com materiais
- [ ] Histórico de compras
- [ ] Rastreamento de origem
- [ ] RLS validada

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Backend | 2 dias |
| Frontend | 1 dia |
| QA | 1 dia |
| **Total** | **4 dias** |

---

## 👥 Responsáveis

- **@dev**: Backend + Frontend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| MATERIALS-MANAGEMENT-FIX-001 | Nenhuma |

---

## ⚠️ Riscos

- **FK constraints**: Múltiplas relações
- **Integridade**: Dados históricos

---

## 📊 Métricas de Sucesso

- ✅ Fornecedores integrados
- ✅ Vinculação funciona
- ✅ Rastreamento ativo

