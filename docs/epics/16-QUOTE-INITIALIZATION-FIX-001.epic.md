# Epic: QUOTE-INITIALIZATION-FIX-001

**ID**: QUOTE-INITIALIZATION-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 7 horas

---

## 📋 Descrição

Criar templates de orçamento e validação de status flow. Erro: "Orçamento não iniciado corretamente".

---

## 🎯 Objetivo de Negócio

- ✅ Templates funcionando (PADRAO, EXPRESS, PROJETO, REVENDA)
- ✅ Inicialização correta
- ✅ Status flow validado
- ✅ Regras de transição

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.66 | Templates & Validation | 4h |
| 8.67 | QA Status Flow | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Templates criados (4 tipos)
- [ ] Status flow: DRAFT → SENT → ACCEPTED → COMPLETED
- [ ] Validações por status
- [ ] Datas registradas (sent_at, accepted_at, etc)

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Implementação | 1 dia |
| QA | 1 dia |
| **Total** | **2 dias** |

---

## 👥 Responsáveis

- **@dev**: Templates + validation
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SALES-MIGRATION-001 | Nenhuma |

---

## ⚠️ Riscos

- **Status inválidos**: Validar transições
- **Datas**: Timezone awareness

---

## 📊 Métricas de Sucesso

- ✅ Templates funcionam
- ✅ Status flow correto
- ✅ Validações ativas

