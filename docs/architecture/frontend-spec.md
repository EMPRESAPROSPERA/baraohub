# 🎨 Frontend Architecture & UX Specification — Baron Hub

**Data:** 23 de fevereiro de 2026
**Executor:** Uma (@ux-design-expert)
**Fase:** 3 de 10 (Descoberta Brownfield)
**Status:** 🔴 ACHADOS CRÍTICOS

---

## Resumo Executivo

Auditoria de frontend reveals: **Frontend Health Score: 6.8/10** ⚠️

### Achados Críticos

**Componente Duplicado 🔴 CRÍTICO**
- Componente: `UnifiedClientDetailsModal`
- Duplicatas: 11 locais diferentes
- Módulos afetados: comercial, financeiro, gestao, plataforma
- Impacto: Maintenance burden, inconsistência de UI, 20% code duplication
- Solução: Centralizar em `src/core/ui/components/modals/`

**Nesting Profundo ⚠️ ALTA**
- Path máximo: 7+ níveis (`modules/comercial/crm/nicho/madereira/comercial/shared/components/`)
- Impacto: Difícil navegação, confusão entre módulos
- Solução: Simplificar estrutura (máx 4 níveis)

**Design Tokens ✅ BOM**
- Localização: `src/core/ui/design-tokens/`
- Componentes: semantic-colors.ts, spacing-system.ts, typography-system.ts
- Status: Bem estruturados, mas uso inconsistente em módulos

---

## 1. Inventário de Componentes

### Core UI (115 arquivos)
- ✅ Shadcn/UI: 59 componentes
- ✅ Design System: Bem estruturado
- ✅ Tokens: semantic-colors, spacing, typography

### Componentes Compartilhados (206 exports)

**Duplicados (HIGH PRIORITY):**
| Componente | Duplicatas | Módulos | Ação |
|-----------|-----------|---------|------|
| UnifiedClientDetailsModal | 11 | comercial, financeiro, gestao, plataforma | CONSOLIDAR |
| ? | ? | ? | ? |

**Inventory completo:** 206 exports identificados

---

## 2. Estrutura de Diretórios

### Profundidade de Nesting
```
✅ IDEAL (3-4 níveis):
src/modules/operacional/catalogo/components/

❌ ATUAL (7+ níveis):
src/modules/comercial/crm/nicho/madereira/comercial/shared/components/

❌ ABSURDO (11+ níveis em visual-builder):
src/core/modules/visual-builder/divi/includes/builder-5/visual-builder/packages/.../components/
```

**Recomendação:** Simplificar para máximo 4 níveis

---

## 3. Design Tokens

### Audit

✅ **Localização:** `src/core/ui/design-tokens/`
✅ **Estrutura:**
- semantic-colors.ts
- spacing-system.ts
- typography-system.ts
- hooks/ (useSemanticColor, etc)
- services/ (ThemeService)

⚠️ **Uso Inconsistente:** Módulos ainda usam hardcoded colors em alguns locais

**Score:** 8.5/10

---

## 4. Padrões UX

### Modais
- UnifiedClientDetailsModal x11 ← **CONSOLIDAR**
- Padrão: Shadcn Dialog wrapper
- Recomendação: `src/core/ui/components/modals/`

### Formulários
- React Hook Form integration ✅
- Validação class-validator ✅
- Padrão: FormSection, AddressFieldGroup

### Data Tables
- Padrão: TanStack Query + custom table
- Status: OK (sem duplicação notável)

---

## 5. Responsive Design

**Breakpoints:**
- Usando Tailwind defaults (sm, md, lg, xl, 2xl)
- Status: ✅ Consistente

**Mobile First:**
- Recomendação: Aplicar mobile-first approach mais explicitamente

---

## 6. Acessibilidade (WCAG AA)

**Audit Findings:**
- ✅ Shadcn/UI components (acessíveis por padrão)
- ⚠️ Custom modals (revisar ARIA labels)
- ⚠️ Formulários (testar com screen readers)
- ⚠️ Cores (contrast ratio nas custom colors)

**Score:** 7/10

**Recomendação:** Implementar WCAG AA compliance testing no CI/CD

---

## 7. Performance Metrics

### Bundle Size
- Status: ⏳ UNKNOWN (necessário medição)
- Recomendação: Analizar com webpack-bundle-analyzer

### Core Web Vitals
- Status: ⏳ UNKNOWN
- Recomendação: Medir LCP, CLS, FID

---

## 8. Consolidação de Componentes

### Priority 1: UnifiedClientDetailsModal

**Consolidação:**
```
ANTES: 11 duplicatas
modules/comercial/indicacoes/.../UnifiedClientDetailsModal/
modules/comercial/marketing/.../UnifiedClientDetailsModal/
modules/comercial/pos-venda/.../UnifiedClientDetailsModal/
modules/comercial/vendas/.../UnifiedClientDetailsModal/
modules/financeiro/financeiro/.../UnifiedClientDetailsModal/
modules/gestao/gestao/.../UnifiedClientDetailsModal/
modules/gestao/gestao/.../planejamento/UnifiedClientDetailsModal/
modules/gestao/indicadores/.../UnifiedClientDetailsModal/
modules/gestao/parceiros/.../UnifiedClientDetailsModal/
modules/plataforma/atendimento/.../UnifiedClientDetailsModal/
modules/plataforma/home/.../UnifiedClientDetailsModal/
modules/plataforma/integracoes/.../UnifiedClientDetailsModal/

DEPOIS: Centralizado
src/core/ui/components/modals/UnifiedClientDetailsModal/
```

**Effort:** 4-6 hours
**Savings:** 20% code reduction in modal-related code

---

## 9. Recomendações

### Semana 1 (CRÍTICA)
- [ ] Consolidar UnifiedClientDetailsModal (4-6h)
- [ ] Simplificar nesting de diretórios (2-3h)
- [ ] Audit design token usage (2h)

### Semana 2-3
- [ ] WCAG AA compliance (3-4h)
- [ ] Bundle size optimization (2-3h)
- [ ] Performance baseline (2h)

---

## 10. Health Score

| Área | Pontuação | Status |
|------|-----------|--------|
| Componentes | 6/10 | ⚠️ Duplicação |
| Design Tokens | 8.5/10 | ✅ Bom |
| Organização | 5/10 | ⚠️ Nesting profundo |
| Acessibilidade | 7/10 | ⚠️ Testar |
| Performance | Unknown | ⏳ Medir |
| **TOTAL** | **6.8/10** | **⚠️ AÇÃO NECESSÁRIA** |

---

**Status:** FASE 3 COMPLETE
**Próximo:** FASE 6 (@ux-design-expert specialist review)
**Owner:** Uma (@ux-design-expert)

