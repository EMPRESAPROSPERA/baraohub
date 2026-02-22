# Epic: FINANCE-VIEW-FIX-001

**ID**: FINANCE-VIEW-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 8 horas
**Responsável**: @data-engineer

---

## 📋 Descrição

Criar view `vw_mod_finance_transactions` que não existe. Erro: "Could not find the table 'mod_finance.vw_mod_finance_transactions'".

---

## 🎯 Objetivo de Negócio

- ✅ Zerar saldo financeiro funcionando
- ✅ Visualizar transações do sistema
- ✅ Relatórios financeiros operacional
- ✅ Auditoria de movimentações

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.4 | Create Finance View Migration | 3h |
| 8.5 | Update Prisma Schema | 2h |
| 8.6 | QA Finance Operations | 3h |

---

## ✅ Aceitação de Negócio

- [ ] View criada com todos campos necessários
- [ ] Transações aparecem corretamente
- [ ] Saldo zerado funciona
- [ ] RLS policies aplicadas
- [ ] Prisma client regenerado
- [ ] Testes passando

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| SQL Migration | 2 dias |
| Prisma Update | 1 dia |
| **Total** | **3 dias** |

---

## 👥 Responsáveis

- **@data-engineer**: SQL view
- **@dev**: Prisma schema
- **@qa**: Testes de operações

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SCHEMA-ALIGNMENT-001 | Nenhuma |

---

## ⚠️ Riscos

- **Dados financeiros sensíveis**: Validar RLS
- **Performance**: View com muitos dados
- **Integridade**: Garantir cálculos corretos

---

## 📊 Métricas de Sucesso

- ✅ View funcionando sem erros
- ✅ Transações aparecem corretamente
- ✅ Saldo zerado funciona
- ✅ RLS validada

