# Epic: SALES-DELETE-FIX-001

**ID**: SALES-DELETE-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 14 horas

---

## 📋 Descrição

Implementar cascade delete em propostas. Hard delete funcionando.

---

## 🎯 Objetivo de Negócio

- ✅ Hard delete funciona
- ✅ Cascade delete automático
- ✅ Dados órfãos evitados
- ✅ Soft delete audit trail

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.42 | Audit Schema | 4h |
| 8.43 | Implement Cascade | 4h |
| 8.44 | Frontend Delete | 3h |
| 8.45 | QA End-to-End | 3h |

---

## ✅ Aceitação de Negócio

- [ ] DELETE funciona
- [ ] Items deletados (cascade)
- [ ] Payments deletados
- [ ] 204 No Content retornado
- [ ] Soft delete implementado

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Backend | 1 dia |
| Frontend | 1 dia |
| QA | 1 dia |
| **Total** | **3 dias** |

---

## 👥 Responsáveis

- **@data-engineer**: Migrations
- **@dev**: Backend + Frontend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SALES-MIGRATION-001 | Nenhuma |

---

## ⚠️ Riscos

- **Dados órfãos**: Audit antes deletar
- **Reversos**: Transações abertas

---

## 📊 Métricas de Sucesso

- ✅ DELETE funciona
- ✅ Cascade automático
- ✅ Dados íntegros

