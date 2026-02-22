# 🏛️ Roadmap: Refatoração de DOF (Épico 2)

## Visão Geral

Refatoração arquitetural completa do sistema de **Documento de Origem Florestal (DOF)** para separar gerenciamento de seleção, implementar rastreamento FIFO e adicionar validação por fiscal.

**Estatuto**: Draft
**Complexidade Geral**: Alta
**Timeline Estimada**: 3 sprints (2 semanas cada)
**Impacto**: Clareza arquitetural, conformidade legal, rastreabilidade completa

---

## 🎯 Problemas Resolvidos

| Problema | Story | Solução |
|----------|-------|---------|
| Criação inline de DOF na entrada (violação SoC) | 2.2.refactor | Separar: Admin cria, Operador apenas seleciona |
| Sem rastreamento de saída de produtos | 2.6 | Implementar FIFO: qual DOF saiu? |
| Sem validação de autenticidade de DOF | 2.7 | Workflow de aprovação por fiscal |
| Status de DOF incompleto | 2.7 | Novo enum com pendente → aprovado → ativo |
| Distribuição inicial de estoque confusa | 2.2.refactor | Remover; distribuição acontece na entrada |

---

## 📋 Stories Criadas

### **Story 2.2.refactor** — Refatorar DOF: Separar Gerenciamento vs Seleção
- **Status**: Draft
- **Tipo**: Architecture / Refactor
- **Complexidade**: High
- **Dependências**: 2.1, 2.2 (existentes)
- **Bloqueia**: 2.6, 2.7
- **Objetivo**: Remover `CreateDofLoteDialog` de `StockEntryForm`; operador apenas seleciona DOF via dropdown

**O que muda**:
```
ANTES:
StockEntryForm
  ├─ DofLoteSelector (seleção)
  └─ CreateDofLoteDialog (criar inline) ❌

DEPOIS:
StockEntryForm
  └─ DofLoteSelector (seleção apenas)

DofLotesPage
  └─ CreateDofLoteDialog (criação admin) ✅
```

**Tarefas principais**:
- Remover `CreateDofLoteDialog` de entrada
- Criar `DofRequiredAlert` (mensagem: "Solicite ao admin")
- Adicionar validação: submit bloqueado se DOF requerido e não selecionado

---

### **Story 2.6** — Saída de Produtos com Rastreamento FIFO por DOF
- **Status**: Draft
- **Tipo**: Feature / Business Logic
- **Complexidade**: High
- **Dependências**: 2.2.refactor
- **Bloqueia**: 3.1 (Relatório de Rastreabilidade)
- **Objetivo**: Implementar fluxo de saída com alocação automática FIFO de DOFs

**O que implementa**:
```
Entrada (existente):
DOF 12345 → Produto Ipê → 30 m³
  └─ Cria: dof_cargas (remaining_quantity = 30)

Saída (nova):
Venda: 15 m³ de Ipê
  └─ Sistema: FIFO automático
  └─ Aloca: DOF 12345 (15 m³)
  └─ Cria: dof_saidas (rastreamento)
  └─ Atualiza: dof_cargas.remaining_quantity = 15
  └─ Resultado: Cadeia completa DOF → entrada → saída
```

**Tarefas principais**:
- Criar `StockExitForm.tsx` (form de saída)
- Implementar algoritmo FIFO em `useStockExit()`
- Criar `DofAllocationPanel.tsx` (mostra alocação FIFO)
- Implementar `ManualDofAllocationSelector.tsx` (alocação manual opcional)
- Criar `dof_saidas` table (se não existe)

**Benefício**: Rastreabilidade completa entrada ← → saída por DOF

---

### **Story 2.7** — Workflow de Aprovação de DOF (Validação por Fiscal)
- **Status**: Draft
- **Tipo**: Feature / Business Logic
- **Complexidade**: Medium
- **Dependências**: 2.2.refactor
- **Bloqueia**: nenhuma (complementar)
- **Objetivo**: Implementar validação de DOFs antes de serem usados

**O que implementa**:
```
Estados de DOF (antes):
'ativo' | 'encerrado' | 'bloqueado'

Estados de DOF (depois):
'pendente_analise'  ← novo DOF, aguardando fiscal
  ├─ Fiscal aprova → 'aprovado' → operador usa
  └─ Fiscal rejeita → 'rejeitado' (fim)
'ativo'             ← em uso
'encerrado'         ← saldo zerado
'bloqueado'         ← legal/fiscalizado
```

**Tarefas principais**:
- Criar `DofApprovalDialog.tsx` (modal de análise)
- Criar `DofRejectionReasonDialog.tsx` (sub-modal de rejeição)
- Criar `dof_audit_logs` table (auditoria completa)
- Atualizar query de entrada para filtrar por status aprovado

**Benefício**: Conformidade legal, auditoria completa, rejeição documentada

---

## 🔄 Sequência de Execução (RECOMENDADA)

```
Sprint 1 (Semana 1-2):
│
├─ Story 2.2.refactor
│   └─ Refatorar: separar gerenciamento (admin) de seleção (operador)
│   └─ Fundação para as duas próximas
│
├─ Story 2.7 (paralelo com 2.2.refactor)
│   └─ Workflow de aprovação de DOF
│   └─ Independente; pode rodar em paralelo
│
Sprint 2 (Semana 3-4):
│
├─ Story 2.6
│   └─ Implementar saída FIFO
│   └─ Depende de: 2.2.refactor (DOF agora é gerenciável)
│
Sprint 3 (Semana 5-6):
│
├─ Testes integrados (2.2.refactor + 2.6 + 2.7)
├─ Documentação de rastreabilidade
└─ Sprint 3.1: Relatório de Rastreabilidade (mostra cadeia DOF → entrada → saída)
```

---

## 📊 Dependência Graph

```
                    [2.1] ✅ Conexão Catálogo-Entrada
                      ↓
                    [2.2] ✅ Validação dof_required
                      ↓
            ┌─────────────────────┐
            │                     │
      [2.2.refactor]         [2.7 Aprovação]
    (Refatorar DOF)         (Workflow de aprovação)
            │                     │
            └─────────────────────┘
                      ↓
                  [2.6] ✅
              (Saída FIFO)
                      ↓
              [3.1] (Future)
         (Relatório completo)
```

---

## 🎓 Padrão Arquitetural: Novo

```
┌─────────────────────────────────────────────────────────────┐
│  ADMIN (Gerenciamento de DOF)                               │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  DofLotesPage                                               │
│  ├─ CreateDofLoteDialog → cria DOF (status=pendente)       │
│  ├─ DofApprovalDialog → fiscal aprova/rejeita              │
│  └─ DofLotesTable → CRUD completo                          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│  OPERADOR (Entrada/Saída)                                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  StockEntryForm                                             │
│  └─ DofLoteSelector (seleção apenas) → cria dof_cargas     │
│                                                              │
│  StockExitForm (novo)                                       │
│  └─ DofAllocationPanel (FIFO automático) → cria dof_saidas │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│  RASTREABILIDADE (Future: Story 3.1)                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  RastreabilidadeReport                                      │
│  └─ Mostra: DOF → entrada (dof_cargas) → saída (dof_saidas)│
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔐 Permissões por Role

| Role | DofLotesPage | Aprovação | Entrada | Saída |
|------|------|-----------|---------|-------|
| **admin_grupo** | C/R/U/D | Aprova/Rejeita | ✅ | ✅ |
| **fiscal** | R (ver pendentes) | Aprova/Rejeita | ✗ | ✗ |
| **operador** | ✗ | ✗ | Seleciona DOF | Registra FIFO |
| **vendedor** | ✗ | ✗ | ✅ | ✅ |

**RLS Policies**:
- `dof_lotes`: `WHERE hub_company_id = auth.jwt()->'company_id'`
- `dof_audit_logs`: Apenas `admin_grupo` ou `fiscal` podem ler
- `dof_cargas`: Operador vê saldo disponível (via query)
- `dof_saidas`: Vendedor cria (Story 2.6)

---

## ✅ Checklist de Implementação

### Story 2.2.refactor
- [ ] Remover `CreateDofLoteDialog` de `StockEntryForm`
- [ ] Criar `DofRequiredAlert` component
- [ ] Atualizar `DofLoteSelector` (remover botão criar)
- [ ] Adicionar validação de submit (bloqueado se falta DOF)
- [ ] Testes manuais
- [ ] Code review

### Story 2.6
- [ ] Criar `StockExitForm.tsx`
- [ ] Implementar algoritmo FIFO em hook
- [ ] Criar `DofAllocationPanel` + `ManualDofAllocationSelector`
- [ ] Criar/atualizar `dof_saidas` table
- [ ] Integrar invalidação de React Query
- [ ] Testes FIFO (1 DOF, múltiplos DOFs)
- [ ] Code review

### Story 2.7
- [ ] Atualizar `DofStatus` enum
- [ ] Criar migration: adicionar campos em `dof_lotes`
- [ ] Criar `dof_audit_logs` table
- [ ] Criar `DofApprovalDialog` + `DofRejectionReasonDialog`
- [ ] Criar hook `useDofApproval`
- [ ] Atualizar `DofLotesPage` (tab "Aprovações Pendentes")
- [ ] Atualizar query de entrada (filtro status)
- [ ] Testar fluxo aprovação/rejeição
- [ ] Code review

---

## 📚 Documentação de Referência

- **Estrutura 3-layer**: `docs/WORKFLOW_E_ESTRUTURA.md`
- **Design Tokens**: `src/core/ui/design-tokens/`
- **Multi-tenancy**: `.cursorrules` (seção MULTI-TENANCY)
- **Tipos DOF**: `src/modules/operacional/estoque/nicho/madereira/types/dof.types.ts`

---

## 🚀 Próximos Passos Após Conclusão

1. **Story 3.1** — Relatório de Rastreabilidade
   - Mostra cadeia completa: DOF aprovado → entrada → saída
   - Query: join dof_lotes + dof_cargas + dof_saidas + movements

2. **Story 3.2** — Exportação de Rastreabilidade
   - PDF/Excel com dados rastreáveis para fiscal

3. **Integration** — Sistema externo de compliance
   - Webhook: enviar dados de rastreabilidade para IBAMA/órgão competente

---

## 📝 Notas de Arquitetura

### Decisão: Por que FIFO?
Legislação florestal (Lei 12.651/2012) exige rastreabilidade "oriunda de". FIFO garante que madeira mais antiga é consumida primeiro, reduzindo risco de perda de documentação.

### Decisão: Por que separar gerenciamento?
- **Admin cria DOF**: Responsabilidade centralizada, auditável
- **Operador seleciona DOF**: Menor chance de erro, fluxo simplificado
- **Fiscal aprova DOF**: Validação independente, conformidade legal

### Decisão: Por que dof_saidas separada de movements?
- `mod_stock_movements` = transação geral (entrada/saída/ajuste)
- `dof_saidas` = rastreamento específico (qual DOF saiu)
- Relação N:1 (uma saída pode consumir múltiplos DOFs)

---

## 🎬 Como Usar Este Roadmap

1. **Para @pm (Morgan)**: Priorizar as 3 stories em backlog
2. **Para @sm (River)**: Usar como referência para detalhar cada story
3. **Para @dev (Dex)**: Seguir sequência de execução recomendada
4. **Para @qa (QA)**: Usar checklists de AC para validação

---

**Versão**: 1.0
**Criado por**: @architect (Aria)
**Data**: 2026-02-20
**Status**: Ready for Review
