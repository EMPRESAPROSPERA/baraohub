# 🏗️ FASE 3: Consolidação Híbrida - Plan & Execution

**Status:** 🔴 **EM ANDAMENTO**
**Data Início:** 2026-03-05
**Data Estimada Conclusão:** 2026-03-07
**Estratégia:** C (Híbrida) - Recomendada
**Objetivo:** 100% Conformidade (6/37 → 37/37)

---

## 📋 O Que é FASE 3?

FASE 2 removeu **proibições** (services/, shared/) e adicionou **infraestrutura** (entry points).

FASE 3 vai adicionar as **6 pastas obrigatórias faltando** em cada niche:
- ❌ components/
- ❌ config/
- ❌ hooks/
- ❌ pages/
- ❌ types/
- ❌ utils/

---

## 🎯 Estratégia C: Híbrida (Consolidação Inteligente)

### Princípio
Consolidar código **100% compartilhado** em `_base/` mantendo **especificidade** por niche.

### Estrutura Alvo

```
[area]/
├── _base/                          ← Código compartilhado entre niches
│   ├── components/                 ← Components 100% comuns
│   │   ├── UnifiedClientDetailsModal/
│   │   ├── UnifiedProductForm/
│   │   └── index.ts
│   ├── hooks/                      ← Hooks base/utilities
│   │   ├── useClientData.ts
│   │   ├── useFormState.ts
│   │   └── index.ts
│   ├── types/                      ← Types compartilhados
│   │   ├── Client.ts
│   │   ├── Product.ts
│   │   └── index.ts
│   └── utils/                      ← Utils compartilhados
│       ├── formatters.ts
│       ├── validators.ts
│       └── index.ts
│
└── nicho/
    ├── madereira/                  ← Implementação específica
    │   ├── components/             ← Sobrescrita + específicos
    │   │   ├── MadueiraProductCard.tsx
    │   │   ├── index.ts
    │   │   └── (importa de _base/)
    │   ├── config/                 ← Configuração específica
    │   ├── hooks/                  ← Hooks específicos + reutiliza _base/
    │   ├── pages/                  ← Pages específicas
    │   ├── types/                  ← Types específicos + extends de _base/
    │   ├── utils/                  ← Utils específicos + usa _base/
    │   └── [ModuleName]Module.tsx
    │
    └── corretora/                  ← Outra implementação
        ├── components/             ← Mesma estrutura
        ├── config/
        ├── hooks/
        ├── pages/
        ├── types/
        ├── utils/
        └── [ModuleName]Module.tsx
```

### Como Usar

**Em cada niche, importar de _base/:**
```typescript
// ✅ CORRETO
import { UnifiedClientDetailsModal } from '@/modules/comercial/crm/_base/components';
import { useClientData } from '@/modules/comercial/crm/_base/hooks';
import type { Client } from '@/modules/comercial/crm/_base/types';

// Componente específico que estende
export const MadueiraClientCard = () => {
  const client = useClientData(); // Hook de _base/
  return (
    <UnifiedClientDetailsModal client={client}>
      {/* Customização específica de madereira */}
    </UnifiedClientDetailsModal>
  );
};
```

---

## 📊 Análise: Quais Niches Precisam de Quais Pastas?

### Comercial > CRM

| Niche | components | config | hooks | pages | types | utils |
|-------|-----------|--------|-------|-------|-------|-------|
| **madereira** | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ FALTA |
| **corretora** | ✅ | ✅ | ✅ | ✅ | ❌ FALTA | ✅ |

### Comercial > Vendas

| Niche | components | config | hooks | pages | types | utils |
|-------|-----------|--------|-------|-------|-------|-------|
| **madereira** | ✅ | ❌ FALTA | ✅ | ✅ | ✅ | ✅ |
| **corretora** | ✅ | ❌ FALTA | ✅ | ✅ | ❌ FALTA | ✅ |

### Comercial > Marketing

| Niche | components | config | hooks | pages | types | utils |
|-------|-----------|--------|-------|-------|-------|-------|
| **madereira** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **corretora** | ✅ | ❌ FALTA | ✅ | ✅ | ✅ | ✅ |

*(continua para outros 34 módulos...)*

---

## 🔧 Plano de Execução (3 Fases)

### SUBFASE 3.1: Audit & Preparação (2-3 horas)

**Por cada área de sistema:**
1. Listar todos os niches
2. Para cada niche, identificar pastas faltando
3. Analisar código compartilhado vs específico
4. Documentar decisões (o que vai para _base/ vs niche)

### SUBFASE 3.2: Consolidação _base/ (6-8 horas)

**Por cada área:**
1. Criar/atualizar `[area]/_base/` se não existir
2. Mover código compartilhado para _base/:
   - Components 100% comuns
   - Hooks utilities
   - Types base
   - Utils comuns
3. Atualizar imports em todos os niches

### SUBFASE 3.3: Adicionar Pastas Faltando (8-10 horas)

**Por cada niche não-conforme:**
1. Criar pastas obrigatórias faltando
2. Adicionar arquivos boilerplate (vazio ou minimal)
3. Adicionar index.ts com re-exports
4. Atualizar imports do niche
5. Validar build incremental

### SUBFASE 3.4: Validação & Merge (2-3 horas)

1. Re-auditar conformidade (deve ser 37/37)
2. npm run build
3. npm run lint
4. Commit final
5. Merge para main

---

## 📈 Estimativa Total

| Subfase | Horas | Complexidade |
|---------|-------|-------------|
| 3.1 - Audit | 2-3 | Baixa |
| 3.2 - _base/ | 6-8 | Média |
| 3.3 - Adicionar pastas | 8-10 | Média |
| 3.4 - Validação | 2-3 | Baixa |
| **TOTAL** | **18-24h** | **Média** |

**Em paralelo:** ~4-5 dias de trabalho concentrado

---

## 🚀 Ordem de Prioridade

Executar por **importância arquitetural** (de cima para baixo):

1. **comercial/crm** — CRM core (5/5 niches, 2 precisam)
2. **comercial/vendas** — Sales core (4/4 niches, 3 precisam)
3. **comercial/marketing** — Marketing (3/3 niches, 1 precisa)
4. **operacional/** — Operations (4 áreas, ~8 niches)
5. **financeiro/** — Finance (2 áreas, ~3 niches)
6. **gestao/** — Management (4 áreas, ~8 niches)
7. **plataforma/** — Platform (4 áreas, ~6 niches)

---

## 📝 Checklist por Niche

**Template para cada niche:**

```
[ ] comercial/crm/nicho/madereira
  [ ] Audit: componentes ✅ config ✅ hooks ✅ pages ✅ types ✅ utils ❌
  [ ] Consolidar em _base/: (nada novo, já tem tudo)
  [ ] Adicionar pastas: utils/
  [ ] Criar utils/: formatters.ts, validators.ts, index.ts
  [ ] Atualizar index.ts principal
  [ ] Validar imports
  [ ] Validar build
  [ ] ✅ Conforme!

[ ] comercial/crm/nicho/corretora
  [ ] Audit: componentes ✅ config ✅ hooks ✅ pages ✅ types ❌ utils ✅
  [ ] Consolidar em _base/: useNegocios (novo hook)
  [ ] Adicionar pastas: types/
  [ ] Criar types/: Client.ts, Deal.ts, index.ts
  [ ] Atualizar index.ts principal
  [ ] Validar imports
  [ ] Validar build
  [ ] ✅ Conforme!
```

---

## 🔐 Padrão para Adicionar Pastas

### 1. Criar Boilerplate Mínimo

```typescript
// types/index.ts
export * from './Client';
export * from './Deal';

// types/Client.ts
export interface Client {
  id: string;
  name: string;
  email: string;
  // ... específico do niche
}

// utils/index.ts
export * from './formatters';
export * from './validators';

// utils/formatters.ts
export const formatClient = (client: Client): string => {
  return `${client.name} <${client.email}>`;
};
```

### 2. Estrutura Padrão

- Se arquivo vazio: criar com comentário `// [Niche]-specific [folder]`
- Se tem código: mover/criar conforme necessário
- Sempre ter `index.ts` com re-exports
- Sempre validar imports após criar

---

## 🎯 Success Criteria

**FASE 3 é completada quando:**

✅ Todos os 37 niches têm:
  - [ ] components/
  - [ ] config/
  - [ ] hooks/
  - [ ] pages/
  - [ ] types/
  - [ ] utils/

✅ ZERO pastas proibidas (services/, shared/)

✅ Auditoria mostra: 37/37 Conformes (100%)

✅ Build + Lint passam sem erros

✅ Todos os commits documentados

✅ Documentação atualizada

---

## 📌 Notas Importantes

### Quando Consolidar em _base/

**SEMPRE consolidar:**
- Components que 100% niches usam (ex: UnifiedClientDetailsModal)
- Hooks utilities (ex: useFormState)
- Types base (ex: Client interface base)
- Utils comuns (ex: formatters comuns)

**NUNCA consolidar:**
- Componentes específicos de 1 niche
- Hooks específicos de 1 niche
- Types muito específicas
- Utils niche-specific

### Imports Depois de Consolidar

```typescript
// ❌ ERRADO - Consolidou mas imports errados
import { useClientData } from '../../../_base/hooks'; // Relative path

// ✅ CORRETO - Sempre usar @/
import { useClientData } from '@/modules/comercial/crm/_base/hooks';
```

### Se Niche Não Precisa de _base/

```typescript
// Se tudo em madereira é específico, não usar _base/
comercial/marketing/nicho/madereira/
├── components/        ← Tudo específico
├── config/
├── hooks/             ← Tudo específico
├── pages/
├── types/
├── utils/
└── (não precisa de _base/ adicional)

// Mas se corretora é muito similar:
comercial/marketing/
├── _base/             ← Criar para compartilhar
│   ├── components/UnifiedClientDetailsModal/
│   └── hooks/useAnalytics.ts
├── nicho/
│   ├── madereira/     ← Importa de _base/
│   └── corretora/     ← Importa de _base/
```

---

## 🎬 Começar FASE 3

**Próximo comando:** Iniciar SUBFASE 3.1 (Audit & Preparação)

Branch: `refactor/module-structure-phase3-consolidation`

Sequência:
1. Criar branch
2. Executar audit
3. Documentar consolidações necessárias
4. Começar consolidação _base/
5. Adicionar pastas faltando
6. Validar & merge

---

**Status:** ✅ PLANO PRONTO PARA EXECUÇÃO
**Próximo:** Criar branch + Iniciar SUBFASE 3.1

*PHASE3-CONSOLIDATION-HYBRID.md — Estratégia C — 2026-03-05*
