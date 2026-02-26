# Auditoria: Epic 8 & 10 — Análise de Duplicação

**Data**: 2026-02-26
**Executor**: Claude Code
**Versão do Backend**: v0.0.36 (rodando em produção)

---

## 🔴 **ACHADO CRÍTICO: Epic 10 é Duplicação de Epic 8**

### Duplicação Confirmada
```
Epic 10 (10 stories) = Cópia Exata de Epic 8.43-8.52

10.1  = 8.43: RLS & Prisma Critical Fixes [STORY-001]
10.2  = 8.44: Foreign Key Index Optimization [STORY-002]
10.3  = 8.45: RLS Audit Framework Implementation [STORY-003]
10.4  = 8.46: Query Optimization & N+1 Fixes [STORY-004]
10.5  = 8.47: Design Tokens Implementation [STORY-005]
10.6  = 8.48: UnifiedClientDetailsModal Consolidation [STORY-006]
10.7  = 8.49: Modal State Management Hooks [STORY-007]
10.8  = 8.50: Component Consolidations Phase 2 (Form/Table/Filter) [STORY-008]
10.9  = 8.51: Colors Migration & Final Consolidations [STORY-009]
10.10 = 8.52: Validation, Testing & Production Deployment [STORY-010]
```

**Impacto**: Confusão de roadmap, risco de duplicate work

---

## 📊 **Epic 8 Status Consolidado (70 Stories)**

### Por Grupo Temático

#### **GRUPO 1: Orçamento & Finanças (6 stories)**
```
8.1  — Verificar queries orçamento company_id       | Ready for Review
8.2  — Corrigir views orçamento hub_company_id     | Ready ✅
8.3  — E2E orçamento                               | Ready
8.4  — Migration view transações financeiras       | Ready ✅
8.5  — Update Prisma schema view financeira        | Ready
8.6  — E2E operações financeiras                   | Ready

Status: 2 Ready ✅, 4 Ready (standard)
Prioridade: 🟡 Média (depend de Epic 7)
```

#### **GRUPO 2: IA & Marketing (4 stories)**
```
8.7  — Backend strategy IA marketing               | Done ✅
8.8  — Refactor marketing strategy Edge Func       | Done ✅
8.9  — CampaignAnalysisService                     | Done ✅
8.10 — E2E marketing com E2E tests                 | Done ✅

Status: 4/4 Done ✅ 100%
Prioridade: 🟢 Completo
```

#### **GRUPO 3: Catálogo & Produtos (11 stories)**
```
8.11 — Audit CreateCatalogItemDto                 | Ready ✅
8.12 — Validate schema produto                    | Ready
8.13 — E2E cadastro produto com validação         | Done ✅
8.14 — Debug Edge Function criação usuários RH    | Ready
8.15 — Implement Edge Function usuários           | Done ✅
8.16 — Integrar Edge Function backend             | Done ✅
8.17 — E2E criação usuários RH                    | Done ✅ (@po validated)
8.18 — Audit CreateUserProfileDto                 | Done ✅ (@po validated)
8.19 — Integrar criação perfil com candidato      | Ready
8.20 — E2E cadastro candidato com perfil          | Ready
8.21 — Criar perfil funcionário ao cadastrar      | Ready

Status: 5 Done ✅, 6 Ready
Prioridade: 🟡 Média
```

#### **GRUPO 4: Reuniões & Planejamento (5 stories)**
```
8.22 — Audit CreateMeetingDto                     | Ready
8.23 — Implement seleção participantes reunião    | Ready
8.24 — Limpar dados persistentes 5W2H             | Ready
8.25 — E2E reuniões e planos 5W2H                 | Ready

Status: 4 Ready
Prioridade: 🟡 Média
```

#### **GRUPO 5: Materiais & Base de Dados (8 stories)**
```
8.26 — Debug tipo material base                   | Ready
8.27 — Gerenciar unidades medida (Units) FK       | Done ✅ (@po validated)
8.28 — E2E dimensões, material, unidades          | Ready
8.29 — Corrigir visualização edição produto       | Ready
8.30 — Audit API listagem produtos                | Ready
8.31 — Integrar frontend listagem/filtros/busca   | Ready
8.32 — Implementar detalhe e edição produto       | Ready
8.33 — E2E listagem e edição produtos             | Ready

Status: 1 Done ✅, 7 Ready
Prioridade: 🟡 Média
```

#### **GRUPO 6: Materiais (Supplies) (4 stories)**
```
8.34 — Audit schema Materials e criar enums       | Ready
8.35 — Implementar CRUD materiais backend         | Ready
8.36 — Implementar gerenciamento materiais FE     | Ready
8.37 — E2E gerenciamento materiais                | Ready

Status: 4 Ready
Prioridade: 🟡 Média
```

#### **GRUPO 7: Entrevistas (4 stories)**
```
8.38 — Create schema e DTO agendamento            | Ready
8.39 — Implement CRUD agendamento                 | Ready
8.40 — Integrar agendamento frontend              | Ready
8.41 — E2E agendamento entrevista                 | Ready

Status: 4 Ready
Prioridade: 🟡 Média
```

#### **GRUPO 8: Housekeeping & Validação (2 stories)**
```
8.42 — Audit delete em propostas e orçamentos     | Ready

Status: 1 Ready
Prioridade: 🟡 Média
```

#### **GRUPO 9: Frontend Consolidation & Refactor (10 stories) — SEM STATUS**
```
8.43 — RLS & Prisma Critical Fixes                | (vazio)
8.44 — Foreign Key Index Optimization             | (vazio)
8.45 — RLS Audit Framework Implementation         | (vazio)
8.46 — Query Optimization & N+1 Fixes             | (vazio)
8.47 — Design Tokens Implementation               | (vazio)
8.48 — UnifiedClientDetailsModal Consolidation    | (vazio)
8.49 — Modal State Management Hooks               | (vazio)
8.50 — Component Consolidations Phase 2           | (vazio)
8.51 — Colors Migration & Final Consolidations    | (vazio)
8.52 — Validation, Testing & Production Deployment| 100% COMPLETE ✅

Status: 1 Done ✅, 9 Sem Status
Prioridade: 🔴 Crítica (Infrastructure)
```

#### **GRUPO 10: Estoque & Movimentação (14 stories) — ✅ @po VALIDATED**
```
8.53 — QA Hierarquia de Estoque                   | Ready ✅ @po
8.54 — Config Interface Unidades de Medida        | Ready ✅ @po
8.55 — Backend Selection Unidades de Medida       | Ready ✅ @po
8.56 — Validation Logic Unidades de Medida        | Ready ✅ @po
8.57 — QA Configuration Unidades de Medida        | Ready ✅ @po
8.58 — Audit Relations Suppliers                  | Ready ✅ @po
8.59 — CRUD Suppliers                             | Ready ✅ @po
8.60 — Integration Suppliers com Catálogo         | Ready ✅ @po
8.61 — QA End-to-End Suppliers                    | Ready ✅ @po
8.62 — Remover DOF móveis e reorganizar           | Ready
8.63 — Audit schema movimentação estoque          | Ready
8.64 — Implement CRUD movimentação estoque        | Ready
8.65 — E2E movimentação estoque                   | Ready
8.66 — Templates validação inicialização          | Ready
8.67 — E2E inicialização e fluxo status           | Ready
8.68 — Add UX/Design Specs a todas as histórias   | Ready

Status: 9 Ready ✅ @po Validated, 7 Ready (standard)
Prioridade: 🟢 ALTÍSSIMA (Production Ready)
```

#### **GRUPO 11: Edge Functions Refactored (2 stories)**
```
8.69 — Refactor evolution-send-message NestJS     | Done ✅
8.70 — Refactor bulk-send-messages NestJS         | Done ✅

Status: 2/2 Done ✅ 100%
Prioridade: 🟢 Completo
```

---

## 📈 **Resumo Estatístico Epic 8**

| Status | Quantidade | % |
|--------|-----------|---|
| **Done** ✅ | 13 | 18.6% |
| **Ready** (all variants) | 55 | 78.6% |
| **Sem Status** | 2 | 2.8% |
| **TOTAL** | **70** | **100%** |

### Breakdown Ready
- Ready ✅ (with @po Validated) = **9 stories**
- Ready ✅ (standard) = **46 stories**

---

## 🎯 **Recomendações**

### **1️⃣ AÇÃO IMEDIATA: Deletar Epic 10**

**Razão**: Duplicação 100% de Epic 8.43-8.52

**Impacto**:
- ❌ Confunde roadmap
- ❌ Risco de duplicate work
- ❌ Polui versionamento

**Comando**:
```bash
rm -rf docs/stories/10.*.story.md
```

**Alternativa**: Se usar Epic 10 para outro propósito, renomear com novo contexto.

---

### **2️⃣ Sequência de Trabalho Recomendada (Epic 8)**

#### **FASE 1: Production-Ready Stories (9 @po Validated)**
```
🟢 ALTÍSSIMA PRIORIDADE

Sequência:
1. Stories 8.53-8.57 (Unidades de Medida) — 5 stories
   └─ Estimativa: 2-3 dias

2. Stories 8.58-8.61 (Suppliers) — 4 stories
   └─ Estimativa: 2-3 dias

Total Fase 1: ~5-6 dias
Output: Estoque + Catálogo totalmente integrado
```

#### **FASE 2: Backend Critical Fixes (8.43-8.52)**
```
🔴 CRÍTICA

Stories não têm status definido — parecem ser refactoring:
- RLS & Prisma fixes
- FK Index optimization
- Design tokens
- Component consolidation
- Testing & deployment

Estimativa: 7-10 dias
Bloqueador: Precisa de clareza no @po sobre escopo

Recomendação: Validar com @po antes de começar
```

#### **FASE 3: Remaining Ready Stories (37 standard)**
```
🟡 MÉDIA PRIORIDADE

8.1-8.42, 8.62-8.68

Agrupados por domínio:
- Orçamento & Finanças (6)
- Catálogo & Produtos (7)
- Reuniões & Planejamento (4)
- Materiais & DB (8)
- Entrevistas (4)
- Housekeeping (1)
- Estoque adicional (7)

Estimativa: 15-20 dias (parallelizable)
```

---

### **3️⃣ Clarificações Necessárias (@po)**

Antes de começar Phase 2 (8.43-8.52), validar:

```markdown
❓ QUESTIONS FOR @PO:

1. Epic 10 foi criado por engano ou tem propósito diferente?
   → Se deletar, confirmação

2. Stories 8.43-8.52 (sem status) — qual é o escopo exato?
   → RLS critical fixes — bloqueador para algo?
   → Design tokens — frontend refactor?
   → Consolidação de componentes — urgente?

3. Prioridade entre Phase 1 (Estoque) vs Phase 2 (Backend fixes)?
   → Estoque (8.53-8.68) pode rodar em paralelo?
   → Fixes bloqueiam Estoque?

4. UX/Design Specs (8.68) — já tem?
   → Ou é bloqueador para outras stories?
```

---

## 📋 **Checklist de Ações**

- [ ] **Confirmar com @po**: Deletar Epic 10?
- [ ] **Confirmar com @po**: Escopo de 8.43-8.52
- [ ] **Confirmar com @po**: Prioridade Phase 1 vs Phase 2
- [ ] **Se Aprovado**: Deletar Epic 10 files
- [ ] **Iniciar Phase 1**: 8.53-8.57 (Unidades de Medida)
- [ ] **Paralelizar Phase 3**: Se disponível capacity

---

## 📊 **Próximos Passos Imediatos**

### Opção A: Começar Phase 1 (Recomendado) ✅
```
Stories: 8.53-8.57 (Unidades de Medida)
Duração: 2-3 dias
Bloqueadores: Nenhum (@po validated)
Saída: Production-ready feature
```

### Opção B: Esclarecer Phase 2 com @po
```
Stories: 8.43-8.52 (sem status)
Ação: Validar escopo e prioridade com @po
Saída: Roadmap claro
```

### Opção C: Paralelizar (Se capacity)
```
Phase 1 + validar Phase 2 em paralelo
```

---

## 🎯 **Conclusão**

**Epic 8** é bem estruturado com **70 stories** em vários estágios:
- ✅ **13 Done** (18.6%)
- 📦 **55 Ready** (78.6%)
- ⚠️ **2 Sem status** (2.8%)

**Epic 10** é **duplicação 100%** → **DELETAR**

**Próximo Passo Natural**: Começar **Phase 1 (8.53-8.57)** se @po confirmar prioridade.

---

**Relatório Gerado**: 2026-02-26 20:45
**Status v0.0.36**: 🚀 Rodando em produção
**Recomendação Final**: Começar 8.53-8.57 com confirmação rápida do @po
