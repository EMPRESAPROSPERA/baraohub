# Sistema de Módulos - Module Loader

## Visão Geral

O Module Loader é um sistema de descoberta automática de módulos que permite que cada módulo da aplicação registre seus menus, configurações e funcionalidades de forma declarativa, eliminando a necessidade de hardcoding.

## Arquitetura

```
┌────────────────────────────────────────────────────────────┐
│                    Application Startup                      │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│              moduleRegistry.ts                              │
│         initializeModules()                                 │
│                                                             │
│  • Registra módulo de Atendimento                           │
│  • Registra módulo de Comercial                             │
│  • Registra módulo de Financeiro                            │
│  • ... outros módulos                                       │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│              moduleLoader.ts                                │
│                                                             │
│  • Mantém registro central de módulos                       │
│  • Constrói menus dinamicamente                             │
│  • Constrói páginas de configuração                         │
│  • Aplica filtros de permissões                             │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│              Hooks (useModuleMenu, etc.)                    │
│                                                             │
│  • useModuleMenu() → Retorna itens de menu                  │
│  • useModuleSettings() → Retorna páginas de config         │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│              UI Components                                  │
│                                                             │
│  • AppSidebarDynamic → Menu lateral                         │
│  • DynamicSettingsPage → Página de configurações           │
└────────────────────────────────────────────────────────────┘
```

## Criando um Novo Módulo

### 1. Estrutura de Pastas

```
src/modules/seu-modulo/
├── config/
│   ├── module.config.ts      # Configuração principal
│   ├── menu.config.ts         # Itens de menu
│   ├── settings.config.tsx    # Páginas de configuração
│   └── index.ts
├── components/
├── hooks/
├── services/
├── settings/                  # Componentes de configuração
│   ├── components/
│   └── pages/
└── README.md
```

### 2. Criar menu.config.ts

```typescript
import { MenuItemConfig } from '@/core/module-loader';
import { YourIcon } from 'lucide-react';

export const seuModuloMenuConfig: MenuItemConfig[] = [
  {
    id: 'seu-modulo-item',
    label: 'Seu Módulo',
    path: '/seu-modulo',
    icon: YourIcon,
    description: 'Descrição do seu módulo',
    show: (permissions) => {
      // Lógica de permissões
      return permissions?.modules?.seu_modulo === true;
    },
    order: 50
  }
];
```

### 3. Criar settings.config.tsx

```typescript
import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { Settings } from 'lucide-react';

const SeuModuloSettings = lazy(() => 
  import('../settings/components/SeuModuloSettings').then(m => ({ 
    default: m.SeuModuloSettings 
  }))
);

export const seuModuloSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'seu-modulo-settings',
    label: 'Configurações do Módulo',
    icon: Settings,
    component: SeuModuloSettings,
    description: 'Configure seu módulo',
    show: (permissions) => permissions?.is_admin === true,
    order: 30
  }
];
```

### 4. Criar module.config.ts

```typescript
import { ModuleConfig } from '@/core/module-loader';
import { seuModuloMenuConfig } from './menu.config';
import { seuModuloSettingsConfig } from './settings.config';

export const seuModuloConfig: ModuleConfig = {
  id: 'seu-modulo',
  name: 'Seu Módulo',
  version: '1.0.0',
  description: 'Descrição do módulo',
  
  menu: seuModuloMenuConfig,
  settings: seuModuloSettingsConfig,
  
  permissions: ['seu_modulo'],
  order: 50,
  enabled: true
};

export default seuModuloConfig;
```

### 5. Registrar no Sistema

Adicione em `src/core/module-loader/moduleRegistry.ts`:

```typescript
import seuModuloConfig from '@/modules/seu-modulo/config';

export function initializeModules(): void {
  initializeModuleSystem();
  
  registerModule(atendimentoConfig);
  registerModule(seuModuloConfig); // ← Adicione aqui
}
```

## API

### Types

#### `ModuleConfig`

```typescript
interface ModuleConfig {
  id: string;                    // ID único do módulo
  name: string;                  // Nome display
  version: string;               // Versão (semver)
  description?: string;          // Descrição
  menu?: MenuItemConfig[];       // Itens de menu
  settings?: SettingsPageConfig[]; // Páginas de config
  permissions?: string[];        // Permissões necessárias
  order?: number;                // Ordem de carregamento
  enabled?: boolean;             // Se está ativo
}
```

#### `MenuItemConfig`

```typescript
interface MenuItemConfig {
  id: string;
  label: string;
  path?: string;
  icon?: LucideIcon;
  badge?: string;
  description?: string;
  children?: MenuItemConfig[];
  show?: boolean | ((permissions: any) => boolean);
  order?: number;
}
```

#### `SettingsPageConfig`

```typescript
interface SettingsPageConfig {
  id: string;
  label: string;
  icon?: LucideIcon;
  component: ComponentType<any> | LazyExoticComponent<ComponentType<any>>;
  description?: string;
  show?: boolean | ((permissions: any) => boolean);
  order?: number;
  children?: SettingsPageConfig[];
}
```

### Hooks

#### `useModuleMenu()`

Retorna itens de menu de todos os módulos registrados.

```typescript
const { menuItems, isLoading } = useModuleMenu();
```

#### `useModuleSettings()`

Retorna páginas de configuração de todos os módulos registrados.

```typescript
const { settingsPages, isLoading } = useModuleSettings();
```

### Functions

#### `registerModule(config: ModuleConfig)`

Registra um módulo no sistema.

#### `getModule(moduleId: string)`

Obtém configuração de um módulo específico.

#### `loadModules(options?: ModuleLoaderOptions)`

Carrega todos os módulos com filtros opcionais.

#### `initializeModuleSystem()`

Inicializa o sistema (chamar uma vez no startup).

## Permissões

O sistema suporta verificação de permissões em dois níveis:

### 1. Nível de Módulo

```typescript
{
  permissions: ['crm', 'admin']
}
```

### 2. Nível de Item

```typescript
{
  show: (permissions) => {
    return permissions?.is_admin === true;
  }
}
```

## Exemplos

### Menu Simples

```typescript
{
  id: 'dashboard',
  label: 'Dashboard',
  path: '/dashboard',
  icon: BarChart3,
  show: true,
  order: 1
}
```

### Menu com Submenu

```typescript
{
  id: 'comercial',
  label: 'Comercial',
  icon: Users,
  show: (p) => p?.modules?.crm === true,
  children: [
    {
      id: 'vendas',
      label: 'Vendas',
      path: '/comercial/vendas',
      show: true
    }
  ]
}
```

### Configuração Condicional

```typescript
{
  id: 'admin-settings',
  label: 'Configurações Admin',
  component: AdminSettings,
  show: (permissions) => {
    return permissions?.is_admin && permissions?.role !== 'parceiro';
  }
}
```

## Benefícios

1. **Modularização**: Cada módulo é autocontido
2. **Escalabilidade**: Adicionar módulos sem modificar código existente
3. **Manutenibilidade**: Configurações centralizadas por módulo
4. **Descoberta Automática**: Menus e configs aparecem automaticamente
5. **Type Safety**: TypeScript garante tipos corretos
6. **Lazy Loading**: Componentes carregados sob demanda

## Migração

Para migrar código existente:

1. Criar estrutura `config/` no módulo
2. Mover itens de menu hardcoded para `menu.config.ts`
3. Mover páginas de config para `settings.config.tsx`
4. Criar `module.config.ts`
5. Registrar em `moduleRegistry.ts`
6. Remover código hardcoded do menu/settings

## Troubleshooting

### Módulo não aparece no menu

- Verificar se está registrado em `moduleRegistry.ts`
- Verificar função `show` nas permissões
- Verificar `enabled: true` no config

### Configuração não carrega

- Verificar lazy loading do componente
- Verificar permissões
- Ver console para erros de import

### Ordem incorreta

- Ajustar propriedade `order` (menor = primeiro)

## Roadmap

- [ ] Suporte a hooks de lifecycle
- [ ] Sistema de dependências entre módulos
- [ ] Validação de configuração
- [ ] Hot reload de módulos
- [ ] Dashboard de módulos ativos


