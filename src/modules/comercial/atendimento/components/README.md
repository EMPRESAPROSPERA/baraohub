# Componentes do Módulo de Atendimento

Esta pasta contém todos os componentes do módulo de atendimento, organizados em subpastas seguindo as melhores práticas do mercado.

## Estrutura de Pastas

### 📁 `layout/`

Componentes responsáveis pela estrutura principal da interface.

- **`WhatsAppLayout.tsx`** - Layout principal do sistema de atendimento
- **`ChatArea.tsx`** - Área de exibição do chat

### 📁 `conversation/`

Componentes relacionados ao gerenciamento de conversas.

- **`ConversationChat.tsx`** - Componente principal do chat
- **`ConversationSidebar.tsx`** - Sidebar com lista de conversas
- **`ConversationActions.tsx`** - Ações disponíveis para conversas
- **`ConversationListBase.tsx`** - Base para listas de conversas
- **`ConversationListItem.tsx`** - Item individual da lista
- **`ConversationList.tsx`** - Lista de conversas
- **`ConversationInbox.tsx`** - Caixa de entrada
- **`ConversationCard.tsx`** - Card de conversa
- **`ConversationTypeIndicator.tsx`** - Indicador de tipo de conversa
- **`ConversationViewModal.tsx`** - Modal de visualização
- **`ConversationQueueDebug.tsx`** - Debug da fila de conversas

### 📁 `message/`

Componentes relacionados ao envio e exibição de mensagens.

- **`MessageItem.tsx`** - Item individual de mensagem
- **`MessageInput.tsx`** - Campo de entrada de mensagem
- **`MessageItens/`** - Componentes de mídia (imagens, vídeos, etc.)

### 📁 `integration/`

Componentes de integração com WhatsApp e APIs externas.

- **`WhatsAppSyncButton.tsx`** - Botão de sincronização
- **`WhatsAppConfigurationFix.tsx`** - Correção de configuração
- **`WhatsAppIntegrationReal.tsx`** - Integração real-time
- **`WhatsAppActions.tsx`** - Ações do WhatsApp
- **`RealTimeConnectionStatus.tsx`** - Status da conexão
- **`RealTimeIndicator.tsx`** - Indicador de tempo real

### 📁 `business/`

Componentes relacionados a funcionalidades de negócios e CRM.

- **`DealContext.tsx`** - Contexto de negócios
- **`DealReturnModal.tsx`** - Modal de retorno de negócio
- **`LeadAssignmentButton.tsx`** - Botão de atribuição de leads
- **`LeadNotifications.tsx`** - Notificações de leads
- **`AvailableLeadsPanel.tsx`** - Painel de leads disponíveis
- **`SellerDashboard.tsx`** - Dashboard do vendedor
- **`CreateNegocioForm.tsx`** - Formulário de criação de negócio

### 📁 `ui/`

Componentes de interface e configuração.

- **`ConversasConfig.tsx`** - Configurações de conversas
- **`ConversasListaBase.tsx`** - Base para listas de conversas
- **`ConversasAtivas.tsx`** - Lista de conversas ativas
- **`ConversasTodas.tsx`** - Lista de todas as conversas
- **`ConversasFilaAtendimento.tsx`** - Fila de atendimento
- **`ConversasCRM.tsx`** - Conversas do CRM
- **`ConversasPosVenda.tsx`** - Conversas pós-venda

### 📁 `modals/`

Componentes modais do sistema.

- **`TransferConversationModal.tsx`** - Modal de transferência
- **`RetornarPosVendaModal.tsx`** - Modal de retorno pós-venda
- **`DireccionarParaCRMModal.tsx`** - Modal de direcionamento para CRM

## Como Usar

### Importação de Componentes

```typescript
// Importar componentes específicos
import { WhatsAppLayout } from '@/modules/atendimento/components/layout';
import { ConversationChat } from '@/modules/atendimento/components/conversation';
import { MessageItem } from '@/modules/atendimento/components/message';

// Importar todos os componentes de uma categoria
import * as LayoutComponents from '@/modules/atendimento/components/layout';
import * as ConversationComponents from '@/modules/atendimento/components/conversation';

// Importar todos os componentes do módulo
import * as AtendimentoComponents from '@/modules/atendimento/components';
```

### Convenções de Nomenclatura

- **PascalCase** para nomes de componentes
- **camelCase** para props e variáveis
- **kebab-case** para nomes de arquivos CSS
- Prefixos descritivos para evitar conflitos

### Estrutura de um Componente

```typescript
import React from 'react';
import { ComponentProps } from '../types';

interface MyComponentProps {
  // Props do componente
}

export const MyComponent: React.FC<MyComponentProps> = ({ 
  // Props desestruturadas
}) => {
  // Lógica do componente
  
  return (
    // JSX do componente
  );
};
```

## Benefícios da Organização

1. **Separação de Responsabilidades** - Cada pasta tem uma responsabilidade específica
2. **Facilidade de Manutenção** - Fácil localização de componentes
3. **Escalabilidade** - Estrutura preparada para crescimento
4. **Reutilização** - Componentes bem organizados facilitam reutilização
5. **Performance** - Imports mais específicos reduzem bundle size

## Próximos Passos

- [ ] Implementar testes unitários para cada componente
- [ ] Criar documentação de props para cada componente
- [ ] Implementar Storybook para documentação visual
- [ ] Adicionar validação de props com PropTypes ou TypeScript
- [ ] Implementar lazy loading para componentes pesados
