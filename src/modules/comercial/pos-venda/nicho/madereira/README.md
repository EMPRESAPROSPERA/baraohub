# 📞 Módulo Pós-Venda

Módulo 100% auto contido para gestão completa de pós-venda.

## 📁 Estrutura

```
src/modules/pos-venda/
├── config/
│   ├── menu.config.ts       # Configuração do menu
│   └── module.config.ts     # Rotas e metadados
├── hooks/                   # 9 hooks internos
│   ├── usePostSale.ts
│   ├── usePostSaleClients.ts
│   ├── usePostSaleImport.ts
│   ├── useRealPostSaleImport.ts
│   ├── usePosVendaIntegration.ts
│   ├── useAssignParceiroVendedor.ts
│   ├── useClientActions.ts
│   ├── useUpdateCancellationRequest.ts
│   ├── useParceiroToVendas.ts
│   └── index.ts
├── components/              # 18 components internos
│   └── postsale/
│       ├── AssignParceiroVendedorModal.tsx
│       ├── CancellationDetailModal.tsx
│       ├── CancellationManager.tsx
│       ├── CancellationRequestModal.tsx
│       ├── ClientActionModals.tsx
│       ├── ClientCard.tsx
│       ├── ClientDetailsPopup.tsx
│       ├── ClientPortfolioFilters.tsx
│       ├── ClientPortfolioKanban.tsx
│       ├── ClientSegmentationModal.tsx
│       ├── ClientsTable.tsx
│       ├── ClientTimelineModal.tsx
│       ├── ClientTimelinePopup.tsx
│       ├── ImportResultsSummary.tsx
│       ├── IniciarAtendimentoModal.tsx
│       ├── PostSaleImportModal.tsx
│       ├── PostSaleTimeline.tsx
│       └── ProcessCancellationModal.tsx
└── pages/
    ├── PosVenda.tsx         # Página principal
    └── index.ts
```

## ✨ Funcionalidades

- 👥 Gestão de carteira de clientes
- 🔄 Importação de base
- 🚫 Gerenciamento de cancelamentos
- 📊 Visualização Kanban
- ⏱️ Timeline de interações
- 🎯 Segmentação de clientes
- 👨‍💼 Atribuição de parceiros/vendedores
- 📈 Métricas de pós-venda

## 🚀 Como Usar

### Importar Hooks

```typescript
import { usePostSaleClients } from '../hooks';
```

### Importar Components

```typescript
import { ClientPortfolioKanban } from '../components/postsale/ClientPortfolioKanban';
```

## 🔗 Dependências

- `@/core/*` - Infraestrutura core
- `@/shared/*` - Componentes compartilhados

## 📦 Portabilidade

Este módulo é 100% auto contido e pode ser copiado para outro projeto.
