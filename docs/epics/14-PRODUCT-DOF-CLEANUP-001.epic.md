# Epic: PRODUCT-DOF-CLEANUP-001

**ID**: PRODUCT-DOF-CLEANUP-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 3 horas

---

## 📋 Descrição

Remover campo DOF do cadastro de móveis. DOF deve estar em NF/transações, não em catalog_items.

---

## 🎯 Objetivo de Negócio

- ✅ DOF removido corretamente
- ✅ Schema limpo
- ✅ Sem dados órfãos

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.62 | Remove DOF | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Coluna DOF removida
- [ ] DTO atualizado
- [ ] npm run build → 0 errors
- [ ] Prisma atualizado

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Implementação | 1 dia |
| **Total** | **1 dia** |

---

## 👥 Responsáveis

- **@data-engineer**: Migration
- **@dev**: DTOs

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SCHEMA-ALIGNMENT-001 | Nenhuma |

---

## ⚠️ Riscos

- **Dados existentes**: Backup antes
- **Breaking changes**: DTO removido

---

## 📊 Métricas de Sucesso

- ✅ DOF removido
- ✅ Build sem erros

