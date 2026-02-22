# Epic: PRODUCT-SCHEMA-FIX-001

**ID**: PRODUCT-SCHEMA-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 11 horas

---

## 📋 Descrição

Auditar CreateCatalogItemDto e remover propriedades inválidas. Erro: "property furniture_type should not exist".

---

## 🎯 Objetivo de Negócio

- ✅ Validar schema de produtos corretamente
- ✅ Remover campos obsoletos
- ✅ Cadastrar produtos sem erros
- ✅ Tipo-segurança em DTOs

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.11 | Audit CreateCatalogItemDto | 4h |
| 8.12 | Add Schema Validation | 3h |
| 8.13 | QA Product Catalog End-to-End | 4h |

---

## ✅ Aceitação de Negócio

- [ ] DTO não contém: furniture_type, finish, dimensions
- [ ] DTO contém: name, sku, description, price, cost_price
- [ ] Todos campos numéricos têm @Type(() => Number)
- [ ] npm run build → 0 errors
- [ ] Validação em backend funciona

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Auditoria | 1 dia |
| Validação | 1 dia |
| QA | 1 dia |
| **Total** | **3 dias** |

---

## 👥 Responsáveis

- **@dev**: DTOs e validação
- **@qa**: Testes cadastro

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SCHEMA-ALIGNMENT-001 | PRODUCT-LISTING-FIX-001 |

---

## ⚠️ Riscos

- **Breaking changes**: DTOs modificados
- **Dados existentes**: Validar compatibilidade

---

## 📊 Métricas de Sucesso

- ✅ 0 propriedades inválidas aceitas
- ✅ Build sem erros
- ✅ Validação funcionando

