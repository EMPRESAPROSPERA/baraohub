# Epic: INVENTORY-HIERARCHY-VIEWS-FIX-001

**ID**: INVENTORY-HIERARCHY-VIEWS-FIX-001
**Phase**: 4
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 15 horas

---

## 📋 Descrição

Criar views hierárquicas de estoque por bitola e comprimentos. Erro: "Detalhamento de Estoque por Bitola".

---

## 🎯 Objetivo de Negócio

- ✅ Hierarquia: produto → comprimentos → bitolas
- ✅ Views recursivas
- ✅ Frontend tree view
- ✅ Filtros por tipo

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.50 | Audit Schema | 4h |
| 8.51 | Implement Endpoints | 4h |
| 8.52 | Frontend Tree View | 5h |
| 8.53 | QA Hierarchy | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Views hierárquicas criadas
- [ ] Endpoints retornam estrutura correta
- [ ] Frontend mostra tree
- [ ] Filtros funcionam
- [ ] Performance aceitável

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

- **@data-engineer**: Views
- **@dev**: API + Frontend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| INVENTORY-MOVEMENTS-FIX-001 | Nenhuma |

---

## ⚠️ Riscos

- **Performance**: Recursão em grandes datasets
- **Complexity**: SQL recursivo difícil

---

## 📊 Métricas de Sucesso

- ✅ Hierarquia funciona
- ✅ Frontend renderiza
- ✅ Filtros ativos

