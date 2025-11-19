# 🛠️ Como Criar Novas Funcionalidades no Core

> Guia completo para adicionar novos recursos ao Core

**Nível**: Avançado  
**Tempo de Leitura**: 40 minutos  
**Pré-requisitos**: Conhecimento intermediário do Core

---

## 📋 Índice

1. [Tipos de Funcionalidades](#tipos-de-funcionalidades)
2. [Adicionar Novo Sistema](#adicionar-novo-sistema)
3. [Adicionar Novo Módulo](#adicionar-novo-módulo)
4. [Adicionar Novo Componente UI](#adicionar-novo-componente-ui)
5. [Adicionar Novo Hook](#adicionar-novo-hook)
6. [Adicionar Suporte a Database](#adicionar-suporte-a-database)
7. [Estender Sistema Existente](#estender-sistema-existente)
8. [Checklist de Qualidade](#checklist-de-qualidade)

---

## 🎯 Tipos de Funcionalidades

### 1. Sistema
Funcionalidade fundamental que outros módulos usam.

**Exemplos**: Auth, Permissions, Module Loader, Routing

### 2. Módulo
Funcionalidade específica de domínio.

**Exemplos**: CRM, Kanban, Documentation, Settings

### 3. Componente UI
Elemento visual reutilizável.

**Exemplos**: Button, Card, DataTable, Modal

### 4. Hook
Lógica reutilizável em React.

**Exemplos**: useAuth, usePermissions, usePaginatedData

### 5. Utility/Service
Função ou classe auxiliar.

**Exemplos**: formatters, validators, API clients

---

## 🏗️ Adicionar Novo Sistema

### Quando Criar um Sistema?

- ✅ Funcionalidade usada por múltiplos módulos
- ✅ Infraestrutura fundamental
- ✅ Precisa de Provider/Context
- ✅ Gerencia estado global

### Passo a Passo

#### 1. Criar Estrutura

```bash
cd src/core/systems
mkdir meu-sistema
cd meu-sistema

# Criar estrutura
mkdir components hooks services types
touch index.ts README.md types.ts
```

#### 2. Definir Tipos

```typescript
// types.ts
export interface MeuSistemaConfig {
  enabled: boolean;
  options: Record<string, any>;
}

export interface MeuSistemaContextValue {
  config: MeuSistemaConfig;
  data: any;
  methods: {
    doSomething: () => void;
  };
}
```

#### 3. Criar Provider

```typescript
// MeuSistemaProvider.tsx
import React, { createContext, useContext, useState } from 'react';
import type { MeuSistemaContextValue } from './types';

const MeuSistemaContext = createContext<MeuSistemaContextValue | null>(null);

export function MeuSistemaProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState(null);
  
  const methods = {
    doSomething: () => {
      // implementação
    }
  };
  
  const value = {
    config: { enabled: true, options: {} },
    data,
    methods
  };
  
  return (
    <MeuSistemaContext.Provider value={value}>
      {children}
    </MeuSistemaContext.Provider>
  );
}

export function useMeuSistema() {
  const context = useContext(MeuSistemaContext);
  if (!context) {
    throw new Error('useMeuSistema must be used within MeuSistemaProvider');
  }
  return context;
}
```

#### 4. Criar README.md

```markdown
# Meu Sistema

Descrição do que o sistema faz.

## Instalação

```tsx
import { MeuSistemaProvider } from '@/core/systems/meu-sistema';

<MeuSistemaProvider>
  <App />
</MeuSistemaProvider>
```

## Uso

```tsx
import { useMeuSistema } from '@/core/systems/meu-sistema';

function Component() {
  const { data, methods } = useMeuSistema();
  // ...
}
```

## APIs

### useMeuSistema()

Hook principal...
```

#### 5. Exportar no index.ts

```typescript
// index.ts
export { MeuSistemaProvider, useMeuSistema } from './MeuSistemaProvider';
export type { MeuSistemaConfig, MeuSistemaContextValue } from './types';
export * from './hooks';
export * from './components';
```

#### 6. Adicionar ao core/index.ts

```typescript
// src/core/index.ts
export * from './systems/meu-sistema';
```

---

## 📦 Adicionar Novo Módulo

### Estrutura Completa de Módulo

```bash
src/modules/meu-modulo/
├── README.md                    # Documentação
├── config/
│   ├── index.ts                # ModuleConfig
│   ├── menu.config.ts          # Menu items
│   ├── settings.config.tsx     # Settings
│   └── database.config.ts      # Database (se necessário)
├── components/                  # Componentes
│   ├── index.ts
│   └── MeuComponente.tsx
├── hooks/                       # Hooks customizados
│   ├── index.ts
│   └── useMeuModulo.ts
├── pages/                       # Páginas
│   ├── index.ts
│   └── DashboardPage.tsx
├── services/                    # Lógica de negócio
│   ├── index.ts
│   └── meuModuloService.ts
├── types/                       # Tipos TypeScript
│   └── index.ts
└── database/                    # Database (opcional)
    ├── README.md
    ├── schema.sql
    ├── migrations/
    └── docs/
```

### Passo a Passo

#### 1. Configuração do Módulo

```typescript
// config/index.ts
import { ModuleConfig } from '@/core/systems/module-loader/types';
import { menuConfig } from './menu.config';
import { settingsConfig } from './settings.config';
import { databaseConfig } from './database.config';

export const meuModuloConfig: ModuleConfig = {
  id: 'meu-modulo',
  name: 'Meu Módulo',
  description: 'Descrição completa do módulo',
  icon: 'Package', // Ícone Lucide
  path: '/meu-modulo',
  order: 100,
  
  menu: menuConfig,
  settings: settingsConfig,
  database: databaseConfig,
  
  // Opcional: Permissões necessárias
  requiredPermissions: ['view_meu_modulo'],
  
  // Opcional: Dependências de outros módulos
  dependencies: ['users', 'auth'],
};

export default meuModuloConfig;
```

#### 2. Configuração de Menu

```typescript
// config/menu.config.ts
import { MenuItem } from '@/core/systems/module-loader/types';

export const menuConfig: MenuItem[] = [
  {
    id: 'meu-modulo-dashboard',
    label: 'Dashboard',
    path: '/meu-modulo/dashboard',
    icon: 'LayoutDashboard',
  },
  {
    id: 'meu-modulo-list',
    label: 'Lista',
    path: '/meu-modulo/lista',
    icon: 'List',
  },
  {
    id: 'meu-modulo-settings',
    label: 'Configurações',
    path: '/meu-modulo/settings',
    icon: 'Settings',
  },
];
```

#### 3. Configuração de Settings

```typescript
// config/settings.config.tsx
import { SettingsItem } from '@/core/systems/module-loader/types';
import { Switch } from '@/core/ui/library/switch';

export const settingsConfig: SettingsItem[] = [
  {
    id: 'enable_feature',
    label: 'Habilitar Funcionalidade',
    description: 'Descrição da funcionalidade',
    component: <Switch />,
    defaultValue: true,
  },
  {
    id: 'max_items',
    label: 'Máximo de Itens',
    description: 'Número máximo de itens a exibir',
    component: <Input type="number" />,
    defaultValue: 10,
  },
];
```

#### 4. Configuração de Database (se necessário)

```typescript
// config/database.config.ts
import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { MIGRATION_001 } from '../database/migrations/001_initial_schema';

export const databaseConfig: DatabaseConfig = {
  hasMigrations: true,
  description: 'Tabelas do módulo',
  
  tables: [
    'meu_modulo_items',
    'meu_modulo_categories',
  ],
  
  migrations: [
    {
      id: '001',
      name: 'Schema Inicial',
      description: 'Criação de tabelas principais',
      sqlContent: MIGRATION_001,
      category: 'schema',
      status: 'pending',
    },
  ],
  
  verification: {
    functions: ['meu_modulo_calculate'],
    indexes: [
      { table: 'meu_modulo_items', name: 'idx_items_category' },
    ],
    rlsRequired: ['meu_modulo_items'],
  },
  
  requiresCore: true,
  dependencies: [],
};
```

#### 5. Criar Página Principal

```typescript
// pages/DashboardPage.tsx
import { StandardPage } from '@/core/ui/library/StandardPage';
import { Button } from '@/core/ui/library/button';
import { useMeuModulo } from '../hooks';

export default function DashboardPage() {
  const { data, loading } = useMeuModulo();
  
  return (
    <StandardPage
      title="Meu Módulo"
      description="Dashboard do módulo"
      actions={
        <Button>Nova Ação</Button>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div>
          {/* Conteúdo */}
        </div>
      )}
    </StandardPage>
  );
}
```

#### 6. Criar Hook Customizado

```typescript
// hooks/useMeuModulo.ts
import { useQuery } from '@tanstack/react-query';
import { meuModuloService } from '../services';

export function useMeuModulo() {
  return useQuery({
    queryKey: ['meu-modulo', 'data'],
    queryFn: () => meuModuloService.fetchData(),
    staleTime: 5 * 60 * 1000,
  });
}
```

#### 7. Criar Service

```typescript
// services/meuModuloService.ts
import { supabase } from '@/core/lib/supabase';

export const meuModuloService = {
  fetchData: async () => {
    const { data, error } = await supabase
      .from('meu_modulo_items')
      .select('*');
    
    if (error) throw error;
    return data;
  },
  
  createItem: async (item: any) => {
    const { data, error } = await supabase
      .from('meu_modulo_items')
      .insert(item)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
};
```

#### 8. Registrar Módulo

```typescript
// src/moduleRegistry.ts
import { registerModule } from '@/core/systems/module-loader';
import meuModuloConfig from '@/modules/meu-modulo/config';

export function initializeModules() {
  // ... outros módulos
  registerModule(meuModuloConfig);
}
```

---

## 🎨 Adicionar Novo Componente UI

### Estrutura de Componente

```typescript
// ui/library/meu-componente.tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/core/ui/utils';

const meuComponenteVariants = cva(
  'base-classes',
  {
    variants: {
      variant: {
        default: 'default-classes',
        outline: 'outline-classes',
      },
      size: {
        default: 'default-size',
        sm: 'small-size',
        lg: 'large-size',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface MeuComponenteProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof meuComponenteVariants> {
  // Props específicas
}

export const MeuComponente = React.forwardRef<
  HTMLDivElement,
  MeuComponenteProps
>(({ className, variant, size, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(meuComponenteVariants({ variant, size }), className)}
      {...props}
    />
  );
});

MeuComponente.displayName = 'MeuComponente';
```

### Documentar Componente

```typescript
/**
 * MeuComponente - Descrição do componente
 * 
 * @example
 * ```tsx
 * <MeuComponente variant="outline" size="lg">
 *   Conteúdo
 * </MeuComponente>
 * ```
 */
```

---

## 🎣 Adicionar Novo Hook

### Template de Hook

```typescript
// hooks/useMeuHook.ts
import { useState, useEffect } from 'react';

export interface UseMeuHookOptions {
  enabled?: boolean;
  onSuccess?: (data: any) => void;
}

/**
 * Hook customizado para [funcionalidade]
 * 
 * @param options - Opções de configuração
 * @returns Estado e métodos do hook
 * 
 * @example
 * ```tsx
 * const { data, loading, refetch } = useMeuHook({
 *   enabled: true,
 *   onSuccess: (data) => console.log(data)
 * });
 * ```
 */
export function useMeuHook(options: UseMeuHookOptions = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const fetch = async () => {
    setLoading(true);
    try {
      const result = await fetchData();
      setData(result);
      options.onSuccess?.(result);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (options.enabled !== false) {
      fetch();
    }
  }, [options.enabled]);
  
  return {
    data,
    loading,
    error,
    refetch: fetch,
  };
}
```

---

## 💾 Adicionar Suporte a Database

### 1. Criar Pasta database/

```bash
mkdir -p src/modules/meu-modulo/database/{migrations,docs}
```

### 2. Criar Schema SQL

```sql
-- database/migrations/001_initial_schema.sql

-- ==========================================
-- MÓDULO: Meu Módulo
-- Descrição: Tabelas principais
-- Dependências: Core (profiles)
-- ==========================================

-- Tabela principal
CREATE TABLE IF NOT EXISTS meu_modulo_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_meu_modulo_items_user_id 
  ON meu_modulo_items(user_id);

CREATE INDEX IF NOT EXISTS idx_meu_modulo_items_status 
  ON meu_modulo_items(status);

-- RLS
ALTER TABLE meu_modulo_items ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Users can view own items" ON meu_modulo_items;
CREATE POLICY "Users can view own items" 
  ON meu_modulo_items FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own items" ON meu_modulo_items;
CREATE POLICY "Users can insert own items" 
  ON meu_modulo_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE 
  ON meu_modulo_items 
  TO authenticated;

-- Comentários
COMMENT ON TABLE meu_modulo_items IS 'Items do módulo';
```

### 3. Documentar Database

```markdown
# Database - Meu Módulo

## Tabelas Criadas

- `meu_modulo_items` - Items principais

## Dependências

- Core Database (profiles)

## Instalação

1. Executar `001_initial_schema.sql`
2. Verificar com: `SELECT * FROM meu_modulo_items;`
```

---

## 🔗 Estender Sistema Existente

### Exemplo: Adicionar Funcionalidade ao Auth

```typescript
// systems/auth/hooks/usePasswordReset.ts
import { useState } from 'react';
import { supabase } from '@/core/lib/supabase';

export function usePasswordReset() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const sendResetEmail = async (email: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  
  return { sendResetEmail, loading, error };
}
```

Adicionar ao `systems/auth/index.ts`:

```typescript
export { usePasswordReset } from './hooks/usePasswordReset';
```

---

## ✅ Checklist de Qualidade

Antes de considerar uma funcionalidade completa:

### Código
- [ ] TypeScript sem erros
- [ ] ESLint sem warnings
- [ ] Code formatado (Prettier)
- [ ] Sem console.log esquecidos

### Testes
- [ ] Testes unitários criados
- [ ] Coverage > 80%
- [ ] Casos de erro testados

### Documentação
- [ ] README.md criado/atualizado
- [ ] JSDoc em funções públicas
- [ ] Exemplos de uso incluídos
- [ ] Tipos documentados

### Performance
- [ ] Componentes memoizados se necessário
- [ ] Hooks otimizados
- [ ] Lazy loading quando aplicável

### Acessibilidade
- [ ] ARIA labels onde necessário
- [ ] Navegação por teclado
- [ ] Contraste adequado

### Database (se aplicável)
- [ ] Migrations SQL criadas
- [ ] RLS policies configuradas
- [ ] Índices adicionados
- [ ] Documentação completa

---

## 🔗 Próximos Passos

- 📖 **[Como Usar →](./COMO_USAR.md)** - Usar funcionalidades existentes
- 🔧 **[Como Desenvolver →](./COMO_DESENVOLVER.md)** - Fazer melhorias
- 🤝 **[Contribuir →](../contributing/README.md)** - Compartilhar seu código

---

**Última Atualização**: 06/11/2025  
**Versão do Core**: 1.0.0










