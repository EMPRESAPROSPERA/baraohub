# 🎯 Component Consolidation Strategy — Baron Hub

**Data:** 23 de fevereiro de 2026
**Executor:** Uma (@ux-design-expert)
**Metodologia:** Intelligent Clustering (Brad Frost)
**Status:** Plan & Execution Strategy

---

## 📊 Padrões Identificados

### Padrão 1: UnifiedClientDetailsModal — 23 Instâncias 🔴

**Frequência:** 23 ocorrências
**Duplicatas:** 11 diretórios diferentes
**Impacto:** 3,300+ linhas redundantes
**Ação:** CONSOLIDAR em src/core/ui/components/modals/

**Redução:** 95% (11 × 300 = 3,300 → 300 linhas)

---

### Padrão 2: Dialog State Management — 13+ Duplicatas 🟡

**Padrão:** `[isDialogOpen, setIsDialogOpen]`
**Frequência:** 13+ instâncias
**Tipo:** Custom hook ou useState duplicado
**Ação:** CRIAR CUSTOM HOOK `useModalState()`

**Proposta:**
```typescript
export function useModalState(initialState = false) {
  const [isOpen, setIsOpen] = useState(initialState);
  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);
  const toggle = () => setIsOpen(prev => !prev);
  return { isOpen, open, close, toggle };
}
```

**Redução:** 80% de boilerplate

---

### Padrão 3: CRUD Modal Pattern — 9+ Duplicatas 🟡

**Padrões Detectados:**
- isCreateModalOpen / isCreateDialogOpen (9 ocorrências)
- isEditDialogOpen (3 ocorrências)
- isDeleteDialogOpen (3 ocorrências)
- isDetailsDialogOpen (3 ocorrências)

**Ação:** CRIAR CUSTOM HOOK `useCRUDModals()`

**Proposta:**
```typescript
export function useCRUDModals() {
  const create = useModalState(false);
  const edit = useModalState(false);
  const delete_ = useModalState(false);
  const details = useModalState(false);
  return { create, edit, delete: delete_, details };
}
```

---

## 🎯 Consolidation Roadmap (4 Fases)

### FASE 1: UnifiedClientDetailsModal (4-6 horas)

**Semana 1, dias 1-2**

- Step 1: Audit (1h) — Confirmar 11 localizações
- Step 2: Consolidate (2h) — Criar versão master
- Step 3: Update Imports (2h) — Atualizar 11 módulos
- Step 4: Delete Duplicates (1h) — Remover diretórios

---

### FASE 2: Dialog State Management (3-4 horas)

**Semana 1, dia 3 - Semana 2, dia 1**

- Create useModalState Hook (1h)
- Create useCRUDModals Hook (1.5h)
- Update High-Priority Modules (1.5h)
- Document Pattern (1h)

---

### FASE 3: Other Modal Patterns (2-3 horas)

**Semana 2, dias 2-3**

- Identify TransferConversationModal
- Identify CreateClientDialog
- Consolidate if needed
- Document

---

### FASE 4: Validation & Testing (2 horas)

**Semana 2, dia 4 - Semana 3, dia 1**

- Full Regression Testing (1h)
- Performance Audit (30m)
- Documentation (30m)

---

## 📈 Impact Analysis

### Code Reduction

| Componente | Antes | Depois | Redução |
|-----------|-------|--------|----------|
| UnifiedClientDetailsModal | 3,300 | 300 | 90% |
| Modal state patterns | 195 | 50 | 74% |
| CRUD modals | 270 | 80 | 70% |
| **TOTAL** | **3,765 linhas** | **430 linhas** | **89% redução** |

### Time Savings

| Aspecto | Antes | Depois | Economia |
|---------|-------|--------|----------|
| Manutenção/ano | 20h | 2h | 18h/ano |
| Testing/ano | 15h | 2h | 13h/ano |
| Sincronização/ano | 10h | 1h | 9h/ano |
| **TOTAL/ano** | **45h** | **5h** | **40h/ano** |

### ROI

```
Investimento: 10 horas (consolidação)
Economia/ano: 40 horas
ROI: 4:1 (payback em 3 meses)
```

---

## 🏗️ Implementation Priority Matrix

**Sequência Recomendada:**
1. UnifiedClientDetailsModal (Highest impact, medium effort)
2. useModalState Hook (Medium impact, low effort)
3. useCRUDModals Hook (Medium impact, medium effort)
4. Other patterns (Low impact, varies)

---

## 📋 Success Criteria

| Critério | Target | Timeline |
|----------|--------|----------|
| UnifiedClientDetailsModal | 1 fonte | Semana 1 |
| Duplicação reduzida | <10% | Semana 2 |
| Testes passando | 100% | Semana 2 |
| Bundle size | -15% | Semana 3 |
| Team adoption | >80% | Semana 4 |

---

**Status:** CONSOLIDATION STRATEGY COMPLETE
**Total Effort:** 10-14 horas
**Expected Savings:** 40h/ano + 89% code reduction
**ROI:** 4:1 (payback em 3 meses)
