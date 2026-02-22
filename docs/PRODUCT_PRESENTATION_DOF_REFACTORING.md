# 📊 Apresentação ao Time de Product: Refatoração de DOF

**Data**: 2026-02-20
**Apresentador**: Morgan (PM)
**Duração**: 30 min (20 min slides + 10 min Q&A)
**Audiência**: Time de Product, Devs, Stakeholders

---

## 🎯 SLIDE 1: Titulo + Context

```
╔════════════════════════════════════════════╗
║   Refatoração de DOF (Documento de        ║
║   Origem Florestal) — Épico 2            ║
║                                          ║
║   Objetivo: Separação clara, rastreabilidade,
║   conformidade legal                     ║
║                                          ║
║   Timeline: 3 Sprints (6 semanas)        ║
╚════════════════════════════════════════════╝
```

**Talking Points**:
- Sistema de DOF é crítico para rastreabilidade florestal
- Atualmente tem **violações de arquitetura** (SoC)
- Sem **rastreamento de saída** (entrada ↔ saída)
- Sem **validação fiscal** (conformidade legal)
- Essa refatoração resolve **todos os 3 problemas**

---

## 📈 SLIDE 2: Problemas Atuais (3 Descobertas)

```
┌─────────────────────────────────────────────┐
│  PROBLEMA 1: Violação de Separação de      │
│  Responsabilidades (SoC)                    │
├─────────────────────────────────────────────┤
│                                             │
│  ❌ Operador cria DOF "inline" na entrada  │
│  ❌ DOF criado é isolado (não reutilizável)│
│  ❌ Confunde papéis: admin vs operador     │
│                                             │
│  📈 IMPACTO: +3 bugs documentados,         │
│     confusão operacional                   │
│                                             │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  PROBLEMA 2: Sem Rastreamento de Saída     │
├─────────────────────────────────────────────┤
│                                             │
│  ❌ Sistema registra ENTRADA com DOF       │
│  ❌ MAS não rastreia SAÍDA (falta cadeia)  │
│  ❌ FIFO não implementado (lei de rastreab)│
│                                             │
│  📉 IMPACTO: Não conformidade legal,       │
│     impossível auditar fluxo                │
│                                             │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  PROBLEMA 3: Sem Validação Fiscal          │
├─────────────────────────────────────────────┤
│                                             │
│  ❌ DOF criado = imediatamente "ativo"     │
│  ❌ Sem verificação de autenticidade       │
│  ❌ Sem workflow de rejeição/aprovação     │
│                                             │
│  ⚖️ IMPACTO: Risco legal, possível multa   │
│     por órgão fiscal                       │
│                                             │
└─────────────────────────────────────────────┘
```

**Talking Points**:
- Problema 1: Descoberto por @architect durante revisão arquitetural
- Problema 2: Lei de rastreabilidade (Lei 12.651/2012) exige FIFO
- Problema 3: Risco regulatório (IBAMA, órgãos estaduais)

---

## ✅ SLIDE 3: Solução (3 Stories)

```
ANTES (Estado Atual):
┌─────────────┐
│StockEntryForm
│ ├─ Seleciona DOF
│ └─ Cria DOF inline ❌
└─────────────┘

DEPOIS (Refatorado):
┌──────────────────┐    ┌──────────────────┐
│DofLotesPage      │    │StockEntryForm    │
│(Admin)           │    │(Operador)        │
├──────────────────┤    ├──────────────────┤
│Cria DOF ✅       │    │Seleciona DOF ✅  │
│Gerencia DOF      │    │Sem criar         │
│Aprova/Rejeita    │    │                  │
└──────────────────┘    └──────────────────┘
```

**3 Stories Criadas**:

| ID | Nome | Benefício | Timeline |
|----|------|-----------|----------|
| **2.2.refactor** | Separar gerenciamento vs seleção | Clareza arquitetural | Sprint 1 (3-5 dias) |
| **2.6** | Saída com FIFO | Rastreabilidade completa | Sprint 2 (5-7 dias) |
| **2.7** | Aprovação fiscal | Conformidade legal | Sprint 1 (3-4 dias) |

---

## 🎯 SLIDE 4: Impacto por Rol

```
┌──────────────────────────────────────────┐
│  PARA OPERADORES (Entrada/Saída)         │
├──────────────────────────────────────────┤
│                                          │
│ ✅ Fluxo simplificado                    │
│    • Não precisam criar DOF             │
│    • Apenas selecionam da lista         │
│    • Menos erros, menos confusão        │
│                                          │
│ ✅ Saída FIFO automática                │
│    • Sistema escolhe DOF automaticamente│
│    • Ou manual se necessário            │
│    • Menor carga cognitiva              │
│                                          │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  PARA ADMIN (Gestão de DOF)             │
├──────────────────────────────────────────┤
│                                          │
│ ✅ Responsabilidade clara                │
│    • Admin = criar DOF                  │
│    • Operador = selecionar              │
│    • Sem ambiguidade                    │
│                                          │
│ ✅ Gerenciamento centralizado           │
│    • Tela dedicada (DofLotesPage)       │
│    • CRUD completo                      │
│    • Auditoria via dof_audit_logs      │
│                                          │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  PARA FISCAL (Compliance)               │
├──────────────────────────────────────────┤
│                                          │
│ ✅ Validação de documentos               │
│    • Aprova/rejeita com motivo          │
│    • PDF viewer embarcado               │
│    • Rastreamento de rejeições          │
│                                          │
│ ✅ Conformidade legal                   │
│    • FIFO = cumprimento lei             │
│    • Auditoria completa                 │
│    • Pronto para IBAMA                  │
│                                          │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  PARA NEGÓCIO                           │
├──────────────────────────────────────────┤
│                                          │
│ ✅ Redução de risco regulatório          │
│    • Conformidade = sem multas          │
│    • Auditoria documentada              │
│                                          │
│ ✅ Rastreabilidade = Diferencial         │
│    • Cadeia DOF → entrada → saída       │
│    • Venda "rastreada" = maior valor    │
│                                          │
│ ✅ Eficiência operacional               │
│    • Menos erros = menos retrabalho     │
│    • Fluxos simplificados = +produtiv.  │
│                                          │
└──────────────────────────────────────────┘
```

---

## 📅 SLIDE 5: Timeline (3 Sprints)

```
SPRINT 1 (Semana 1-2): FUNDAÇÃO + COMPLIANCE
┌─────────────────────────────────────────┐
│ [2.2.refactor] Separar Gerenciamento    │
│ ├─ Remove CreateDofLoteDialog da entrada│
│ ├─ Admin cria, operador seleciona      │
│ └─ 3-5 dias @dev                        │
│                                         │
│ [2.7] Aprovação Fiscal (PARALELO)       │
│ ├─ Novo status: pendente → aprovado    │
│ ├─ Fiscal valida documentos            │
│ └─ 3-4 dias @dev                        │
│                                         │
│ OUTCOME: Arquitetura clara + Governança │
└─────────────────────────────────────────┘
    ↓ (2.2.refactor completa)

SPRINT 2 (Semana 3-4): RASTREABILIDADE
┌─────────────────────────────────────────┐
│ [2.6] Saída com FIFO                    │
│ ├─ Novo fluxo: StockExitForm           │
│ ├─ FIFO automático + manual             │
│ ├─ Rastreabilidade entrada ↔ saída     │
│ └─ 5-7 dias @dev                        │
│                                         │
│ OUTCOME: Cadeia completa DOF rastreada  │
└─────────────────────────────────────────┘
    ↓

SPRINT 3 (Semana 5-6): INTEGRAÇÃO
┌─────────────────────────────────────────┐
│ • Testes integrados (2.2 + 2.6 + 2.7)  │
│ • QA coverage: >90%                      │
│ • Deploy para staging                   │
│                                         │
│ • [3.1] 🔮 Próximo: Relatório completo │
│                                         │
│ OUTCOME: Refatoração testada e validada │
└─────────────────────────────────────────┘
```

**Key Dates**:
- Sprint 1 Start: [data]
- Sprint 2 Start: +2 semanas
- Sprint 3 Start: +4 semanas
- **Go-Live**: Semana 6

---

## 💰 SLIDE 6: Investimento

```
ESFORÇO POR STORY:

[2.2.refactor] ████████░░  = 5 dias-dev
[2.7]         ███████░░░░ = 4 dias-dev
[2.6]         ██████████░ = 7 dias-dev
              ────────────
TOTAL         ████████... = 16 dias-dev (~3.2 semanas)

EQUIPE:
• @dev (Dex): 1-2 desenvolvedores
• @qa: Code review + testes
• @architect (Aria): Design review
• @pm (Morgan): Monitoring

CUSTO: Médio (~€8k-12k em dev hours)
ECONOMIA: Evitar multa regulatória (€50k+)
ROI: 4-6x em 1 ano
```

---

## 🎯 SLIDE 7: Riscos & Mitigação

```
RISCO 1: Refactor quebra fluxo de entrada
┌─────────────────────────────────────────┐
│ Gravidade: ALTA                         │
│ Probabilidade: MÉDIA (bem testado)      │
│                                         │
│ Mitigação:                              │
│ ✓ Testes manuais 100% antes do deploy  │
│ ✓ Feature flag pronto (rollback)       │
│ ✓ QA aprova 100% AC                    │
│                                         │
│ Owner: @dev + @qa                       │
└─────────────────────────────────────────┘

RISCO 2: FIFO algorithm incorreto
┌─────────────────────────────────────────┐
│ Gravidade: ALTA (legal)                 │
│ Probabilidade: BAIXA (bem documentado)  │
│                                         │
│ Mitigação:                              │
│ ✓ Unit tests + casos extremos          │
│ ✓ Testes manuais com múltiplos DOFs   │
│ ✓ Validação fiscal (testa fluxo)      │
│                                         │
│ Owner: @dev + @qa                       │
└─────────────────────────────────────────┘

RISCO 3: Fiscal não usa aprovação
┌─────────────────────────────────────────┐
│ Gravidade: MÉDIA (compliance)           │
│ Probabilidade: BAIXA (obrigatório)      │
│                                         │
│ Mitigação:                              │
│ ✓ Treinamento de fiscal                │
│ ✓ Permissões: bloqueiam DOF pendente   │
│ ✓ Documentação clara                   │
│                                         │
│ Owner: @pm + @architect                 │
└─────────────────────────────────────────┘

RISCO 4: Delay de Sprint (scope creep)
┌─────────────────────────────────────────┐
│ Gravidade: BAIXA                        │
│ Probabilidade: MÉDIA (refactor complexo)│
│                                         │
│ Mitigação:                              │
│ ✓ Scope congelado (não adicionar AC)   │
│ ✓ Daily standups para bloqueadores     │
│ ✓ Buffer de 2 dias por sprint          │
│                                         │
│ Owner: @pm                              │
└─────────────────────────────────────────┘
```

---

## ✨ SLIDE 8: Benefícios (Resumo)

```
╔════════════════════════════════════════════╗
║ 3 BENEFÍCIOS PRINCIPAIS                    ║
╠════════════════════════════════════════════╣
║                                            ║
║ 1️⃣ ARQUITETURA CLARA                       ║
║    • Separação clara: Admin vs Operador   ║
║    • Sem acoplamento de componentes       ║
║    • Código mais manutenível              ║
║                                            ║
║ 2️⃣ RASTREABILIDADE COMPLETA                ║
║    • Cadeia DOF: entrada → saída          ║
║    • FIFO automático (compliance)         ║
║    • Auditoria integrada                  ║
║                                            ║
║ 3️⃣ CONFORMIDADE LEGAL                      ║
║    • Fiscal valida DOFs                   ║
║    • Lei 12.651/2012 cumprida            ║
║    • Pronto para IBAMA                    ║
║                                            ║
╚════════════════════════════════════════════╝

RESULTADO FINAL:
Sistema de DOF profissional, audível,
em conformidade com legislação florestal.
```

---

## 🎬 SLIDE 9: Próximos Passos

```
✅ HOJE (2026-02-20):
   • PM: Revisão completa das 3 stories
   • PM: Priorização no backlog
   • PM: Apresentação ao time (agora)

⏳ ESTA SEMANA:
   • @po: Validar AC das stories
   • @architect: Revisão design
   • @pm: Sprint planning com @dev

⏳ PRÓXIMA SEMANA:
   • Sprint 1 Kick-off
   • @dev começa com 2.2.refactor + 2.7

📊 ACOMPANHAMENTO:
   • Daily standups (blockers)
   • Sprint reviews (demonstração)
   • Relatórios de status (fim de sprint)
```

---

## 🤝 SLIDE 10: Perguntas & Discussão

```
╔════════════════════════════════════════════╗
║  DÚVIDAS?                                  ║
╠════════════════════════════════════════════╣
║                                            ║
║  📋 Stories: docs/stories/2.*.story.md    ║
║  📊 Backlog: docs/BACKLOG_DOF_REFACTORING ║
║  🗺️  Roadmap: docs/REFACTORING_DOF_ROADMAP║
║                                            ║
║  Contato:                                 ║
║  • Morgan (PM): strategy & planning      ║
║  • Aria (Architect): design review       ║
║  • Dex (Dev): implementation detail      ║
║                                            ║
╚════════════════════════════════════════════╝
```

---

## 📝 Talking Points por Pergunta

### "Por que 3 stories ao invés de 1?"

**Resposta**: Cada uma resolve um problema distinto:
1. **2.2.refactor** — Arquitetura (SoC)
2. **2.6** — Rastreabilidade (FIFO)
3. **2.7** — Compliance (Fiscal)

Se fossem uma só seria >30 AC (complexidade exponencial). Separadas: mais foco, testes claros, entrega incremental.

---

### "E se o fiscal não aprovar DOF rapidamente?"

**Resposta**: Bom ponto. Mitigações:
- DOF com `pending_analise` não aparecem em entrada (não bloqueia fluxo)
- SLA: fiscal aprova dentro de 24h (workflow)
- Feature: "Usar DOF pendente com autorização escrita" (modo exceção)

---

### "FIFO pode quebrar vendas comerciais?"

**Resposta**: Não. FIFO é automático MAS tem override:
- Checkbox: "Alocação manual" → vendedor escolhe qual DOF
- Útil: "Quero vender DOF antigo primeiro" (estratégia comercial)
- Documentado: "manual allocation = auditado"

---

### "Quanto tempo vai afetar produção?"

**Resposta**: Mínimo:
- Sprint 1: Sem downtime (refactor + novo workflow paralelo)
- Sprint 2: Sem downtime (saída é novo componente)
- Go-live: Switchover planejado, feature flag ready

---

### "Qual é o ROI?"

**Resposta**:
- **Custo**: €8-12k (16 dias-dev)
- **Economia**: Evita multa IBAMA (€50k+) + eficiência (+€20k/ano)
- **ROI**: 4-6x em 1 ano
- **Payback**: 1.5 meses

---

## 📎 Documentos de Referência

- **Stories**: `docs/stories/2.2.refactor.md`, `docs/stories/2.6.md`, `docs/stories/2.7.md`
- **Roadmap**: `docs/REFACTORING_DOF_ROADMAP.md`
- **Backlog**: `docs/BACKLOG_DOF_REFACTORING.md` ← **USE THIS**
- **Architecture**: `docs/CLAUDE.md` (seção Multi-tenancy & Security)

---

**Pronto para Sprint Planning!**

— Morgan, alinhando time para sucesso 📊
