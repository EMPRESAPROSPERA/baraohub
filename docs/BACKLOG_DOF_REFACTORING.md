# 📋 Backlog Prioritization: Refatoração DOF (Épico 2)

**Versão**: 1.0
**Data**: 2026-02-20
**PM**: Morgan
**Status**: Pronto para Sprint Planning

---

## 🎯 Estratégia de Priorização

**Princípio**: Dependency-Driven + Risk-Mitigation

1. **Story 2.2.refactor** — FOUNDATION (P0, Sprint 1)
   - Bloqueia: 2.6, 2.7
   - Risco: Refactor arquitetural (separar componentes acoplados)
   - Benefício: Fundação para as outras 2
   - **Execução**: Semana 1-2

2. **Story 2.7** — PARALELO COM 2.2.refactor (P1, Sprint 1)
   - Pode rodar em paralelo (não depende de 2.2.refactor)
   - Risco: Médio (novo enum, audit table)
   - Benefício: Conformidade legal
   - **Execução**: Semana 1-2 (time paralelo OU mesma semana @dev)

3. **Story 2.6** — DEPENDE DE 2.2.refactor (P1, Sprint 2)
   - Bloqueada por: 2.2.refactor
   - Risco: Alto (FIFO algorithm, múltiplas tabelas)
   - Benefício: Rastreabilidade entrada ↔ saída
   - **Execução**: Semana 3-4

---

## 📊 Matriz de Decisão (MoSCoW + RICE)

### Story 2.2.refactor

| Critério | Score | Justificativa |
|----------|-------|--------------|
| **Must Have** | 10/10 | Resolve violação de SoC; bloqueia 2 histórias |
| **Reach** (Impacto) | 8/10 | Afeta operadores e admins; melhoria UX |
| **Impact** | 9/10 | Clareza arquitetural; reduz bugs |
| **Confidence** | 9/10 | Escopo claro; refactor bem-definido |
| **Effort** | 5/10 | 8 tarefas, 3-5 dias dev |
| **RICE Score** | 64 | PRIORITÁRIO |

**Decisão**: ✅ **MUST HAVE** — Sprint 1, P0

---

### Story 2.6

| Critério | Score | Justificativa |
|----------|-------|--------------|
| **Should Have** | 9/10 | Rastreabilidade; lei de compliance |
| **Reach** | 8/10 | Vendedores, operadores estoque |
| **Impact** | 9/10 | Cadeia DOF completa; legal |
| **Confidence** | 8/10 | FIFO bem documentado; testes claros |
| **Effort** | 7/10 | 13 tarefas, complexidade FIFO; 5-7 dias dev |
| **RICE Score** | 45 | IMPORTANTE |

**Decisão**: ✅ **SHOULD HAVE** — Sprint 2, P1
**Dependência**: 2.2.refactor completada

---

### Story 2.7

| Critério | Score | Justificativa |
|----------|-------|--------------|
| **Must Have** | 8/10 | Conformidade legal (fiscal aprova DOF) |
| **Reach** | 6/10 | Fiscal, admin (menos usuários) |
| **Impact** | 9/10 | Auditoria; rejeição documentada |
| **Confidence** | 8/10 | Escopo claro; workflow bem-definido |
| **Effort** | 5/10 | 11 tarefas; 3-4 dias dev |
| **RICE Score** | 54 | IMPORTANTE |

**Decisão**: ✅ **MUST HAVE** — Sprint 1 (paralelo com 2.2.refactor), P1
**Dependência**: Nenhuma (independente)

---

## 📅 Sequência Recomendada

### **Sprint 1 (Semana 1-2)** — FUNDAÇÃO + COMPLIANCE

```
┌─────────────────────────────────────────────┐
│  Sprint 1: Refactoring + Approval Workflow  │
├─────────────────────────────────────────────┤
│                                             │
│  [2.2.refactor] ✅ MUST                      │
│  └─ Separar gerenciamento vs seleção       │
│  └─ Equipe: @dev (1 dev, 3-5 dias)        │
│  └─ Bloqueador para 2.6                    │
│                                             │
│  [2.7] ✅ MUST (PARALELO)                    │
│  └─ Workflow de aprovação                  │
│  └─ Equipe: @dev (1 dev, 3-4 dias)        │
│  └─ Independente; pode rodar em paralelo   │
│                                             │
│  Outcome: DOF com governança + arquitetura  │
│           desacoplada                       │
│                                             │
└─────────────────────────────────────────────┘
```

**Timing**: 3-5 dias (sequencial: 2.2.refactor + 2.7 paralelo)

---

### **Sprint 2 (Semana 3-4)** — RASTREABILIDADE

```
┌──────────────────────────────────┐
│  Sprint 2: Saída com FIFO         │
├──────────────────────────────────┤
│                                  │
│  [2.6] ✅ SHOULD                  │
│  └─ Saída FIFO completa          │
│  └─ Equipe: @dev (1-2 devs)      │
│  └─ 5-7 dias (complexidade FIFO) │
│  └─ Depende de: 2.2.refactor ✅  │
│                                  │
│  Outcome: Rastreabilidade         │
│           entrada ↔ saída         │
│                                  │
└──────────────────────────────────┘
```

**Timing**: 5-7 dias (start após 2.2.refactor)

---

### **Sprint 3 (Semana 5-6)** — INTEGRAÇÃO + PRÓXIMA

```
┌────────────────────────────────────────────┐
│  Sprint 3: Integration + Next Epic         │
├────────────────────────────────────────────┤
│                                            │
│  Testes integrados (2.2.refactor+2.6+2.7) │
│  └─ QA coverage completa                  │
│  └─ Testes FIFO com casos extremos        │
│                                            │
│  [3.1] 🔮 FUTURE                           │
│  └─ Relatório de Rastreabilidade          │
│  └─ DOF → entrada → saída (visualização)  │
│  └─ Depende de: 2.6 ✅                     │
│                                            │
│  [3.2] 🔮 FUTURE                           │
│  └─ Exportação para órgão fiscal           │
│                                            │
└────────────────────────────────────────────┘
```

---

## 🎓 Alocação de Recursos

| Role | Sprint 1 | Sprint 2 | Sprint 3 |
|------|----------|----------|----------|
| **@dev (Dex)** | 2.2.refactor + 2.7 | 2.6 | Integração + QA |
| **@qa (QA)** | Review AC | Teste FIFO | Teste integrado |
| **@pm (Morgan)** | Monitoring | Monitoring | Planejamento 3.x |
| **@architect (Aria)** | Design review | Suporte FIFO | Próx. epic |

**Estimativa**: 3 sprints = 6 semanas

---

## ✅ Critérios de Entrada (Definition of Ready)

Antes de iniciar Sprint 1:

- [ ] Stories lidas e compreendidas pelo time
- [ ] AC validadas por @po (Pax)
- [ ] Recursos @dev alocados
- [ ] Ambiente dev/staging preparado
- [ ] Banco de dados: migrations prontas (para 2.7)
- [ ] CodeRabbit configurado para review

---

## 🚀 Critérios de Saída (Definition of Done)

Após cada sprint:

- [ ] AC 100% implementadas
- [ ] `npm run lint` — zero erros
- [ ] `npm run typecheck` — zero erros
- [ ] Testes manuais — passou
- [ ] CodeRabbit review — APPROVED
- [ ] File List preenchido
- [ ] Documentação atualizada

---

## 🎯 Métricas de Sucesso

| Métrica | Sprint 1 | Sprint 2 | Sprint 3 |
|---------|----------|----------|----------|
| **Stories Completadas** | 2/2 | 1/1 | 3/3 (integr.) |
| **AC Pass Rate** | 100% | 100% | 100% |
| **Code Coverage** | >80% | >85% | >90% |
| **Bugs Found** | <3 | <2 | 0 |
| **Performance** | ✅ | ✅ | ✅ |

---

## 📢 Comunicação com Stakeholders

### **Sprint 1 Kickoff**
- [ ] Apresentação ao time (usando PRESENTATION.md)
- [ ] Clarificar motivo (SoC, rastreabilidade, conformidade)
- [ ] Risco: refactor pode quebrar fluxos existentes → mitigado com testes

### **Sprint 1 Closure**
- [ ] Demonstrar 2.2.refactor (novo fluxo separado)
- [ ] Demonstrar 2.7 (aprovação fiscal)

### **Sprint 2 Kickoff**
- [ ] Apresentar 2.6 (FIFO)
- [ ] Demo: alocação automática vs manual

---

## 🔄 Dependência Graph (Visual)

```
                ┌─ [2.2.refactor] ─┐
                │   MUST HAVE      │ (P0)
                │   P0, Sprint 1   │
                │   (3-5 dias)     │
                └────────┬─────────┘
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
         [2.6] ✅              [2.7] ✅
      SHOULD HAVE          MUST HAVE
      P1, Sprint 2        P1, Sprint 1
      (5-7 dias)          (3-4 dias)
      depende de          paralelo com
      2.2.refactor        2.2.refactor
              │
              ▼
         [3.1] 🔮
      Relatório completo
      Sprint 3+
```

---

## 💡 Notas Estratégicas

### Por que essa sequência?

1. **2.2.refactor primeiro**: Fundação arquitetural; sem ela, 2.6 não faz sentido
2. **2.7 em paralelo**: Independente; aproveita time para acelerar
3. **2.6 depois**: Depende de 2.2.refactor; não pode antes

### Por que esses prazos?

- **2.2.refactor (3-5 dias)**: Refactor puro; 8 tarefas, 3-4 componentes
- **2.7 (3-4 dias)**: Novo fluxo; 11 tarefas, mas straightforward
- **2.6 (5-7 dias)**: Lógica FIFO é complexa; 13 tarefas; testes edge case

### Risco Mitigação

| Risco | Mitigation |
|------|------------|
| Refactor quebrando entrada | Testes manuais pré-sprint; feature flag ready |
| FIFO logic bugs | Unit tests + manual testes com múltiplos DOFs |
| Fiscal não usa aprovação | Treinamento; permissões obrigam aprovação |

---

## 📊 Relatório de Status (Template)

Preencher ao fim de cada sprint:

```markdown
## Sprint [N] Closure Report

**Stories Completadas**: [list]
**AC Pass Rate**: [X%]
**Bugs Found/Fixed**: [N]
**Performance Impact**: [+/- CPU, mem, DB]
**Blocking Issues**: [list or "none"]
**Próximo Sprint**: [list]
```

---

## 🎬 Próximos Passos

1. ✅ **Revisão PM**: Morgan (você) — COMPLETA
2. ⏳ **Aprovação PO**: @po (Pax) — aguardando
3. ⏳ **Aprovação Arquiteto**: @architect (Aria) — aguardando
4. ⏳ **Sprint Planning**: Agendar com @dev
5. ⏳ **Kick-off**: Apresentação ao time

---

**Pronto para: Sprint Planning & Team Alignment**

— Morgan, estrategizando para sucesso 📊
