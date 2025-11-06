# 🤝 Módulo Comercial/CRM

Módulo 100% auto contido para gestão completa de CRM.

## 📁 Estrutura

```
src/modules/comercial/crm/
├── config/
│   ├── menu.config.ts       # Configuração do menu
│   └── module.config.ts     # Rotas e metadados
├── hooks/                   # 20 hooks internos
│   ├── useNegocios.ts
│   ├── useNegocio.ts
│   ├── useFunnels.ts
│   ├── useFunnelStages.ts
│   ├── useAvailableFunnels.ts
│   ├── useCompanies.ts
│   ├── useSecureCompanies.ts
│   ├── useTasks.ts
│   ├── useScheduledContacts.ts
│   ├── useProposals.ts
│   ├── useActivityLog.ts
│   ├── useCRMIntegration.ts
│   ├── useNegociosHealthCheck.ts
│   ├── useNegocioStageMapping.ts
│   ├── useNegocioStageSync.ts
│   ├── useStageMapping.ts
│   ├── useStageValidation.ts
│   ├── useCreateDefaultFunnelStages.ts
│   ├── useCreateNegocioFromConversation.ts
│   ├── useStageSimilarity.ts
│   └── index.ts
├── components/              # 25+ components internos
│   ├── kanban/
│   ├── deal/
│   ├── modals/
│   ├── timeline/
│   └── settings/
└── pages/
    ├── CRM.tsx              # Página principal
    └── index.ts
```

## ✨ Funcionalidades

- 📋 Kanban de negócios
- 🎯 Gestão de funis
- 📊 Estágios customizáveis
- 🏢 Gestão de empresas
- ✅ Tarefas e follow-ups
- 📅 Agendamentos
- 💼 Propostas
- 📈 Relatórios de atividades
- 🔄 Sincronização automática

## 🚀 Como Usar

### Importar Hooks

```typescript
import { useNegocios, useFunnels } from '../hooks';
```

### Importar Components

```typescript
import { RefactoredKanban } from '../components/kanban/RefactoredKanban';
```

## 🔗 Dependências

- `@/core/*` - Infraestrutura core
- `@/shared/*` - Componentes compartilhados

## 📦 Portabilidade

Este módulo é 100% auto contido e pode ser copiado para outro projeto.
