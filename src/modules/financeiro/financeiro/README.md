# 💰 Módulo Financeiro

Módulo 100% auto contido para gestão financeira completa.

## 📁 Estrutura

```
src/modules/financeiro/
├── config/
│   ├── menu.config.ts       # Configuração do menu
│   └── module.config.ts     # Rotas e metadados
├── hooks/                   # 5 hooks internos
│   ├── useFinancialMetrics.ts
│   ├── useFinancialCategories.ts
│   ├── useFinancialTransactions.ts
│   ├── useFinancialReports.ts
│   ├── useCostCenters.ts
│   └── index.ts
├── components/              # 10 components internos
│   └── financial/
│       ├── CashFlowChart.tsx
│       ├── CategoryManager.tsx
│       ├── CostCenterManager.tsx
│       ├── DREReport.tsx
│       ├── FinancialChart.tsx
│       ├── FinancialFilters.tsx
│       ├── FinancialMetricCard.tsx
│       ├── TransactionForm.tsx
│       ├── TransactionsList.tsx
│       └── ExportUtils.ts
└── pages/
    ├── Financeiro.tsx       # Página principal
    └── index.ts
```

## ✨ Funcionalidades

- 📊 Métricas financeiras em tempo real
- 💸 Gestão de transações
- 📈 Relatórios DRE
- 🏷️ Categorias customizáveis
- 🎯 Centros de custo
- 📉 Gráficos de fluxo de caixa
- 📤 Exportação de dados

## 🚀 Como Usar

### Importar Hooks

```typescript
import { useFinancialMetrics } from '../hooks';
```

### Importar Components

```typescript
import { CashFlowChart } from '../components/financial/CashFlowChart';
```

## 🔗 Dependências

- `@/core/*` - Infraestrutura core
- `@/shared/*` - Componentes compartilhados

## 📦 Portabilidade

Este módulo é 100% auto contido e pode ser copiado para outro projeto:

```bash
cp -r src/modules/financeiro novo-projeto/src/modules/
cp -r src/core novo-projeto/src/
cp -r src/shared novo-projeto/src/
```
