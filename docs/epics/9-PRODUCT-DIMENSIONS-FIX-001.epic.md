# Epic: PRODUCT-DIMENSIONS-FIX-001

**ID**: PRODUCT-DIMENSIONS-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 14 horas

---

## 📋 Descrição

Debugar e corrigir sistema de dimensões: material base, unidades, edit view. Erro: "FK constraint" ao deletar unidades.

---

## 🎯 Objetivo de Negócio

- ✅ Material base selecionável
- ✅ Unidades gerenciáveis
- ✅ Editar produtos sem erros
- ✅ FK constraints respeitadas

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.26 | Fix Material Type | 4h |
| 8.27 | Manage Units | 4h |
| 8.28 | Test Dimensions | 4h |
| 8.29 | Fix Edit View | 4h |

---

## ✅ Aceitação de Negócio

- [ ] Material type: LUMBER, FURNITURE
- [ ] Unidades com validação FK
- [ ] Delete com validação
- [ ] Edit products funciona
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

- **@dev**: Material type + edit
- **@data-engineer**: Units management
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| PRODUCT-SCHEMA-FIX-001 | PRODUCT-LISTING-FIX-001 |

---

## ⚠️ Riscos

- **FK constraints**: Validar antes deletar
- **Performance**: Índices em material_type

---

## 📊 Métricas de Sucesso

- ✅ Material types validados
- ✅ Delete units funciona
- ✅ Edit sem erros

