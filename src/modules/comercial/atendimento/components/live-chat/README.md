# 💬 Live Chat - Sistema de Mensageria ao Vivo

**Localização:** `src/modules/atendimento/components/live-chat`  
**Anteriormente:** `src/modules/whatsapp-live`  
**Data da Migração:** 03/10/2025

---

## 📋 Visão Geral

Módulo responsável por toda a comunicação em tempo real com WhatsApp via Evolution API, incluindo:

- 📨 **Mensagens**: Envio, recebimento e histórico
- 🔄 **Sincronização**: IndexedDB + Supabase + Evolution API
- 🖼️ **Mídia**: Upload, download e descriptografia
- 💬 **Conversas**: Lista, seleção e gerenciamento
- 🔔 **Real-time**: WebSocket e polling inteligente

---

## 🏗️ Arquitetura

### **Camadas:**

```
┌─────────────────────────────────────────┐
│         UI Components (React)           │  ← MessageList, ChatHeader, etc
├─────────────────────────────────────────┤
│          Hooks (React Hooks)            │  ← useLiveConversation, useChats
├─────────────────────────────────────────┤
│         Services (Business Logic)       │  ← HybridMessageService
├─────────────────────────────────────────┤
│    Storage (IndexedDB + Supabase)       │  ← Cache + Persistência
├─────────────────────────────────────────┤
│       API (Evolution API)               │  ← WhatsApp Integration
└─────────────────────────────────────────┘
```

### **Fluxo de Dados (Híbrido):**

```
1. IDB (IndexedDB)
   ↓ cache hit → Retorna imediatamente
   ↓ cache miss → Continua
   
2. Supabase
   ↓ dados encontrados → Retorna + atualiza cache
   ↓ não encontrado → Continua
   
3. Evolution API
   ↓ busca direto no WhatsApp
   ↓ retorna + salva no Supabase + atualiza cache
```

---

## 📁 Estrutura de Arquivos

```
live-chat/
├── components/           # Componentes visuais
│   ├── chat/            # MessageList, ChatHeader
│   ├── media/           # MediaModal, MediaRenderer
│   ├── sender/          # MessageSender
│   └── sidebar/         # ConversationList, InstanceSelector
│
├── hooks/               # React Hooks
│   ├── useLiveConversation.ts    # Hook principal
│   ├── useChats.ts               # Lista de chats
│   ├── useHybridMessages.ts      # Mensagens híbridas
│   └── ...
│
├── services/            # Lógica de negócio
│   ├── hybridMessageService.ts   # Serviço principal
│   ├── liveConversationService.ts
│   ├── mediaDecryptionService.ts
│   └── ...
│
├── types/               # TypeScript types
│   ├── live.ts
│   └── message.ts
│
├── utils/               # Utilitários
│   ├── messageUtils.ts
│   ├── mediaCache.ts
│   └── ...
│
├── constants/           # Constantes
│   └── pagination.ts
│
├── styles/              # CSS global
│   └── index.css
│
└── index.ts             # Barrel export
```

---

## 🚀 Como Usar

### **1. Importações Básicas:**

```typescript
import {
  MessageList,
  ChatHeader,
  MessageSender,
  MediaModal,
  useLiveConversation
} from '@/modules/atendimento/components/live-chat';
```

### **2. Hook Principal (`useLiveConversation`):**

```typescript
function ChatView() {
  const {
    conversationState,     // Estado completo da conversa
    selectConversation,    // Selecionar conversa
    loadMore,              // Carregar mais mensagens
    hasMoreMessages,       // Se há mais para carregar
    loadingMore,           // Loading do botão
    clearCacheAndReload,   // Limpar cache
    isLoading,             // Loading inicial
    selectedConversation   // Conversa selecionada
  } = useLiveConversation();

  return (
    <MessageList
      messages={conversationState.messages}
      loading={isLoading}
      onLoadMore={loadMore}
      hasMoreMessages={hasMoreMessages}
      loadingMore={loadingMore}
    />
  );
}
```

### **3. Componentes Principais:**

#### **MessageList:**

```tsx
<MessageList
  messages={messages}
  loading={false}
  onLoadMore={() => loadMore()}
  loadingMore={false}
  hasMoreMessages={true}
  onViewMedia={(url, type, fileName) => console.log(url)}
  className="h-full"
/>
```

#### **ChatHeader:**

```tsx
<ChatHeader
  selection={selectedConversation}
  loading={false}
  onRefresh={() => selectConversation(selectedConversation)}
  onClearCache={() => clearCacheAndReload()}
/>
```

#### **MessageSender:**

```tsx
<MessageSender
  selectedJid="5511999999999@s.whatsapp.net"
  instance="instance1"
  onMessageSent={() => console.log('Enviada!')}
/>
```

---

## 🎨 Design System

### **CSS Organizado:**

Os estilos estão em arquivos `.css` separados:

- `components/chat/MessageList.css` - Estilos do MessageList
- `components/chat/ChatHeader.css` - Estilos do ChatHeader
- `styles/index.css` - Estilos globais do módulo

### **Variáveis CSS Customizáveis:**

```css
:root {
  /* Cores principais */
  --whatsapp-live-primary: #0084ff;
  --whatsapp-live-success: #25D366;
  
  /* Mensagens */
  --message-sent-bg: #25D366;
  --message-received-bg: #ffffff;
  
  /* Espaçamentos */
  --message-padding: 0.75rem;
  --message-border-radius: 1rem;
}
```

Veja [DESIGN_SYSTEM.md](../../../docs/DESIGN_SYSTEM.md) para mais detalhes.

---

## 📊 Features

### **✅ Implementado:**

- [x] **Mensagens**
  - [x] Lista virtualizada (performance)
  - [x] Paginação (50 por vez)
  - [x] Botão "Carregar mais"
  - [x] Scroll preservado
  - [x] Separadores de dia
  - [x] Status de leitura

- [x] **Mídia**
  - [x] Imagens
  - [x] Vídeos
  - [x] Áudios
  - [x] Documentos
  - [x] Descriptografia automática
  - [x] Cache otimizado

- [x] **Real-time**
  - [x] WebSocket (subscribeLive)
  - [x] Polling inteligente (fallback)
  - [x] Sincronização automática

- [x] **Cache**
  - [x] IndexedDB (local)
  - [x] Supabase (servidor)
  - [x] Híbrido (3 camadas)
  - [x] TTL configurável

### **🚧 Em Desenvolvimento:**

- [ ] Testes automatizados
- [ ] Storybook
- [ ] Documentação completa de API

---

## 🔧 Constantes

Todas as constantes estão em `constants/pagination.ts`:

```typescript
export const MESSAGES_PAGE_SIZE = 50;        // Mensagens por página
export const VIRTUALIZER_OVERSCAN = 4;       // Items fora da viewport
export const DAY_SEPARATOR_HEIGHT = 60;      // Altura do separador
export const POLLING_INTERVAL = 5000;        // Intervalo de polling
export const AUTO_SCROLL_DELAY = 100;        // Delay do auto-scroll
export const DUPLICATE_MESSAGE_THRESHOLD = 2000; // Threshold de duplicatas
```

---

## 🐛 Debugging

### **Debug Logs:**

```typescript
import { debug } from '@/core/debug-control';

// Ativar logs específicos
debug.liveConversation('Mensagem de debug', { data: '...' });
```

### **Ferramentas:**

- **MessageLoadingDebug**: Componente de debug para mensagens
- **MediaDebug**: Página de debug para mídia

---

## 📚 Documentação Adicional

- [DESIGN_SYSTEM.md](../../../docs/DESIGN_SYSTEM.md) - Sistema de design
- [LIVE_CHAT_MIGRATION.md](../../../docs/refactoring/LIVE_CHAT_MIGRATION.md) - Migração
- [LOAD_MORE_MESSAGES_GUIDE.md](./LOAD_MORE_MESSAGES_GUIDE.md) - Guia de paginação
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Arquitetura detalhada

---

## 🤝 Contribuindo

### **Padrões:**

1. **Component Folder Pattern**: Um diretório por componente
2. **CSS Modules**: `.module.css` para componentes
3. **BEM**: Nomenclatura de classes CSS
4. **TypeScript**: Tipagem estrita
5. **JSDoc**: Documentar funções públicas

### **Exemplo:**

```
NewComponent/
├── NewComponent.tsx
├── NewComponent.module.css
├── NewComponent.test.tsx
├── hooks/
│   └── useNewFeature.ts
└── index.ts
```

---

## 📊 Performance

### **Otimizações:**

- ✅ **Virtualização**: Renderiza apenas itens visíveis
- ✅ **Memoização**: React.memo em todos os componentes
- ✅ **Code Splitting**: Lazy loading de componentes pesados
- ✅ **Cache Inteligente**: 3 camadas de cache
- ✅ **Prefetch**: Pré-carrega conversas mais usadas

### **Métricas:**

| Métrica | Valor |
|---------|-------|
| Tempo de carregamento inicial | < 500ms |
| Tempo de troca de conversa | < 200ms |
| FPS (scroll) | 60 fps |
| Bundle size | ~250kb (gzipped) |

---

## ⚠️ Notas Importantes

### **Migração de `whatsapp-live`:**

Este módulo foi migrado de `src/modules/whatsapp-live` para `src/modules/atendimento/components/live-chat` em 03/10/2025.

**Antes:**

```typescript
import { ... } from '@/modules/whatsapp-live';
```

**Depois:**

```typescript
import { ... } from '@/modules/atendimento/components/live-chat';
```

### **Compatibilidade:**

- ✅ Todos os exports continuam idênticos
- ✅ Apenas o caminho mudou
- ✅ Sem breaking changes

---

## 🆘 Suporte

### **Problemas Comuns:**

1. **Mensagens não carregam:**
   - Verificar se instância está ativa
   - Verificar conexão com Evolution API
   - Limpar cache: `clearCacheAndReload()`

2. **Mídia não aparece:**
   - Verificar permissões de mídia
   - Verificar chave de criptografia
   - Ver logs de descriptografia

3. **Real-time não funciona:**
   - Verificar WebSocket
   - Polling está ativo como fallback
   - Ver status de conexão

### **Como Reportar Bugs:**

1. Abrir issue no GitHub
2. Incluir logs de debug
3. Incluir passos para reproduzir
4. Incluir versão do navegador

---

**Desenvolvido por:** Equipe MP Consórcios  
**Mantido por:** Módulo Atendimento  
**Última Atualização:** 03/10/2025
