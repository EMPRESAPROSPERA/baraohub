# Epic: PRODUCT-LISTING-FIX-001

**ID**: PRODUCT-LISTING-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 18 horas

---

## 📋 Descrição

Implementar listagem de produtos com paginação, filtros, busca. Criar detalhe e edição de produtos.

---

## 🎯 Objetivo de Negócio

- ✅ Produtos listáveis
- ✅ Filtros/busca funcionando
- ✅ Editar sem perder dados
- ✅ UX intuitivo

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.30 | List API | 4h |
| 8.31 | Frontend Integration | 6h |
| 8.32 | Detail & Edit | 6h |
| 8.33 | QA End-to-End | 4h |

---

## ✅ Aceitação de Negócio

- [ ] GET /catalog com paginação
- [ ] Filtros: categoria, status, sku
- [ ] Busca funciona
- [ ] Detail page mostra dados
- [ ] Edit form funciona
- [ ] RLS validada

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Backend | 1 dia |
| Frontend | 2 dias |
| QA | 1 dia |
| **Total** | **4 dias** |

---

## 👥 Responsáveis

- **@dev**: API + Frontend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| PRODUCT-DIMENSIONS-FIX-001 | MATERIALS-MANAGEMENT-FIX-001 |

---

## ⚠️ Riscos

- **Performance**: Paginação em grandes datasets
- **UX**: Responsividade em mobile

---

## 📊 Métricas de Sucesso

- ✅ Listagem funciona
- ✅ Filtros ativos
- ✅ Edit sem erro

