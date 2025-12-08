# 📊 Módulo Dashboard

Módulo 100% auto contido para dashboard central do sistema.

## 📁 Estrutura

```
src/modules/dashboard/
├── config/
│   ├── menu.config.ts       # Configuração do menu
│   └── module.config.ts     # Rotas e metadados
├── hooks/                   # 2 hooks internos
│   ├── useDashboardMetrics.ts
│   ├── useEnhancedDashboardMetrics.ts
│   └── index.ts
├── components/              # 5 components internos
│   └── dashboard/
│       ├── DashboardGraph.tsx
│       ├── EnhancedDashboard.tsx
│       ├── ErrorBoundary.tsx
│       ├── MetricCard.tsx
│       └── RecentActivity.tsx
└── pages/
    ├── Index.tsx            # Página principal
    └── index.ts
```

## ✨ Funcionalidades

- 📈 Métricas em tempo real
- 📊 Gráficos interativos
- 🎯 KPIs principais
- ⏱️ Atividades recentes
- 🔄 Atualizações automáticas
- 📱 Responsivo

## 🚀 Como Usar

### Importar Hooks

```typescript
import { useDashboardMetrics } from '../hooks';
```

### Importar Components

```typescript
import { EnhancedDashboard } from '../components/dashboard/EnhancedDashboard';
```

## 🔗 Dependências

- `@/core/*` - Infraestrutura core
- `@/shared/*` - Componentes compartilhados

## 📦 Portabilidade

Este módulo é 100% auto contido e pode ser copiado para outro projeto.
