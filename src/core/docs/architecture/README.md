# 🏗️ Arquitetura do Baron Hub Core

> Visão geral da arquitetura e design do sistema

**Versão**: 1.0.0  
**Última Atualização**: 06/11/2025

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Princípios de Design](#princípios-de-design)
3. [Estrutura de Camadas](#estrutura-de-camadas)
4. [Fluxo de Dados](#fluxo-de-dados)
5. [Sistemas Principais](#sistemas-principais)
6. [Padrões Arquiteturais](#padrões-arquiteturais)

---

## 🎯 Visão Geral

O Baron Hub Core é construído com uma arquitetura **modular, extensível e auto-contida**, baseada em React e TypeScript.

### Características Principais

- ✅ **Modular**: Sistemas independentes e reutilizáveis
- ✅ **Extensível**: Fácil adicionar novas funcionalidades
- ✅ **Type-Safe**: TypeScript em modo strict
- ✅ **Provider-Based**: React Context para estado global
- ✅ **Auto-Discovery**: Módulos descobertos automaticamente
- ✅ **Database-Agnostic**: Suporte a múltiplos backends (Supabase por padrão)

---

## 🎨 Princípios de Design

### 1. Separation of Concerns (SoC)

Cada parte do sistema tem uma responsabilidade clara:

```
📦 Systems      → Infraestrutura (Auth, Routing, Permissions)
📦 Modules      → Funcionalidades de domínio (CRM, Kanban)
📦 UI           → Componentes visuais reutilizáveis
📦 Data         → Hooks e utilities de dados
```

### 2. Dependency Inversion

- Core não depende de módulos específicos
- Módulos dependem do core
- UI não depende de lógica de negócio

```
┌─────────────┐
│   Modules   │  ← Depende
└─────────────┘
       ↓
┌─────────────┐
│    Core     │  ← Independente
└─────────────┘
       ↓
┌─────────────┐
│     UI      │  ← Reutilizável
└─────────────┘
```

### 3. Convention over Configuration

Módulos seguem convenções:
- Pasta `config/` para configurações
- Pasta `hooks/` para lógica reutilizável
- Pasta `database/` para schemas SQL

### 4. Progressive Enhancement

Recursos são opcionais e podem ser adicionados gradualmente:
- Database (opcional)
- Permissions (opcional)
- Settings (opcional)

---

## 🏗️ Estrutura de Camadas

### Camada 1: Foundation (Base)

```typescript
src/core/
├── types/          // Tipos compartilhados
├── utils/          // Utilitários gerais
└── ui/
    ├── library/    // Componentes básicos
    └── utils/      // Helpers de UI
```

**Responsabilidade**: Primitivas reutilizáveis

### Camada 2: Systems (Infraestrutura)

```typescript
src/core/systems/
├── auth/           // Autenticação
├── permissions/    // Autorização
├── routing/        // Navegação
├── database/       // Gestão de BD
└── module-loader/  // Carregamento de módulos
```

**Responsabilidade**: Serviços fundamentais

### Camada 3: Modules (Funcionalidades)

```typescript
src/core/modules/
├── users/          // Gestão de usuários
├── settings/       // Configurações
├── kanban/         // Kanban board
└── ...
```

**Responsabilidade**: Lógica de domínio

### Camada 4: Application (Projeto)

```typescript
src/
├── modules/        // Módulos específicos do projeto
├── pages/          // Páginas da aplicação
└── App.tsx         // Raiz da aplicação
```

**Responsabilidade**: Composição final

---

## 🔄 Fluxo de Dados

### 1. Inicialização

```
App.tsx
  ↓
initializeModules()
  ↓
Providers (Auth, Permissions, Database)
  ↓
ModularLayout
  ↓
Routes dinâmicas
```

### 2. Carregamento de Módulos

```
import.meta.glob → moduleRegistry → registerModule → ModuleLoader
```

### 3. Autenticação

```
User login → AuthProvider → Supabase → useAuth hook → Components
```

### 4. Permissões

```
Profile (DB) → PermissionProvider → usePermissions hook → PermissionGuard
```

### 5. Dados

```
Component → Hook (useQuery) → Service → Supabase → Cache → Component
```

---

## 🔧 Sistemas Principais

### Auth System

**Responsabilidade**: Gerenciar autenticação

```typescript
<AuthProvider>
  └─ Context: { user, signIn, signOut, loading }
      └─ useAuth() hook
          └─ Componentes
```

**Tecnologias**: Supabase Auth, React Context

### Module Loader

**Responsabilidade**: Descobrir e registrar módulos

```typescript
Auto-discovery (Vite glob)
  ↓
Module Registry
  ↓
Hooks: useModules(), useModuleMenu()
  ↓
DynamicSidebar, DynamicRoutes
```

### Permission System

**Responsabilidade**: Controle de acesso

```typescript
Profiles (DB) → PermissionProvider → usePermissions → PermissionGuard
```

**Granularidade**: Role-based + Custom permissions

### Database System

**Responsabilidade**: Instalação e migração

```typescript
Installer → Verificar tabelas → Executar migrations → Cache resultado
```

---

## 🎭 Padrões Arquiteturais

### 1. Provider Pattern

Estado global via React Context:

```typescript
<Provider value={state}>
  <Children />
</Provider>

// Hook de acesso
function useProvider() {
  return useContext(Context);
}
```

**Usado em**: Auth, Permissions, Database, Theme

### 2. Dependency Injection

Injeção via hooks e props:

```typescript
// Injetar dependência via hook
function Component() {
  const service = useService();
  return <Child service={service} />;
}
```

### 3. Repository Pattern

Separação de acesso a dados:

```typescript
// Service (Repository)
export const userService = {
  getAll: () => supabase.from('users').select(),
  getById: (id) => supabase.from('users').select().eq('id', id),
  create: (data) => supabase.from('users').insert(data),
};

// Hook (Interface)
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: userService.getAll,
  });
}
```

### 4. Factory Pattern

Criação de componentes dinâmicos:

```typescript
function createModule(config: ModuleConfig) {
  return {
    routes: generateRoutes(config),
    menu: generateMenu(config),
    settings: generateSettings(config),
  };
}
```

### 5. Observer Pattern

React Query para observar mudanças:

```typescript
const { data } = useQuery({
  queryKey: ['users'],
  queryFn: fetchUsers,
});

// Auto-atualiza quando queryKey muda
```

---

## 📦 Estrutura de Módulo

### Anatomy de um Módulo

```typescript
modules/meu-modulo/
├── config/
│   ├── index.ts          // ModuleConfig
│   ├── menu.config.ts
│   ├── settings.config.tsx
│   └── database.config.ts
│
├── components/           // UI Components
│   ├── index.ts
│   └── MeuComponente.tsx
│
├── hooks/                // Business Logic
│   ├── index.ts
│   └── useMeuModulo.ts
│
├── services/             // Data Access
│   ├── index.ts
│   └── meuModuloService.ts
│
├── types/                // TypeScript Types
│   └── index.ts
│
├── pages/                // Route Components
│   ├── index.ts
│   └── DashboardPage.tsx
│
└── database/             // SQL Schemas
    ├── README.md
    ├── schema.sql
    └── migrations/
```

---

## 🔗 Próximos Passos

- **[Decisões Técnicas →](./DECISOES.md)** - ADRs e justificativas
- **[Como Desenvolver →](../guides/COMO_DESENVOLVER.md)** - Contribuir
- **[Criar Funcionalidades →](../guides/CRIAR_FUNCIONALIDADES.md)** - Novos recursos

---

**Última Atualização**: 06/11/2025  
**Versão do Core**: 1.0.0










