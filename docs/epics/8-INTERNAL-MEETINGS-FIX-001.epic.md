# Epic: INTERNAL-MEETINGS-FIX-001

**ID**: INTERNAL-MEETINGS-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 15 horas

---

## 📋 Descrição

Implementar seleção de participantes em reuniões. Limpar dados persistentes em atas e planos 5W2H. Adicionar botão delete.

---

## 🎯 Objetivo de Negócio

- ✅ Participantes selecionáveis
- ✅ Atas e planos sem dados fake
- ✅ Delete funcionando
- ✅ Dados íntegros

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.22 | Audit DTO | 3h |
| 8.23 | Implement Participants | 4h |
| 8.24 | Cleanup Data | 4h |
| 8.25 | QA End-to-End | 4h |

---

## ✅ Aceitação de Negócio

- [ ] Participantes selecionáveis
- [ ] Dados persistentes deletados
- [ ] DELETE endpoint funciona
- [ ] Cascade delete implementado
- [ ] RLS validada

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Auditoria | 1 dia |
| Implementação | 2 dias |
| Cleanup | 1 dia |
| QA | 1 dia |
| **Total** | **5 dias** |

---

## 👥 Responsáveis

- **@dev**: Implementação
- **@data-engineer**: Cleanup
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SCHEMA-ALIGNMENT-001 | Nenhuma |

---

## ⚠️ Riscos

- **Dados órfãos**: Verificar integridade
- **Cascade delete**: Testar referências

---

## 📊 Métricas de Sucesso

- ✅ Participantes salvos
- ✅ Dados fake deletados
- ✅ Delete funciona

