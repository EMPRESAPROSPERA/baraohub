# Módulo Marketing - 100% Auto Contido

**Status:** ✅ AUTO CONTIDO  
**Versão:** 1.0.0  
**Ordem:** 5

---

## 📦 Estrutura do Módulo

```
src/modules/marketing/
├── config/
│   ├── menu.config.ts       → Configuração do menu
│   ├── module.config.ts     → Configuração principal (rotas, lazy load)
│   └── index.ts
├── hooks/
│   ├── useMarketingCampaigns.ts      → CRUD de campanhas
│   ├── useCampaigns.ts               → Re-exports otimizados
│   ├── useCampaignCreation.ts        → Criação de campanhas
│   ├── useMarketingCampaignsOptimized.ts
│   └── index.ts
├── components/
│   └── marketing/
│       ├── MarketingCampaignsManager.tsx
│       ├── CampaignSyncPanel.tsx
│       ├── AdvancedAnalytics.tsx
│       ├── CreativeManager.tsx
│       ├── ApiCredentialsDialog.tsx
│       ├── MarketingPermissionGuard.tsx
│       └── ... (27 components)
├── pages/
│   ├── Marketing.tsx
│   └── index.ts
├── types/
│   └── index.ts
└── README.md (este arquivo)
```

---

## 🚀 Como Usar

### Importar Components

```typescript
import { CampaignList, CampaignMetrics } from '@/modules/marketing/components';
```

### Importar Hooks

```typescript
import { useCampaigns, useCreateCampaign } from '@/modules/marketing/hooks';
```

### Acessar Página

```typescript
// Rota: /marketing
// Componente lazy carregado automaticamente
```

---

## 🔗 Dependências Externas

### Core (Permitidas)

- `@/core/page-system` → StandardPage
- `@/components/ui/*` → Componentes UI base (shadcn)
- `@/integrations/supabase/client` → Cliente Supabase

### Hooks Compartilhados (Permitidos)

- `@/hooks/use-toast` → Toast notifications
- `react-router-dom` → Navegação

---

## ✅ Auto-Contenção

- ✅ Hooks próprios em `./hooks/`
- ✅ Components próprios em `./components/`
- ✅ Pages próprias em `./pages/`
- ✅ Zero dependência de código global
- ✅ 100% portável para outros projetos

---

## 🎯 Funcionalidades

1. **Gestão de Campanhas**
   - Criar/editar/excluir campanhas
   - Multi-canal (Google, Meta, Orgânico)
   - Metas e KPIs

2. **Criativos**
   - Gerenciamento de criativos
   - Workflow de aprovação
   - Histórico de versões

3. **Analytics**
   - Métricas de performance
   - ROI e CPL
   - Insights avançados

4. **Sincronização**
   - Sync com Meta Ads
   - Sync com Google Ads
   - Credenciais de API

---

## 🔐 Permissões

Nível de acesso necessário: **3** (Marketing ou superior)

---

**Última atualização:** 15/10/2025
