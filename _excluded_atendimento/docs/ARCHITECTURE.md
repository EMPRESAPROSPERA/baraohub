# Arquitetura do Módulo de Atendimento

## Visão Geral

O módulo de atendimento é responsável por gerenciar o atendimento ao cliente via WhatsApp e outros canais. Ele é totalmente autocontido e modular, registrando seus menus e configurações automaticamente no sistema.

## Estrutura de Diretórios

```
src/modules/atendimento/
├── config/                           # 🔧 Configurações do módulo
│   ├── module.config.ts             # Configuração principal
│   ├── menu.config.ts               # Itens de menu
│   ├── settings.config.tsx          # Páginas de configuração
│   └── index.ts
│
├── services/                         # 💾 Camada de serviços
│   ├── database/                    # Acesso ao banco de dados
│   │   ├── supabaseClient.ts       # Cliente Supabase
│   │   ├── queries.ts              # Queries centralizadas
│   │   └── index.ts
│   ├── conversationService.ts       # Lógica de conversas
│   ├── messageService.ts            # Lógica de mensagens
│   └── whatsappService.ts           # Integração WhatsApp
│
├── hooks/                            # 🪝 React Hooks
│   ├── useConversations.ts          # Hook de conversas
│   ├── useMessages.ts               # Hook de mensagens
│   ├── useAssignConversation.ts     # Hook de atribuição
│   └── index.ts
│
├── components/                       # 🎨 Componentes React
│   ├── conversation/                # Componentes de conversa
│   ├── message/                     # Componentes de mensagem
│   ├── live-chat/                   # Chat ao vivo
│   ├── business/                    # Lógica de negócio
│   └── integration/                 # Componentes de integração
│
├── settings/                         # ⚙️ Páginas de configuração
│   ├── components/
│   │   ├── EvolutionAPISettings.tsx # Config Evolution API
│   │   └── index.ts
│   └── pages/
│       ├── AtendimentoSettingsPage.tsx
│       └── index.ts
│
├── pages/                            # 📄 Páginas principais
├── store/                            # 🗄️ Estado global (se necessário)
├── types/                            # 📝 Definições de tipos
│
└── docs/                             # 📚 Documentação
    ├── ARCHITECTURE.md              # Este arquivo
    ├── DATABASE_CONNECTION.md        # Conexão com BD
    └── README.md                    # Visão geral
```

## Fluxo de Dados

### 1. Leitura de Dados (Query)

```
┌──────────────┐
│  Component   │
│  (UI Layer)  │
└──────┬───────┘
       │ 1. Renderiza e chama hook
       ↓
┌──────────────┐
│  useQuery    │
│ (React Query)│
└──────┬───────┘
       │ 2. Executa queryFn
       ↓
┌──────────────┐
│    Queries   │
│ (queries.ts) │
└──────┬───────┘
       │ 3. Usa cliente Supabase
       ↓
┌──────────────┐
│   Supabase   │
│   Client     │
└──────┬───────┘
       │ 4. Query SQL
       ↓
┌──────────────┐
│  PostgreSQL  │
│  (Supabase)  │
└──────────────┘
```

### 2. Escrita de Dados (Mutation)

```
┌──────────────┐
│  Component   │
│  (UI Layer)  │
└──────┬───────┘
       │ 1. Ação do usuário
       ↓
┌──────────────┐
│ useMutation  │
│ (React Query)│
└──────┬───────┘
       │ 2. Executa mutationFn
       ↓
┌──────────────┐
│   Service    │
│ (opcional)   │
└──────┬───────┘
       │ 3. Lógica de negócio
       ↓
┌──────────────┐
│   Supabase   │
│   Client     │
└──────┬───────┘
       │ 4. INSERT/UPDATE/DELETE
       ↓
┌──────────────┐
│  PostgreSQL  │
│  (Supabase)  │
└──────┬───────┘
       │ 5. Retorna resultado
       ↓
┌──────────────┐
│ Query Cache  │
│  Invalidate  │
└──────┬───────┘
       │ 6. UI atualiza
       ↓
┌──────────────┐
│  Component   │
│  (Re-render) │
└──────────────┘
```

### 3. Realtime (Subscriptions)

```
┌──────────────┐
│  Component   │
│  (useEffect) │
└──────┬───────┘
       │ 1. Setup subscription
       ↓
┌──────────────┐
│   Supabase   │
│   Channel    │
└──────┬───────┘
       │ 2. WebSocket connection
       ↓
┌──────────────┐
│  PostgreSQL  │
│  (Supabase)  │
└──────┬───────┘
       │ 3. LISTEN/NOTIFY
       │
       │ 4. Mudança detectada
       ↓
┌──────────────┐
│   Callback   │
│   Function   │
└──────┬───────┘
       │ 5. Atualiza estado
       ↓
┌──────────────┐
│  Component   │
│  (Re-render) │
└──────────────┘
```

## Registro no Sistema de Módulos

O módulo se registra automaticamente através do sistema de descoberta:

```
Application Startup
       │
       ↓
moduleRegistry.ts
  initializeModules()
       │
       ↓
registerModule(atendimentoConfig)
       │
       ├─→ Menu items registrados
       ├─→ Settings pages registradas
       └─→ Permissões configuradas
       │
       ↓
AppSidebarDynamic
  useModuleMenu()
       │
       └─→ Menu aparece automaticamente
       │
       ↓
DynamicSettingsPage
  useModuleSettings()
       │
       └─→ Configurações aparecem automaticamente
```

## Camadas e Responsabilidades

### 1. Camada de Apresentação (Components)

**Responsabilidade**: Renderizar UI e capturar interações do usuário

**Não deve**:

- Fazer queries diretas ao banco
- Conter lógica de negócio complexa
- Gerenciar estado global

**Deve**:

- Usar hooks personalizados
- Focar em UI/UX
- Ser reutilizável

### 2. Camada de Hooks

**Responsabilidade**: Gerenciar estado e lógica de busca de dados

**Não deve**:

- Renderizar componentes
- Conter lógica de negócio complexa

**Deve**:

- Usar React Query
- Encapsular queries/mutations
- Gerenciar loading/error states

### 3. Camada de Serviços

**Responsabilidade**: Lógica de negócio e orquestração

**Não deve**:

- Ter dependências de React
- Gerenciar estado de UI

**Deve**:

- Ser puro JavaScript/TypeScript
- Ser testável isoladamente
- Orquestrar operações complexas

### 4. Camada de Database

**Responsabilidade**: Acesso ao banco de dados

**Não deve**:

- Conter lógica de negócio
- Gerenciar estado

**Deve**:

- Fornecer queries tipadas
- Abstrair detalhes do Supabase
- Ser reutilizável

## Padrões de Design

### 1. Repository Pattern (Database Layer)

Abstrai acesso ao banco de dados:

```typescript
// queries.ts
export const conversationQueries = {
  getAll: async () => { /* ... */ },
  getById: async (id) => { /* ... */ },
  update: async (id, data) => { /* ... */ }
};
```

### 2. Hooks Pattern (React Query)

Encapsula lógica de estado:

```typescript
// useConversations.ts
export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: conversationQueries.getAll
  });
}
```

### 3. Module Pattern (Config)

Configuração declarativa de módulos:

```typescript
// module.config.ts
export const atendimentoModuleConfig = {
  id: 'atendimento',
  menu: [...],
  settings: [...]
};
```

### 4. Lazy Loading

Componentes carregados sob demanda:

```typescript
const EvolutionAPISettings = lazy(() => 
  import('../settings/components/EvolutionAPISettings')
);
```

## Integração com Evolution API

```
┌─────────────────────────────────────────────┐
│         Módulo de Atendimento               │
│                                             │
│  ┌───────────────────────────────────────┐ │
│  │   WhatsApp Components                 │ │
│  └───────────────┬───────────────────────┘ │
│                  │                          │
│  ┌───────────────▼───────────────────────┐ │
│  │   WhatsApp Service                    │ │
│  └───────────────┬───────────────────────┘ │
│                  │                          │
└──────────────────┼──────────────────────────┘
                   │
                   ↓
┌─────────────────────────────────────────────┐
│         Evolution API Client                │
│  (src/services/api/evolution)               │
└───────────────┬─────────────────────────────┘
                │
                ↓
┌─────────────────────────────────────────────┐
│         Evolution API Server                │
│  (External Service)                         │
└─────────────────────────────────────────────┘
```

## Configurações

As configurações do módulo são armazenadas em:

1. **Banco de Dados**: Tabela `settings`
   - Chave: `evolution_api_config`
   - Valor: JSON com configurações

2. **Variáveis de Ambiente**: `.env`
   - `VITE_EVOLUTION_API_URL`
   - `VITE_EVOLUTION_API_KEY`

3. **Module Config**: `config/module.config.ts`
   - Menus
   - Settings pages
   - Permissões

## Performance

### Otimizações Implementadas

1. **React Query Caching**
   - Queries são cacheadas automaticamente
   - Invalidação inteligente após mutations

2. **Lazy Loading**
   - Componentes carregados sob demanda
   - Reduz bundle inicial

3. **Realtime Optimization**
   - Subscriptions apenas quando necessário
   - Cleanup automático de channels

4. **Query Optimization**
   - Seleção apenas de campos necessários
   - Filtros aplicados no banco
   - Ordenação no banco

## Segurança

### Row Level Security (RLS)

Todas as tabelas devem ter políticas RLS configuradas:

```sql
-- Exemplo: Apenas ver conversas atribuídas
CREATE POLICY "Users can view their conversations"
  ON chat_conversations
  FOR SELECT
  USING (assigned_to = auth.uid());
```

### Validação de Permissões

Verificação em múltiplos níveis:

1. Menu (show function)
2. Rota (ProtectedRoute)
3. API (RLS)

## Testing

### Estrutura de Testes

```
src/modules/atendimento/
├── __tests__/
│   ├── hooks/
│   ├── components/
│   └── services/
```

### Tipos de Testes

1. **Unit Tests**: Hooks e Services
2. **Integration Tests**: Components com hooks
3. **E2E Tests**: Fluxos completos

## Próximos Passos

1. ✅ Módulo autocontido
2. ✅ Configurações movidas para o módulo
3. ✅ Sistema de descoberta automática
4. 🔄 Migrar outros componentes de Evolution API
5. 🔄 Adicionar testes
6. 🔄 Documentação adicional
7. 🔄 Otimizações de performance

## Referências

- [DATABASE_CONNECTION.md](./DATABASE_CONNECTION.md) - Conexão com BD
- [README.md](../README.md) - Visão geral do módulo
- [Module Loader README](/src/core/module-loader/README.md) - Sistema de módulos

