# 🏢 Módulo Gestão

Módulo 100% auto contido para gestão e BI do sistema.

## 📁 Estrutura

```
src/modules/gestao/
├── config/
│   ├── menu.config.ts       # Configuração do menu
│   └── module.config.ts     # Rotas e metadados
├── hooks/                   # 4 hooks internos
│   ├── useManagement.ts
│   ├── useSecurityMetrics.ts
│   ├── useAuditLogs.ts
│   ├── useSystemHealth.ts
│   └── index.ts
├── components/              # 3+ components internos
│   ├── management/
│   │   └── BIOverview.tsx
│   ├── security/
│   │   └── SecurityAudit.tsx
│   └── SystemHealthDashboard.tsx
└── pages/
    ├── Gestao.tsx           # Página principal
    └── index.ts
```

## ✨ Funcionalidades

- 📊 BI e Analytics
- 🔒 Auditoria de Segurança
- 📝 Logs de Auditoria
- 💚 Health Check do Sistema
- 📈 Métricas de Gestão

## 🚀 Como Usar

### Importar Hooks

```typescript
import { useSecurityMetrics } from '../hooks';
```

### Importar Components

```typescript
import { BIOverview } from '../components/management/BIOverview';
```

## 🔗 Dependências

- `@/core/*` - Infraestrutura core
- `@/shared/*` - Componentes compartilhados

## 📦 Portabilidade

Este módulo é 100% auto contido e pode ser copiado para outro projeto.
