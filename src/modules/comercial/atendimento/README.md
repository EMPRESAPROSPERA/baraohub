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

### Chat e Atendimento
- 💬 Chat em tempo real
- 📱 Integração WhatsApp via Evolution API
- 🎯 Segmentação de conversas
- 👤 Assumir atendimento
- 📝 Resumos automáticos
- 🏢 Vinculação com empresas
- 🔄 Criar negócios do chat
- 📊 Fila de atendimento

### Setup N8N (Novo)
- 🔧 **Setup completo via N8N** com 6 etapas automatizadas
- 📊 **Progresso em tempo real** com barra de progresso
- 📇 **Importação de contatos otimizada** (batch inserts 10x mais rápido)
- 🚀 **Sem limite de contatos** - suporta milhares/milhões
- 🔄 **Paginação automática** para exibir todos os contatos
- ⚡ **Realtime updates** via Supabase Realtime
- 🛡️ **Proteção de dados** - não deleta contatos em importações parciais
- 🔁 **Reativação de contatos** com um clique

## 🚀 Como Usar

### Setup WhatsApp (Novo)

Ver [Guia Rápido de Importação](./QUICK_START_IMPORT.md) para:
- Configurar N8N
- Criar instância WhatsApp
- Importar contatos com progresso em tempo real
- Gerenciar contatos ativos/inativos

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

---

## 📚 Documentação Completa

### Guias de Uso
- [🚀 Guia Rápido de Importação](./QUICK_START_IMPORT.md) - Como importar contatos em 4 passos
- [📦 Guia de Instalação](./database/INSTALLATION_GUIDE.md) - Instalação completa do módulo

### Documentação Técnica
- [📊 Database Schema](./database/README.md) - Estrutura completa do banco
- [⚡ Otimizações de Performance](./database/PERFORMANCE_OPTIMIZATIONS.md) - Batch processing e progresso real-time
- [🔧 Resumo Técnico](./database/TECHNICAL_SUMMARY.md) - Implementação detalhada
- [📝 Changelog](./database/CHANGELOG.md) - Histórico de mudanças

### Migrations
- [✅ Migration 015 - Resumo](./database/MIGRATION_015_SUMMARY.md) - Status da última migration
- [🔍 Verificação Pós-Instalação](./database/POST_INSTALL_VERIFICATION.sql) - Scripts de validação

---

## 🎯 Versão Atual

**Versão**: 2.1.0  
**Data**: 05/11/2025  
**Última Migration**: 015 (Campos de progresso)  
**Status**: ✅ Totalmente funcional
