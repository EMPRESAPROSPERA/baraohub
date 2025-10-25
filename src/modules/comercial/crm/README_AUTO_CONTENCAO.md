# 📦 Módulo CRM - 100% Auto-Contido

**Status**: ✅ Pronto para ser copiado para outros projetos

---

## ✅ Dependências Permitidas (Lista Branca)

Este módulo pode importar APENAS de:

```typescript
// ✅ PERMITIDO - Infraestrutura do Projeto
import { ... } from '@/core/*';                  // Sistema de auth, debug, users, page-system
import { ... } from '@/integrations/supabase/*'; // SDK Supabase
import { ... } from '@/components/ui/*';         // shadcn/ui components
import { ... } from '@/hooks/use-toast';         // Toast notifications
import { ... } from '@/routes/paths';            // Constantes de rotas
import { ... } from '@/types';                   // Tipos globais (Negocio, Stage, etc)

// ✅ PERMITIDO - Pacotes NPM
import { ... } from 'react';
import { ... } from '@tanstack/react-query';
import { ... } from 'sonner';
// ... outros pacotes npm

// ✅ PERMITIDO - Imports internos relativos
import { ... } from './components/...';
import { ... } from '../hooks/...';
import { ... } from '../services/...';
```

---

## ❌ Dependências Proibidas

```typescript
// ❌ PROIBIDO - Devem ser internalizados
import { ... } from '@/shared/*';              // Usar ./components/shared/
import { ... } from '@/utils/*';               // Usar ./utils/
import { ... } from '@/modules/{outro}/*';     // Sem dependências entre módulos
```

---

## 📂 Estrutura do Módulo

```
src/modules/comercial/crm/
├── components/
│   ├── shared/              ⭐ Componentes antes em @/shared/
│   │   ├── UnifiedClientDetailsModal/
│   │   ├── TagManager.tsx
│   │   ├── OptimizedImportPreview.tsx
│   │   └── StageSuggestionModal.tsx
│   ├── forms/               ⭐ Formulários internalizados
│   │   └── CreateNegocioForm/
│   ├── kanban/              (componentes do kanban)
│   ├── deal/                (deal actions, metrics)
│   ├── settings/            (gerenciamento de funis)
│   └── ... (outros)
├── hooks/                   (36 hooks)
│   ├── useCRMKanban.ts     ⭐ Hook orquestrador
│   ├── useNegociosList.ts  ⭐ Listagem com real-time
│   ├── useNegocioMutations.ts ⭐ CRUD operations
│   ├── useImportedLeads.ts ⭐ Antes em @/shared/
│   ├── useExcelExport.ts   ⭐ Antes em @/shared/
│   ├── useTags.ts          ⭐ Antes em @/shared/
│   └── ... (outros)
├── services/
│   ├── NegociosService.ts  ⭐ Serviço unificado
│   └── DealServiceAdapter.ts
├── utils/                   ⭐ Antes em @/utils/
│   ├── formatters.ts       (formatação de dados)
│   ├── formatUtils.ts      (utils de formato)
│   ├── stageNormalizer.ts  (normalização)
│   └── validationUtils.ts  (validações)
├── types/                   ⭐ Tipos específicos
│   ├── PropostaClienteData.ts
│   ├── conversations.ts
│   └── index.ts
├── pages/
│   ├── CRMPage.tsx
│   └── CRMSettings.tsx
├── database/               (schemas, migrations, seeds)
└── config/                 (configurações do módulo)
```

---

## 🎯 Regras de Auto-Contenção

### O que FICA no Core (Compartilhado)
- ✅ **@/core/auth/** - Sistema de autenticação
- ✅ **@/core/debug-control** - Sistema de debug
- ✅ **@/core/users/** - Gestão de usuários e roles
- ✅ **@/core/page-system** - Sistema de páginas
- ✅ **@/routes/** - Rotas da aplicação
- ✅ **@/types** - Tipos globais básicos

### O que VAI para Dentro do Módulo
- ⭐ **Componentes de @/shared/** → `./components/shared/`
- ⭐ **Hooks de @/shared/** → `./hooks/`
- ⭐ **Utils de @/utils/** → `./utils/`
- ⭐ **Tipos específicos** → `./types/`

### O que é PROIBIDO
- ❌ **Imports de @/shared/**
- ❌ **Imports de @/utils/**
- ❌ **Dependências de outros módulos**

---

## 📦 Como Copiar para Outro Projeto

Para copiar este módulo para `baron-uni-nexus`:

### 1. Copiar o módulo
```bash
cp -r src/modules/comercial/crm /baron-uni-nexus/src/modules/
```

### 2. Garantir que o projeto destino tem:
```
✅ @/core/                 (sistema core completo)
✅ @/integrations/supabase/
✅ @/components/ui/        (shadcn/ui)
✅ @/hooks/use-toast
✅ @/routes/paths
✅ @/types                 (Negocio, Stage, etc)
```

### 3. Instalar dependências npm
```bash
npm install @tanstack/react-query @supabase/supabase-js @hello-pangea/dnd sonner xlsx
```

---

## ✅ Status de Validação

- ✅ Sem imports de @/shared/
- ✅ Sem imports de @/utils/
- ✅ Core mantido em @/core/ (permitido)
- ✅ Routes mantido em @/routes/ (permitido)
- ✅ Tipos globais em @/types (permitido)
- ✅ 0 erros de linter
- ✅ Pronto para produção


