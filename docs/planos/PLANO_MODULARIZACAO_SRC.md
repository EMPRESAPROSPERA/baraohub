# 🏗️ PLANO DE MODULARIZAÇÃO DO SRC/

**Data**: 06/11/2025  
**Objetivo**: Transformar `src/` em estrutura 100% modular seguindo padrão dos módulos existentes

---

## 🎯 ANÁLISE ATUAL

### ❌ Problemas Encontrados

1. **Páginas Hardcoded** (`src/pages/`)
   - 20+ páginas soltas
   - Rotas definidas manualmente no `App.tsx`
   - Não seguem padrão modular

2. **Componentes Espalhados** (`src/components/`)
   - Componentes por área (marketing, financeiro, etc)
   - Não estão dentro de módulos
   - Dificulta reutilização e manutenção

3. **Hooks Soltos** (`src/hooks/`)
   - 20+ hooks sem organização modular
   - Misturam lógica de diferentes áreas

4. **App.tsx Gigante**
   - 339 linhas
   - Rotas hardcoded
   - Deveria usar apenas rotas dinâmicas

---

## ✅ PADRÃO DE MÓDULOS (Referência)

### Estrutura Padrão

```
src/modules/{nome-modulo}/
├── config/
│   ├── module.config.ts      ← Configuração principal
│   ├── menu.config.ts        ← Itens de menu
│   ├── settings.config.tsx   ← Settings pages
│   └── index.ts              ← Exports
│
├── components/               ← Componentes do módulo
├── hooks/                    ← Hooks do módulo
├── services/                  ← Lógica de negócio
├── pages/                     ← Páginas do módulo
├── types/                     ← Tipos TypeScript
├── utils/                     ← Utilitários específicos
└── README.md                  ← Documentação
```

### Supermódulos (Áreas)

```
src/modules/{area}/           ← Supermódulo (ex: comercial)
├── config/
│   └── module.config.ts      ← Config com submodules
├── {submodulo1}/             ← Submódulo
│   └── config/
│       └── module.config.ts
└── {submodulo2}/             ← Submódulo
    └── config/
        └── module.config.ts
```

---

## 📋 MAPEAMENTO: O QUE VIRA ONDE

### 1. Páginas → Módulos

| Página Atual | Novo Módulo | Status |
|--------------|-------------|--------|
| `Dashboard.tsx` | `modules/dashboard/` | ✅ Já existe |
| `Marketing.tsx` | `modules/marketing/` | ✅ Já existe |
| `Financeiro.tsx` | `modules/financeiro/` | ✅ Já existe |
| `Estoque.tsx` | `modules/estoque/` | ⚠️ Criar |
| `Producao.tsx` | `modules/producao/` | ⚠️ Criar |
| `Fornecedores.tsx` | `modules/fornecedores/` | ⚠️ Criar |
| `RH.tsx` | `modules/rh/` | ⚠️ Criar |
| `Logistica.tsx` | `modules/logistica/` | ⚠️ Criar |
| `Relatorios.tsx` | `modules/relatorios/` | ⚠️ Criar |
| `Precificacao.tsx` | `modules/precificacao/` | ⚠️ Criar |
| `PrecificacaoMoveis.tsx` | `modules/precificacao-moveis/` | ⚠️ Criar |
| `Configuracoes.tsx` | `modules/configuracoes/` | ✅ Já existe |
| `GestaoInterna.tsx` | `modules/gestao-interna/` | ⚠️ Criar |
| `Auth.tsx` | `core/systems/auth/` | ✅ Já existe |
| `ResetPassword.tsx` | `core/systems/auth/` | ✅ Já existe |
| `Index.tsx` | Manter em `src/pages/` | ✅ Público |
| `NotFound.tsx` | `core/systems/routing/` | ✅ Já existe |

### 2. Componentes → Módulos

| Componente Atual | Destino | Ação |
|------------------|---------|------|
| `components/marketing/*` | `modules/marketing/components/` | ✅ Já existe |
| `components/financeiro/*` | `modules/financeiro/components/` | ✅ Já existe |
| `components/estoque/*` | `modules/estoque/components/` | ⚠️ Mover |
| `components/producao/*` | `modules/producao/components/` | ⚠️ Mover |
| `components/precificacao/*` | `modules/precificacao/components/` | ⚠️ Mover |
| `components/precificacao-moveis/*` | `modules/precificacao-moveis/components/` | ⚠️ Mover |
| `components/hr/*` | `modules/rh/components/` | ⚠️ Mover |
| `components/logistica/*` | `modules/logistica/components/` | ⚠️ Mover |
| `components/gestao-interna/*` | `modules/gestao-interna/components/` | ⚠️ Mover |
| `components/comercial/*` | `modules/comercial/*/components/` | ⚠️ Mover |
| `components/configuracoes/*` | `modules/configuracoes/components/` | ⚠️ Mover |
| `components/admin/*` | `modules/sistema/components/admin/` | ⚠️ Mover |
| `components/common/*` | `core/ui/components/common/` | ⚠️ Mover |
| `components/forms/*` | `core/ui/components/forms/` | ⚠️ Mover |
| `components/layout/*` | `core/ui/Layout/` | ⚠️ Mover |
| `components/ui/*` | Manter (shadcn) | ✅ OK |

### 3. Hooks → Módulos

| Hook Atual | Destino | Ação |
|------------|---------|------|
| `hooks/useDashboardData.ts` | `modules/dashboard/hooks/` | ⚠️ Mover |
| `hooks/useSalesMetrics.ts` | `modules/comercial/vendas/hooks/` | ⚠️ Mover |
| `hooks/useNegocios.ts` | `modules/comercial/crm/hooks/` | ⚠️ Mover |
| `hooks/useMarketingCampaigns.ts` | `modules/marketing/hooks/` | ⚠️ Mover |
| `hooks/useFinancialExpenses.ts` | `modules/financeiro/hooks/` | ⚠️ Mover |
| `hooks/usePricingCalculation.ts` | `modules/precificacao/hooks/` | ⚠️ Mover |
| `hooks/useCurrentCompany.ts` | `core/hooks/` | ⚠️ Mover |
| `hooks/useScopes.ts` | `core/hooks/` | ⚠️ Mover |
| `hooks/useSidebarPreference.tsx` | `core/ui/hooks/` | ⚠️ Mover |
| `hooks/use-toast.ts` | Manter (shadcn) | ✅ OK |
| `hooks/use-mobile.tsx` | Manter (shadcn) | ✅ OK |

### 4. Lib → Core ou Módulos

| Lib Atual | Destino | Ação |
|-----------|---------|------|
| `lib/security/*` | `core/lib/security/` | ⚠️ Mover |
| `lib/observability/*` | `core/lib/observability/` | ⚠️ Mover |
| `lib/integrations/*` | `core/lib/integrations/` | ⚠️ Mover |
| `lib/constants/*` | `modules/{area}/constants/` | ⚠️ Distribuir |
| `lib/supabase-*.ts` | `core/lib/supabase/` | ⚠️ Mover |

---

## 🏗️ ESTRUTURA PROPOSTA

### Módulos a Criar

```
src/modules/
├── estoque/                   ← NOVO
│   ├── config/
│   ├── components/            ← Mover de components/estoque/
│   ├── hooks/
│   ├── pages/                ← Mover Dashboard.tsx
│   └── README.md
│
├── producao/                 ← NOVO
│   ├── config/
│   ├── components/           ← Mover de components/producao/
│   ├── hooks/
│   ├── pages/                ← Mover Producao.tsx
│   └── README.md
│
├── fornecedores/             ← NOVO
│   ├── config/
│   ├── components/           ← Mover de components/suppliers/
│   ├── hooks/
│   ├── pages/                ← Mover Fornecedores.tsx
│   └── README.md
│
├── rh/                       ← NOVO
│   ├── config/
│   ├── components/           ← Mover de components/hr/
│   ├── hooks/
│   ├── pages/                ← Mover RH.tsx
│   └── README.md
│
├── logistica/                ← NOVO
│   ├── config/
│   ├── components/           ← Mover de components/logistica/
│   ├── hooks/
│   ├── pages/                ← Mover Logistica.tsx
│   └── README.md
│
├── relatorios/               ← NOVO
│   ├── config/
│   ├── components/
│   ├── hooks/
│   ├── pages/                ← Mover Relatorios.tsx
│   └── README.md
│
├── precificacao/             ← NOVO
│   ├── config/
│   ├── components/           ← Mover de components/precificacao/
│   ├── hooks/                 ← Mover hooks relacionados
│   ├── pages/                 ← Mover Precificacao.tsx
│   └── README.md
│
├── precificacao-moveis/       ← NOVO
│   ├── config/
│   ├── components/           ← Mover de components/precificacao-moveis/
│   ├── hooks/
│   ├── pages/                 ← Mover PrecificacaoMoveis.tsx
│   └── README.md
│
└── gestao-interna/           ← NOVO
    ├── config/
    ├── components/            ← Mover de components/gestao-interna/
    ├── hooks/
    ├── pages/                 ← Mover GestaoInterna.tsx
    └── README.md
```

### Supermódulos a Criar

```
src/modules/
└── operacional/              ← NOVO Supermódulo
    ├── config/
    │   └── module.config.ts   ← Agrupa: estoque, producao, logistica
    ├── estoque/               ← Submódulo
    ├── producao/               ← Submódulo
    └── logistica/             ← Submódulo
```

---

## 📝 PLANO DE EXECUÇÃO

### Fase 1: Criar Estrutura de Módulos (2h)

#### 1.1. Criar Módulos Novos

```bash
# Para cada módulo novo:
mkdir -p src/modules/{nome-modulo}/{config,components,hooks,pages,types,utils}
```

**Módulos a criar**:
- estoque
- producao
- fornecedores
- rh
- logistica
- relatorios
- precificacao
- precificacao-moveis
- gestao-interna

#### 1.2. Criar Configurações Base

Para cada módulo, criar:
- `config/module.config.ts` - Config principal
- `config/menu.config.ts` - Menu items
- `config/settings.config.tsx` - Settings (se necessário)
- `config/index.ts` - Exports

**Template**: Copiar de `modules/__template__/config/`

### Fase 2: Mover Páginas (1h)

#### 2.1. Mover Páginas para Módulos

```bash
# Exemplo para Estoque
mv src/pages/Estoque.tsx src/modules/estoque/pages/EstoquePage.tsx
```

**Páginas a mover**:
- Estoque.tsx → modules/estoque/pages/
- Producao.tsx → modules/producao/pages/
- Fornecedores.tsx → modules/fornecedores/pages/
- RH.tsx → modules/rh/pages/
- Logistica.tsx → modules/logistica/pages/
- Relatorios.tsx → modules/relatorios/pages/
- Precificacao.tsx → modules/precificacao/pages/
- PrecificacaoMoveis.tsx → modules/precificacao-moveis/pages/
- GestaoInterna.tsx → modules/gestao-interna/pages/

#### 2.2. Atualizar Imports nas Páginas

Trocar imports de componentes/hooks para relativos ao módulo.

### Fase 3: Mover Componentes (2h)

#### 3.1. Mover Componentes por Área

```bash
# Exemplo para Estoque
mv src/components/estoque/* src/modules/estoque/components/
```

**Componentes a mover**:
- `components/estoque/*` → `modules/estoque/components/`
- `components/producao/*` → `modules/producao/components/`
- `components/precificacao/*` → `modules/precificacao/components/`
- `components/precificacao-moveis/*` → `modules/precificacao-moveis/components/`
- `components/hr/*` → `modules/rh/components/`
- `components/logistica/*` → `modules/logistica/components/`
- `components/gestao-interna/*` → `modules/gestao-interna/components/`
- `components/suppliers/*` → `modules/fornecedores/components/`
- `components/comercial/*` → `modules/comercial/*/components/` (distribuir)
- `components/configuracoes/*` → `modules/configuracoes/components/`
- `components/admin/*` → `modules/sistema/components/admin/`

#### 3.2. Componentes Compartilhados

- `components/common/*` → `core/ui/components/common/`
- `components/forms/*` → `core/ui/components/forms/`
- `components/layout/*` → `core/ui/Layout/` (verificar se já existe)

### Fase 4: Mover Hooks (1h)

#### 4.1. Mover Hooks para Módulos

```bash
# Exemplo
mv src/hooks/useDashboardData.ts src/modules/dashboard/hooks/
mv src/hooks/useSalesMetrics.ts src/modules/comercial/vendas/hooks/
```

#### 4.2. Hooks do Core

- `hooks/useCurrentCompany.ts` → `core/hooks/`
- `hooks/useScopes.ts` → `core/hooks/`
- `hooks/useSidebarPreference.tsx` → `core/ui/hooks/`

### Fase 5: Mover Lib (30min)

#### 5.1. Mover Lib para Core

```bash
mv src/lib/security src/core/lib/
mv src/lib/observability src/core/lib/
mv src/lib/integrations src/core/lib/
mv src/lib/supabase-*.ts src/core/lib/supabase/
```

### Fase 6: Atualizar App.tsx (1h)

#### 6.1. Remover Rotas Hardcoded

**Antes**:
```typescript
<Route path={ROUTES.ESTOQUE} element={
  <ProtectedRoute>
    <ModularLayout>
      <Estoque />
    </ModularLayout>
  </ProtectedRoute>
} />
```

**Depois**:
```typescript
// Rotas vêm automaticamente dos módulos via useDynamicRoutes()
{dynamicRoutes}
```

#### 6.2. Manter Apenas Rotas Públicas

```typescript
// Rotas públicas (sem layout)
<Route path="/" element={<Index />} />
<Route path="/auth" element={<Auth />} />
<Route path="/login" element={<Auth />} />
<Route path="/reset-password" element={<ResetPassword />} />

// Rotas protegidas vêm dos módulos automaticamente
{dynamicRoutes}

<Route path="*" element={<NotFound />} />
```

### Fase 7: Criar Supermódulos (30min)

#### 7.1. Criar Supermódulo Operacional

```typescript
// src/modules/operacional/config/module.config.ts
export const operacionalModuleConfig: ModuleConfig = {
  id: 'operacional',
  name: 'Operacional',
  description: 'Super módulo de operações: Estoque, Produção e Logística',
  
  database: {
    hasMigrations: true,
    requiresCore: true,
    submodules: [
      {
        id: 'estoque',
        name: 'Estoque',
        config: estoqueDatabaseConfig
      },
      {
        id: 'producao',
        name: 'Produção',
        config: producaoDatabaseConfig
      },
      {
        id: 'logistica',
        name: 'Logística',
        config: logisticaDatabaseConfig
      }
    ]
  },
  
  menu: [
    {
      id: 'operacional',
      label: 'Operacional',
      children: [
        { id: 'estoque', label: 'Estoque', path: '/estoque' },
        { id: 'producao', label: 'Produção', path: '/producao' },
        { id: 'logistica', label: 'Logística', path: '/logistica' }
      ]
    }
  ],
  
  order: 3,
  enabled: true
};
```

---

## ✅ CHECKLIST DE EXECUÇÃO

### Preparação
- [ ] Backup do código atual
- [ ] Criar branch `feature/modularizacao-src`
- [ ] Revisar estrutura de módulos existentes

### Fase 1: Estrutura
- [ ] Criar 9 módulos novos
- [ ] Criar configurações base (module.config.ts, menu.config.ts)
- [ ] Criar README.md para cada módulo

### Fase 2: Páginas
- [ ] Mover 9 páginas para módulos
- [ ] Atualizar imports nas páginas
- [ ] Adicionar rotas em module.config.ts

### Fase 3: Componentes
- [ ] Mover componentes por área
- [ ] Atualizar imports
- [ ] Criar index.ts em cada pasta

### Fase 4: Hooks
- [ ] Mover hooks para módulos
- [ ] Mover hooks do core
- [ ] Atualizar imports

### Fase 5: Lib
- [ ] Mover lib para core
- [ ] Atualizar imports
- [ ] Verificar que nada quebrou

### Fase 6: App.tsx
- [ ] Remover rotas hardcoded
- [ ] Usar apenas rotas dinâmicas
- [ ] Testar que tudo funciona

### Fase 7: Supermódulos
- [ ] Criar supermódulo operacional
- [ ] Agrupar módulos relacionados
- [ ] Testar instalação de database

### Validação
- [ ] Executar `npm run dev`
- [ ] Verificar que todas as rotas funcionam
- [ ] Verificar que menus aparecem
- [ ] Verificar que settings funcionam
- [ ] Executar `npm run build`
- [ ] Executar `npm run lint`

---

## 🎯 RESULTADO ESPERADO

### Antes ❌
```
src/
├── pages/          ← 20+ páginas soltas
├── components/     ← Componentes espalhados
├── hooks/          ← Hooks soltos
├── lib/            ← Lib misturada
└── App.tsx         ← 339 linhas, rotas hardcoded
```

### Depois ✅
```
src/
├── core/           ← Sistema core (já existe)
├── modules/        ← TODOS os módulos organizados
│   ├── dashboard/
│   ├── comercial/
│   ├── marketing/
│   ├── financeiro/
│   ├── estoque/    ← NOVO
│   ├── producao/    ← NOVO
│   ├── rh/          ← NOVO
│   └── ...
├── pages/          ← Apenas páginas públicas (Index, Auth)
├── components/     ← Apenas componentes globais (ui/)
├── hooks/          ← Apenas hooks globais (use-toast, etc)
└── App.tsx         ← ~50 linhas, apenas rotas dinâmicas
```

---

## 📊 ESTATÍSTICAS

### Arquivos a Mover

| Categoria | Quantidade | Destino |
|-----------|------------|---------|
| **Páginas** | 9 | `modules/{nome}/pages/` |
| **Componentes** | ~100 | `modules/{area}/components/` |
| **Hooks** | ~15 | `modules/{area}/hooks/` |
| **Lib** | ~10 | `core/lib/` |

**Total**: ~134 arquivos a reorganizar

---

## ⚠️ AVISOS IMPORTANTES

### 1. Imports Relativos
- Atualizar TODOS os imports após mover arquivos
- Usar imports relativos dentro do módulo
- Usar `@/core/*` para imports do core
- Usar `@/modules/{modulo}/*` para imports de outros módulos (evitar!)

### 2. Rotas
- Todas as rotas devem vir de `module.config.routes`
- Nenhuma rota hardcoded no App.tsx
- Usar lazy loading para performance

### 3. Auto-Contenção
- Cada módulo deve ser 100% auto-contido
- Não importar de outros módulos
- Usar apenas core e integrações compartilhadas

### 4. Database
- Criar `database/config.ts` para módulos que usam BD
- Seguir padrão de submódulos para supermódulos

---

## 🚀 PRÓXIMOS PASSOS

1. **Revisar** este plano
2. **Aprovar** estrutura proposta
3. **Executar** fase por fase
4. **Validar** que tudo funciona
5. **Documentar** nova estrutura

---

**Criado**: 06/11/2025  
**Status**: Aguardando Aprovação





