# 🎛️ Módulo de Controle de Debug

Sistema modular e granular para controle de logs de debug da aplicação.

## 📁 Estrutura

```
src/modules/debug-control/
├── index.ts                    # Barrel export
├── README.md                   # Esta documentação
├── components/
│   └── DebugLogControl.tsx     # UI de controle visual
├── hooks/
│   ├── useLogControl.ts        # Hook principal de controle
│   └── useDebugSync.ts         # Sincronização com o sistema
├── utils/
│   └── debug.ts                # Sistema de logging
├── types/
│   └── logControl.ts           # Tipagens TypeScript
└── docs/
    └── CONTROLE_DEBUG_LOGICA.md # Documentação detalhada
```

## 🚀 Uso Básico

### Importação

```typescript
import { debug, useLogControl, DebugLogControl } from '@/core/debug-control';
```

### Logging

```typescript
// Logs categorizado
debug.api('Chamada para Evolution API', { url, response });
debug.liveConversation('Estado atualizado', { messages: 50 });
debug.selection('Conversa selecionada', { instance: 'ANNAMP', jid });

// Logs diretos
debug.info('Informação geral');
debug.warn('Aviso importante');
debug.error('Erro detectado');
```

### Controle Programático

```typescript
// Ativar/desativar globalmente
debug.toggle.all(true);

// Ativar categoria específica
debug.toggle.api(true);
debug.toggle.conversations(true);

// Ver status
debug.status();
```

### Interface Visual

```tsx
// Adicionar ao App.tsx
import { DebugLogControl, useDebugSync } from '@/core/debug-control';

function App() {
  useDebugSync(); // Sincronizar sistema
  
  return (
    <div>
      {/* Sua aplicação */}
      <DebugLogControl /> {/* UI de controle */}
    </div>
  );
}
```

## 🎯 Categorias Disponíveis

### 📤 Mensagens & API

- `debug.api()` - Chamadas para APIs externas
- Subcategorias: Chamadas, Respostas, Cache

### 💬 Conversas

- `debug.liveConversation()` - Estado de conversas individuais
- `debug.selection()` - Seleção de conversas
- Subcategorias: Seleção, Carregamento, Estado, Sidebar

### 📡 Real-time

- `debug.realtime()` - WebSocket e subscriptions
- Subcategorias: WebSocket, Subscriptions, Updates

### ⚡ Performance

- `debug.media()` - Carregamento de mídia
- Subcategorias: Mídia, Cache, Rendering

### 🏢 Lógica de Negócio

- `debug.dealContext()` - Contexto de negócios
- `debug.permissions()` - Permissões de usuário
- Subcategorias: Deals, Permissões, Auth

### 🔧 Sistema Core

- `debug.authState()` - Estado de autenticação
- `debug.userProfile()` - Perfil do usuário
- Subcategorias: Vite, Auth, Profile

## 🎛️ Funcionalidades Avançadas

### Switch "Todos"

Cada categoria possui um switch "Todos" que:

- **ON**: Força todos os subitens ativos + bloqueia controles individuais
- **OFF**: Libera controles individuais + restaura estado anterior

### Indicadores Visuais

- 🔴 **Bloqueado**: Master OFF
- ⚪ **Sem logs**: Master ON + nenhum subitem ativo  
- 🟢 **Ativo**: Master ON + X/Y subitens ativos
- 🔒 **Forçado**: Switch "Todos" ativo

### Persistência

- Estado salvo automaticamente no `localStorage`
- Restauração automática ao recarregar página
- Sincronização entre abas do navegador

## 📖 Documentação Completa

Ver `/docs/CONTROLE_DEBUG_LOGICA.md` para documentação detalhada sobre:

- Hierarquia de controles
- Fluxo de estados
- Regras de funcionamento
- Exemplos práticos

## ⚠️ Importante

Este módulo foi projetado para ser **autocontido** e **não quebrar** funcionalidades existentes. Todas as importações antigas de `@/utils/debug` foram automaticamente atualizadas para `@/modules/debug-control`.
