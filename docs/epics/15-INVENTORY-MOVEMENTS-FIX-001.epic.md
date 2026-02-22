# Epic: INVENTORY-MOVEMENTS-FIX-001

**ID**: INVENTORY-MOVEMENTS-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 12 horas

---

## 📋 Descrição

Implementar movimentações de estoque com validação de saldo. Entrada, saída, ajuste, devolução.

---

## 🎯 Objetivo de Negócio

- ✅ Movimentações registradas
- ✅ Saldo calculado corretamente
- ✅ SAIDA validada (suficiente estoque)
- ✅ Reversão funciona

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.63 | Audit Schema | 4h |
| 8.64 | CRUD Backend | 5h |
| 8.65 | QA End-to-End | 3h |

---

## ✅ Aceitação de Negócio

- [ ] ENTRADA, SAIDA, AJUSTE, DEVOLUCAO
- [ ] Saldo calculado corretamente
- [ ] SAIDA rejeita se insuficiente
- [ ] Reversão funciona
- [ ] Auditoria completa

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Backend | 1 dia |
| QA | 1 dia |
| **Total** | **2 dias** |

---

## 👥 Responsáveis

- **@dev**: Backend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| PRODUCT-LISTING-FIX-001 | INVENTORY-HIERARCHY-VIEWS-FIX-001 |

---

## ⚠️ Riscos

- **Saldo negativo**: Prevenir SAIDA inválida
- **Auditoria**: Registrar todas movimentações

---

## 📊 Métricas de Sucesso

- ✅ Movimentos salvos corretamente
- ✅ Saldo atualizado
- ✅ Validação funciona

