# 📋 GUIA DE MODULARIZAÇÃO MANUAL DO SRC/

**Data**: 06/11/2025  
**Modo**: Manual (você executa quando quiser)

---

## 🎯 OBJETIVO

Transformar `src/` em estrutura 100% modular seguindo o padrão dos módulos existentes, mas **você executa manualmente** quando quiser.

---

## 📚 ENTENDENDO O PADRÃO

### Como Funciona um Módulo

Cada módulo segue esta estrutura:

```
src/modules/{nome-modulo}/
├── config/
│   ├── module.config.ts      ← Config principal (OBRIGATÓRIO)
│   ├── menu.config.ts        ← Itens de menu (OBRIGATÓRIO)
│   ├── settings.config.tsx   ← Settings (OBRIGATÓRIO - pode ser [])
│   └── index.ts              ← Exports (OBRIGATÓRIO)
│
├── components/               ← Componentes do módulo
├── hooks/                    ← Hooks do módulo
├── services/                  ← Lógica de negócio
├── pages/                     ← Páginas (lazy loaded)
├── types/                     ← Tipos TypeScript
├── utils/                     ← Utilitários
└── README.md                  ← Documentação
```

### Auto-Discovery

O Core descobre módulos automaticamente via:

```typescript
// src/core/bootstrap/registerModules.ts
const moduleConfigs = import.meta.glob(
  '/src/modules/*/config/index.ts',
  { eager: true }
);
```

**IMPORTANTE**: Basta criar a pasta e o `config/index.ts` que o módulo é descoberto!

### Rotas Dinâmicas

Rotas são definidas em `module.config.ts`:

```typescript
export const meuModuloConfig: ModuleConfig = {
  id: 'meu-modulo',
  name: 'Meu Módulo',
  routes: [
    {
      path: '/meu-modulo',
      component: lazy(() => import('../pages/MinhaPage')),
      requiresAuth: true,
      useLayout: true
    }
  ]
};
```

O `App.tsx` usa `useDynamicRoutes()` que registra todas as rotas automaticamente.

---

## 🏗️ COMO CRIAR UM MÓDULO (Passo a Passo)

### Passo 1: Criar Estrutura de Pastas

```bash
mkdir -p src/modules/estoque/{config,components,hooks,pages,types,utils}
```

### Passo 2: Criar Configurações

#### 2.1. `config/module.config.ts`

```typescript
import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { estoqueMenuConfig } from './menu.config';
import { estoqueSettingsConfig } from './settings.config';

// Lazy load da página
const EstoquePage = lazy(() => import('../pages/EstoquePage'));

export const estoqueModuleConfig: ModuleConfig = {
  id: 'estoque',
  name: 'Estoque',
  version: '1.0.0',
  description: 'Gestão de estoque e inventário',
  
  // Rotas que este módulo adiciona
  routes: [
    {
      path: '/estoque',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    }
  ],
  
  // Menu items
  menu: estoqueMenuConfig,
  
  // Settings (pode ser array vazio [])
  settings: estoqueSettingsConfig,
  
  order: 5,
  enabled: true
};

export default estoqueModuleConfig;
```

#### 2.2. `config/menu.config.ts`

```typescript
import { MenuItemConfig } from '@/core/systems/module-loader';
import { Package } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const estoqueMenuConfig: MenuItemConfig[] = [
  {
    id: 'estoque',
    label: 'Estoque',
    path: '/estoque',
    icon: Package,
    description: 'Gestão de estoque',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('estoque', permissions);
    },
    order: 5
  }
];
```

#### 2.3. `config/settings.config.tsx`

```typescript
import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Settings } from 'lucide-react';

// Se não tiver settings, exportar array vazio:
export const estoqueSettingsConfig: SettingsPageConfig[] = [];

// OU se tiver settings:
// import { EstoqueSettings } from '../settings/components/EstoqueSettings';
// export const estoqueSettingsConfig: SettingsPageConfig[] = [
//   {
//     id: 'estoque-general',
//     label: 'Configurações de Estoque',
//     icon: Settings,
//     component: EstoqueSettings,
//     category: 'Estoque',
//     order: 10
//   }
// ];
```

#### 2.4. `config/index.ts`

```typescript
export { estoqueModuleConfig } from './module.config';
export { estoqueMenuConfig } from './menu.config';
export { estoqueSettingsConfig } from './settings.config';
```

### Passo 3: Mover Página

```bash
# Mover página
mv src/pages/Estoque.tsx src/modules/estoque/pages/EstoquePage.tsx

# Atualizar imports na página
# Trocar imports de componentes/hooks para relativos ou @/modules/estoque/
```

### Passo 4: Mover Componentes

```bash
# Mover componentes
mv src/components/estoque/* src/modules/estoque/components/

# Criar index.ts
echo "export * from './QRCodeScanner';" > src/modules/estoque/components/index.ts
echo "export * from './StockDeductionForm';" >> src/modules/estoque/components/index.ts
# ... adicionar todos os componentes
```

### Passo 5: Mover Hooks

```bash
# Se houver hooks específicos de estoque
mv src/hooks/useEstoque.ts src/modules/estoque/hooks/ 2>/dev/null || true

# Criar index.ts
echo "export * from './useEstoque';" > src/modules/estoque/hooks/index.ts
```

### Passo 6: Atualizar Imports

**Na página** (`EstoquePage.tsx`):

```typescript
// ANTES
import QRCodeScanner from "@/components/estoque/QRCodeScanner";
import { useCompanyScope } from "@/hooks/useCompanyScope";

// DEPOIS
import { QRCodeScanner } from "../components";
import { useCompanyScope } from "@/hooks/useCompanyScope"; // Hook global, manter
```

**Nos componentes**:

```typescript
// ANTES
import { Button } from "@/components/ui/button";

// DEPOIS (se componente UI do core)
import { Button } from "@/core/ui/library/button";

// OU (se componente shadcn)
import { Button } from "@/components/ui/button"; // Manter
```

### Passo 7: Remover Rota do App.tsx

**ANTES**:
```typescript
<Route path={ROUTES.ESTOQUE} element={
  <ProtectedRoute>
    <ModularLayout>
      <Estoque />
    </ModularLayout>
  </ProtectedRoute>
} />
```

**DEPOIS**: 
- Remover completamente (rota vem do módulo automaticamente)
- Remover import: `const Estoque = lazy(...)`

### Passo 8: Testar

```bash
npm run dev
# Verificar que rota /estoque funciona
# Verificar que menu aparece
# Verificar que não há erros no console
```

---

## 📋 CHECKLIST POR MÓDULO

Para cada módulo que você criar:

### Estrutura
- [ ] Criar pastas: `config/`, `components/`, `hooks/`, `pages/`
- [ ] Criar `config/module.config.ts`
- [ ] Criar `config/menu.config.ts`
- [ ] Criar `config/settings.config.tsx`
- [ ] Criar `config/index.ts`

### Conteúdo
- [ ] Mover página de `src/pages/` para `modules/{nome}/pages/`
- [ ] Mover componentes de `src/components/{area}/` para `modules/{nome}/components/`
- [ ] Mover hooks de `src/hooks/` para `modules/{nome}/hooks/` (se específicos)

### Configuração
- [ ] Definir rotas em `module.config.ts`
- [ ] Definir menu em `menu.config.ts`
- [ ] Definir settings em `settings.config.tsx` (ou `[]`)

### Imports
- [ ] Atualizar imports na página
- [ ] Atualizar imports nos componentes
- [ ] Criar `index.ts` em cada pasta

### App.tsx
- [ ] Remover rota hardcoded
- [ ] Remover import lazy da página
- [ ] Verificar que `useDynamicRoutes()` está sendo usado

### Validação
- [ ] Executar `npm run dev`
- [ ] Testar rota funciona
- [ ] Testar menu aparece
- [ ] Verificar console sem erros
- [ ] Executar `npm run build`

---

## 🗺️ MAPEAMENTO COMPLETO

### Módulos a Criar

| Módulo | Página | Componentes | Hooks | Menu Path |
|--------|--------|-------------|-------|-----------|
| **estoque** | Estoque.tsx | components/estoque/* | - | /estoque |
| **producao** | Producao.tsx | components/producao/* | - | /producao |
| **fornecedores** | Fornecedores.tsx | components/suppliers/* | - | /fornecedores |
| **rh** | RH.tsx | components/hr/* | - | /rh |
| **logistica** | Logistica.tsx | components/logistica/* | - | /logistica |
| **relatorios** | Relatorios.tsx | - | - | /relatorios |
| **precificacao** | Precificacao.tsx | components/precificacao/* | usePricing* | /precificacao |
| **precificacao-moveis** | PrecificacaoMoveis.tsx | components/precificacao-moveis/* | - | /precificacao-moveis |
| **gestao-interna** | GestaoInterna.tsx | components/gestao-interna/* | - | /gestao-interna |

---

## 📝 TEMPLATES PRONTOS

Todos os templates estão em `src/modules/__template__/`. Você pode:

1. **Copiar template completo**:
```bash
cp -r src/modules/__template__ src/modules/estoque
```

2. **Renomear exports**:
```bash
# Trocar "template" por "estoque" em todos os arquivos
# Usar busca e substituição no editor
```

3. **Ajustar configurações**:
- Editar `module.config.ts` com dados do módulo
- Editar `menu.config.ts` com itens de menu
- Editar `settings.config.tsx` com settings (ou deixar `[]`)

---

## 🎯 EXEMPLO COMPLETO: Módulo Estoque

Vou criar os arquivos de exemplo para você usar como referência:

### 1. `src/modules/estoque/config/module.config.ts`

```typescript
import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { estoqueMenuConfig } from './menu.config';
import { estoqueSettingsConfig } from './settings.config';

const EstoquePage = lazy(() => import('../pages/EstoquePage'));

export const estoqueModuleConfig: ModuleConfig = {
  id: 'estoque',
  name: 'Estoque',
  version: '1.0.0',
  description: 'Gestão de estoque e inventário',
  
  routes: [
    {
      path: '/estoque',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    }
  ],
  
  menu: estoqueMenuConfig,
  settings: estoqueSettingsConfig,
  order: 5,
  enabled: true
};

export default estoqueModuleConfig;
```

### 2. `src/modules/estoque/config/menu.config.ts`

```typescript
import { MenuItemConfig } from '@/core/systems/module-loader';
import { Package } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const estoqueMenuConfig: MenuItemConfig[] = [
  {
    id: 'estoque',
    label: 'Estoque',
    path: '/estoque',
    icon: Package,
    description: 'Gestão de estoque e inventário',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('estoque', permissions);
    },
    order: 5
  }
];
```

### 3. `src/modules/estoque/config/settings.config.tsx`

```typescript
import { SettingsPageConfig } from '@/core/systems/module-loader';

export const estoqueSettingsConfig: SettingsPageConfig[] = [];
```

### 4. `src/modules/estoque/config/index.ts`

```typescript
export { estoqueModuleConfig } from './module.config';
export { estoqueMenuConfig } from './menu.config';
export { estoqueSettingsConfig } from './settings.config';
```

---

## 🔄 PROCESSO RECOMENDADO

### Ordem de Execução

1. **Um módulo por vez** (não fazer tudo de uma vez)
2. **Começar pelo mais simples** (ex: relatorios)
3. **Testar completamente** antes de passar para o próximo
4. **Fazer commit** após cada módulo funcionando

### Exemplo: Começar com Relatórios

1. Criar estrutura
2. Criar configs básicos
3. Mover página
4. Atualizar App.tsx
5. Testar
6. Commit: `feat(modules): adicionar módulo relatorios`

---

## ⚠️ AVISOS IMPORTANTES

### 1. Imports Relativos vs Absolutos

**Dentro do módulo**:
```typescript
// ✅ BOM: Import relativo
import { Component } from '../components';

// ✅ BOM: Import do core
import { StandardPage } from '@/core/page-system';

// ❌ RUIM: Import de outro módulo
import { X } from '@/modules/outro-modulo';
```

### 2. Auto-Contenção

Cada módulo deve ser **100% auto-contido**:
- ✅ Pode importar do `@/core/*`
- ✅ Pode importar de `@/integrations/*`
- ✅ Pode importar de `@/components/ui/*` (shadcn)
- ❌ NÃO pode importar de outros módulos
- ❌ NÃO pode importar de `@/shared/*` (usar componentes próprios)

### 3. Rotas

- Todas as rotas vêm de `module.config.routes`
- Nenhuma rota hardcoded no App.tsx
- Usar lazy loading para performance

---

## 📚 REFERÊNCIAS

- **Template**: `src/modules/__template__/`
- **Exemplo Completo**: `src/modules/dashboard/`
- **Supermódulo**: `src/modules/comercial/`
- **Documentação**: `src/modules/README.md`
- **Core Docs**: `src/core/docs/guides/CRIAR_FUNCIONALIDADES.md`

---

## 🎯 RESUMO

**O que você precisa fazer**:

1. ✅ Criar estrutura de pastas para cada módulo
2. ✅ Criar 4 arquivos de config (module, menu, settings, index)
3. ✅ Mover página de `src/pages/` para módulo
4. ✅ Mover componentes para módulo
5. ✅ Mover hooks para módulo (se específicos)
6. ✅ Atualizar imports
7. ✅ Remover rota do App.tsx
8. ✅ Testar

**Quando você quiser fazer**: Execute quando quiser, no seu ritmo!

---

**Criado**: 06/11/2025  
**Modo**: Manual (você executa)





