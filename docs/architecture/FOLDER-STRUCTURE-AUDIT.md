# Auditoria: Estrutura de Pastas em /src/modules

**Status:** 🔴 **INCONSISTÊNCIAS ENCONTRADAS**
**Data:** 2026-03-05
**Escopo:** Frontend module organization

---

## 📊 Padrão Esperado (Padrão Ouro)

```
src/modules/
├── SISTEMA/           ← comercial, operacional, financeiro, gestao, plataforma
│   ├── AREA/          ← crm, vendas, marketing, catalogo, estoque, etc
│   │   ├── nicho/
│   │   │   ├── madereira/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── pages/
│   │   │   │   ├── config/
│   │   │   │   ├── types/
│   │   │   │   ├── utils/
│   │   │   │   └── ModuleEntry.tsx
│   │   │   └── [other-niches]/
│   │   ├── _base/     ← Shared for all niches
│   │   └── index.tsx
│   └── [other-areas]/
└── [other-systems]/
```

---

## ✅ PADRÃO CORRETO (Encontrados)

### `operacional/catalogo/nicho/madereira/` ✅
```
madereira/
├── components/        ✅
├── config/           ✅
├── constants/        ✅
├── hooks/            ✅
├── pages/            ✅
├── types/            ✅
└── utils/            ✅
```

### `operacional/estoque/nicho/madereira/` ✅
```
madereira/
├── components/        ✅
├── config/           ✅
├── constants/        ✅
├── hooks/            ✅
├── pages/            ✅
├── repositories/     ✅
├── schemas/          ✅
└── types/            ✅
```

### `comercial/vendas/nicho/madereira/` ✅
```
madereira/
├── components/        ✅
├── database/         ✅
├── hooks/            ✅
├── lib/              ✅
├── pages/            ✅
├── types/            ✅
└── utils/            ✅
```

### `comercial/marketing/nicho/madereira/` ✅
```
madereira/
├── components/        ✅
├── config/           ✅
├── context/          ✅
├── hooks/            ✅
├── lib/              ✅
├── pages/            ✅
├── settings/         ✅
├── types/            ✅
└── utils/            ✅
```

---

## 🔴 INCONSISTÊNCIAS ENCONTRADAS

### 1️⃣ **comercial/crm/nicho/madereira/** ❌ ESTRUTURA EXTRA

```
Problema: HAS DUPLICATE LAYERS

madereira/
├── comercial/          ← ❌ EXTRA SUB-PASTA (não existe em outros módulos)
│   ├── components/
│   ├── config/
│   ├── pages/
│   ├── shared/
│   └── index.ts
├── components/         ← ❌ DUPLICADO (também no nível comercial/)
├── config/
├── database/
├── hooks/
├── pages/
└── types/

Resultado: Estrutura confusa com componentes em dois lugares!
```

**Impacto:**
- ❌ Difícil saber onde colocar componentes novos
- ❌ Imports podem ir para lugar errado
- ❌ Quebra o padrão consistente

---

### 2️⃣ **financeiro/financeiro/** ❌ REPETIÇÃO DE NOME

```
Problema: NOME REPETIDO (Sistema = Area)

financeiro/                          ← Sistema
└── financeiro/                      ← ❌ Repetido como Area
    ├── components/
    ├── config/
    ├── hooks/
    ├── pages/
    ├── nicho/
    │   └── madereira/
    │       ├── FinancialModule.tsx
    │       └── index.ts
    └── ...

Vs padrão esperado:

financeiro/                          ← Sistema
├── financeiro/                      ← Area (OK se distinto)
│   └── nicho/madereira/
│       ├── components/
│       ├── hooks/
│       └── pages/
└── precificacao/                    ← Area (OK - diferente!)
    └── nicho/madereira/
```

**Problema específico:**
- `financeiro/financeiro/` - duplicação de nome
- Conteúdo está em `financeiro/financeiro/` (não é niche-specific)
- Niche tem apenas `FinancialModule.tsx` (vazio!)

---

### 3️⃣ **gestao/gestao/** ❌ MESMA REPETIÇÃO

```
gestao/                              ← Sistema
└── gestao/                          ← ❌ Repetido como Area
    ├── nicho/
    │   └── madereira/
    │       ├── components/
    │       ├── hooks/
    │       └── pages/
    └── ...
```

---

### 4️⃣ **comercial/comercial/** ❌ MESMA REPETIÇÃO

```
comercial/                           ← Sistema
├── comercial/                       ← ❌ Repetido como Area?
│   └── nicho/madereira/
│       └── ...
├── crm/                             ← OK
├── vendas/                          ← OK
└── marketing/                       ← OK
```

---

## 📋 Quadro Resumido

| Módulo | Status | Problema |
|--------|--------|----------|
| `operacional/catalogo` | ✅ | Nenhum |
| `operacional/estoque` | ✅ | Nenhum |
| `operacional/logistica` | ✅ | Nenhum |
| `comercial/vendas` | ✅ | Nenhum |
| `comercial/marketing` | ✅ | Nenhum |
| `comercial/crm` | 🔴 | Subfolder extra `comercial/` |
| `comercial/comercial` | 🔴 | Repetição de nome (Sistema = Area) |
| `financeiro/financeiro` | 🔴 | Repetição de nome (Sistema = Area) |
| `gestao/gestao` | 🔴 | Repetição de nome (Sistema = Area) |
| `plataforma/*` | 🔴 | Estrutura diferente |

---

## 🎯 Problemas Específicos

### Problema 1: Repetição de Nome
```
❌ financeiro/financeiro/
❌ gestao/gestao/
❌ comercial/comercial/

✅ Deveria ser:
✅ financeiro/financeiro/nicho/madereira/    (Area name OK)
✅ gestao/gestao/nicho/madereira/            (Area name OK)
✅ comercial/comercial/nicho/madereira/      (Area name OK)

OU (melhor):

✅ financeiro/contas-a-pagar/nicho/madereira/
✅ gestao/rh/nicho/madereira/
✅ comercial/home/nicho/madereira/
```

### Problema 2: Estrutura de CRM
```
Atual (confuso):
crm/nicho/madereira/
├── comercial/                  ← Extra subfolder
│   ├── components/
│   ├── pages/
│   └── config/
├── components/                 ← Duplicado
└── ...

Correto:
crm/nicho/madereira/
├── components/
├── pages/
├── config/
├── hooks/
└── types/
```

### Problema 3: Estrutura de Financeiro
```
Atual (vazio):
financeiro/financeiro/nicho/madereira/
├── FinancialModule.tsx         ← Não há conteúdo!
└── index.ts

Conteúdo está aqui (fora do niche):
financeiro/financeiro/
├── components/
├── hooks/
├── pages/
├── settings/
└── ...

Correto seria:
financeiro/financeiro/nicho/madereira/
├── components/
├── config/
├── hooks/
├── pages/
├── settings/
└── types/
```

---

## 🛠️ Soluções Recomendadas

### Solução 1: Corrigir CRM
```diff
- crm/nicho/madereira/comercial/components/
- crm/nicho/madereira/components/

+ crm/nicho/madereira/components/
+ crm/nicho/madereira/pages/
+ crm/nicho/madereira/config/
+ crm/nicho/madereira/hooks/
```

### Solução 2: Renomear/Reorganizar Repetições
```diff
- financeiro/financeiro/
+ financeiro/contas/           (área de contas)

- gestao/gestao/
+ gestao/direcionamento/       (planejamento/direcionamento)

- comercial/comercial/
+ comercial/home/              (dashboard/home)
```

### Solução 3: Mover Conteúdo para Niche
```diff
financeiro/financeiro/nicho/madereira/
  ├── components/          ← Mover de ~/financeiro/components/
  ├── hooks/               ← Mover de ~/financeiro/hooks/
  ├── pages/               ← Mover de ~/financeiro/pages/
  ├── config/              ← Mover de ~/financeiro/config/
  └── types/               ← Mover de ~/financeiro/types/
```

---

## 📊 Impacto de Não Corrigir

| Impacto | Severidade | Descrição |
|--------|-----------|-----------|
| **Confusão de Developers** | 🔴 HIGH | Onde colocar novo arquivo? |
| **Imports Inconsistentes** | 🔴 HIGH | Diferentes padrões em módulos |
| **Escalabilidade** | 🔴 HIGH | Adicionar novo niche é confuso |
| **Refactoring** | 🟡 MEDIUM | Difícil encontrar/mover código |
| **Documentação** | 🟡 MEDIUM | Padrão não está claro |

---

## ✅ Recomendação Final

### FASE 1: Documentar Padrão (1 dia)
- [ ] Definir padrão único
- [ ] Documentar em CLAUDE.md
- [ ] Criar template

### FASE 2: Corrigir CRM (2-3 dias)
- [ ] Remover subfolder `comercial/` do CRM
- [ ] Mover arquivos para nível raiz
- [ ] Atualizar imports

### FASE 3: Reorganizar Repetições (5-7 dias)
- [ ] Renomear `financeiro/financeiro/` → `financeiro/contas/`
- [ ] Renomear `gestao/gestao/` → `gestao/direcionamento/`
- [ ] Renomear `comercial/comercial/` → `comercial/home/`
- [ ] Mover conteúdo para niches

### FASE 4: Validar (2 dias)
- [ ] Verificar imports em todos os módulos
- [ ] Rodar linter e testes
- [ ] Documentar padrão final

---

## 📝 Padrão a Adotar

```
src/modules/
├── sistema/                    ← comercial, operacional, etc
│   ├── area/                   ← Descriptive name (crm, vendas, estoque, etc)
│   │   ├── _base/              ← Shared across niches
│   │   ├── nicho/
│   │   │   ├── madereira/
│   │   │   │   ├── components/
│   │   │   │   ├── config/
│   │   │   │   ├── hooks/
│   │   │   │   ├── pages/
│   │   │   │   ├── types/
│   │   │   │   ├── utils/
│   │   │   │   ├── [ModuleName]Module.tsx
│   │   │   │   └── index.ts
│   │   │   └── [other-niches]/
│   │   └── index.tsx
│   └── [other-areas]/
└── [other-systems]/
```

**Regras:**
- ✅ Area names MUST be descriptive (crm, vendas, estoque, contas, etc)
- ✅ Area names MUST NOT repeat system name
- ✅ All niche content goes under `/nicho/[niche]/`
- ✅ No sub-folders between area and niche
- ✅ Consistent folder structure across all modules

---

*Folder Structure Audit — v1.0*
