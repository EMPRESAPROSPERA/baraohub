# 💬 Módulo Comercial/Atendimento

Módulo 100% auto contido para atendimento ao cliente via WhatsApp.

## 📁 Estrutura

```
src/modules/comercial/atendimento/
├── config/
│   ├── menu.config.ts       # Configuração do menu
│   └── module.config.ts     # Rotas e metadados
├── hooks/                   # 8 hooks internos
│   ├── useConversations.ts
│   ├── useConversationActions.ts
│   ├── useConversationsSegmented.ts
│   ├── useConversationCompanies.ts
│   ├── useAssumeConversation.ts
│   ├── usePendingMessages.ts
│   ├── useUpdateConversationSummary.ts
│   ├── usePaginatedConversations.ts
│   └── index.ts
├── components/              # 10+ components internos
│   ├── conversation/
│   ├── message/
│   ├── business/
│   ├── integration/
│   └── modals/
└── pages/
    ├── AtendimentoLive.tsx  # Página principal
    └── index.ts
```

## ✨ Funcionalidades

- 💬 Chat em tempo real
- 📱 Integração WhatsApp
- 🎯 Segmentação de conversas
- 👤 Assumir atendimento
- 📝 Resumos automáticos
- 🏢 Vinculação com empresas
- 🔄 Criar negócios do chat
- 📊 Fila de atendimento

## 🚀 Como Usar

### Importar Hooks

```typescript
import { useConversations } from '../hooks';
```

### Importar Components

```typescript
import { ConversationList } from '../components/conversation/ConversationList';
```

## 🔗 Dependências

- `@/core/*` - Infraestrutura core
- `@/shared/*` - Componentes compartilhados

## 📦 Portabilidade

Este módulo é 100% auto contido e pode ser copiado para outro projeto.
