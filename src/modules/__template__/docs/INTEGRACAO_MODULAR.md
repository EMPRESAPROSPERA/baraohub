# 🔌 Integração Modular - Como Funciona

Entenda como seu módulo se integra ao sistema sem tocar em código externo.

---

## 🎯 O Que Fica DENTRO do Seu Módulo

### ✅ Você Controla 100%

```
src/modules/seu-modulo/
├── config/                    ← Você cria
│   ├── module.config.ts       ← Você configura
│   ├── menu.config.ts          ← Você define menus
│   └── settings.config.tsx     ← Você define settings
├── components/                 ← Seus componentes
├── hooks/                      ← Seus hooks
├── services/                   ← Seus services
├── types/                      ← Seus types
└── README.md                   ← Sua documentação
```

**IMPORTANTE:** Tudo fica dentro da pasta do módulo. NADA fica fora!

---

## 🔮 O Que Fica FORA (Auto-Discovery)

### ❌ Você NÃO Toca em Nada Externo

```
❌ NÃO precisa modificar App.tsx
❌ NÃO precisa adicionar rotas
❌ NÃO precisa importar em lugar nenhum
❌ NÃO precisa registrar manualmente
❌ NÃO precisa modificar core
❌ NÃO precisa modificar outros módulos
```

### ✅ Core Descobre Automaticamente

```typescript
// src/core/bootstrap/registerModules.ts faz isso por você:

const moduleConfigs = import.meta.glob(
  '/src/modules/*/config/module.config.ts',  // ← Busca TODOS
  { eager: true }
);

// Para cada módulo encontrado:
for (const [path, module] of Object.entries(moduleConfigs)) {
  registerModule(module.default);  // ← Registra automaticamente!
}
```

---

## 🚀 Ciclo de Vida do Módulo

### 1. Você Cria a Pasta

```bash
mkdir src/modules/meu-modulo
```

### 2. Você Cria o Config

```typescript
// src/modules/meu-modulo/config/module.config.ts
export const meuModuloConfig = {
  id: 'meu-modulo',
  name: 'Meu Módulo',
  version: '1.0.0',
  menu: [...],
  settings: [...]
};
```

### 3. Core Descobre Automaticamente

Quando a aplicação inicia (`npm run dev`):

```typescript
1. Core escaneia: '/src/modules/*/config/module.config.ts'
2. Encontra: '/src/modules/meu-modulo/config/module.config.ts'
3. Registra: meuModuloConfig
4. Console: "✅ Registrando módulo: Meu Módulo (meu-modulo)"
```

### 4. Sistema Usa Seu Módulo

```typescript
// Seus menus aparecem na sidebar
<DynamicSidebar />  // ← Injeta seus menu items

// Suas settings aparecem em /dynamic-settings
<DynamicSettingsPage />  // ← Injeta suas settings pages

// Seu módulo aparece em /modules-overview
<ModulesOverview />  // ← Lista seu módulo
```

---

## 📋 Estrutura de module.config.ts

### Campos Obrigatórios

```typescript
import { ModuleConfig } from '@/core/module-loader';
import { meuModuloMenuConfig } from './menu.config';
import { meuModuloSettingsConfig } from './settings.config';

export const meuModuloConfig: ModuleConfig = {
  // ✅ OBRIGATÓRIO: ID único (kebab-case)
  id: 'meu-modulo',
  
  // ✅ OBRIGATÓRIO: Nome para exibição
  name: 'Meu Módulo',
  
  // ✅ OBRIGATÓRIO: Versão semântica
  version: '1.0.0',
  
  // ✅ OBRIGATÓRIO: Menu items (pode ser array vazio)
  menu: meuModuloMenuConfig,
  
  // ✅ OBRIGATÓRIO: Settings pages (pode ser array vazio)
  settings: meuModuloSettingsConfig,
  
  // ⚠️ OPCIONAL: Descrição
  description: 'Descrição do módulo',
  
  // ⚠️ OPCIONAL: Habilitado (default: true)
  enabled: true,
  
  // ⚠️ OPCIONAL: Ordem de carregamento
  order: 10
};

// ✅ IMPORTANTE: Export como default!
export default meuModuloConfig;
```

---

## 🎨 Menu Configuration

### menu.config.ts

```typescript
import { MenuItemConfig } from '@/core/module-loader';
import { Home } from 'lucide-react';

export const meuModuloMenuConfig: MenuItemConfig[] = [
  {
    id: 'meu-modulo-home',          // ID único
    label: 'Dashboard',             // Label no menu
    path: '/meu-modulo/dashboard',  // Path da rota
    icon: Home,                     // Ícone (lucide-react)
    description: 'Dashboard principal',
    show: (permissions) => true,    // Lógica de visibilidade
    order: 10                       // Ordem no menu
  }
];
```

**Se não tiver menus:**

```typescript
export const meuModuloMenuConfig: MenuItemConfig[] = [];
```

---

## ⚙️ Settings Configuration

### settings.config.tsx

```typescript
import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { Settings } from 'lucide-react';

const MinhasSettings = lazy(() =>
  import('../settings/components/MinhasSettings').then(m => ({
    default: m.MinhasSettings
  }))
);

export const meuModuloSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'meu-modulo-config',
    label: 'Configurações',
    icon: Settings,
    component: MinhasSettings,
    
    // ✅ IMPORTANTE: category agrupa visualmente
    category: 'Meu Módulo',
    
    // ⚠️ OPCIONAL: Badge
    badge: 'v1.0',
    
    // ⚠️ OPCIONAL: Descrição
    description: 'Configurações do módulo',
    
    // ⚠️ OPCIONAL: Função de visibilidade
    show: (permissions) => permissions?.is_admin === true,
    
    // ⚠️ OPCIONAL: Ordem dentro da categoria
    order: 10
  }
];
```

**Se não tiver settings:**

```typescript
export const meuModuloSettingsConfig: SettingsPageConfig[] = [];
```

---

## 🔐 Sistema de Permissões

### Como Funciona

```typescript
// Você define a lógica no config:
show: (permissions) => {
  return permissions?.is_admin === true;
}

// Core chama essa função automaticamente:
const userPermissions = getUserPermissions();
const shouldShow = menuItem.show(userPermissions);

// Se retornar false, o item não aparece!
```

### Exemplos de Lógica

```typescript
// Apenas admins
show: (permissions) => permissions?.is_admin === true

// Admin OU role específico
show: (permissions) => 
  permissions?.is_admin === true || 
  permissions?.role === 'gerente'

// Usuário ativo
show: (permissions) => permissions?.is_active === true

// Sempre visível
show: (permissions) => true

// Ou simplesmente:
show: true
```

---

## 🔗 Como Menus São Injetados

### 1. Você Define

```typescript
// src/modules/meu-modulo/config/menu.config.ts
export const meuModuloMenuConfig = [
  { id: 'x', label: 'Dashboard', path: '/x' }
];
```

### 2. Core Coleta

```typescript
// src/core/module-loader/moduleLoader.ts
export function getMenuItems(permissions) {
  const allMenus = [];
  
  modules.forEach(module => {
    allMenus.push(...module.menu);  // ← Coleta seus menus
  });
  
  return allMenus.filter(menu => shouldShow(menu, permissions));
}
```

### 3. Sidebar Renderiza

```typescript
// src/core/ui/DynamicSidebar/DynamicSidebar.tsx
export function DynamicSidebar() {
  const { menuItems } = useModuleMenu();  // ← Inclui seus menus!
  
  return (
    <div>
      {menuItems.map(item => <MenuItem {...item} />)}
    </div>
  );
}
```

---

## ⚙️ Como Settings São Injetadas

### 1. Você Define

```typescript
// src/modules/meu-modulo/config/settings.config.tsx
export const meuModuloSettingsConfig = [
  { 
    id: 'x', 
    label: 'Config', 
    category: 'Meu Módulo',
    component: MinhasSettings 
  }
];
```

### 2. Core Coleta e Agrupa

```typescript
// src/core/module-loader/hooks/useModuleSettings.ts
export function useModuleSettings() {
  const settingsPages = getSettingsPages();  // ← Todas settings
  
  const settingsByCategory = groupBy(settingsPages, 'category');
  // {
  //   'Meu Módulo': [...suas settings],
  //   'Outro Módulo': [...]
  // }
  
  return { settingsByCategory };
}
```

### 3. DynamicSettingsPage Renderiza

```typescript
// src/core/ui/DynamicSettings/DynamicSettingsPage.tsx
export function DynamicSettingsPage() {
  const { settingsByCategory } = useModuleSettings();
  
  return (
    <div>
      {/* Para cada categoria */}
      {categories.map(category => (
        <SettingsCategory
          category={category}
          settings={settingsByCategory[category]}  // ← Suas settings!
        />
      ))}
    </div>
  );
}
```

---

## 🎯 Resultado Final

### O que você faz

```typescript
1. Criar pasta src/modules/meu-modulo/
2. Criar config/module.config.ts
```

### O que acontece automaticamente

```typescript
✅ Core descobre módulo
✅ Registra configurações
✅ Menus aparecem na sidebar
✅ Settings aparecem em /dynamic-settings
✅ Módulo aparece em /modules-overview
✅ Permissões são respeitadas
✅ Ordenação é aplicada
```

### O que você NÃO precisa fazer

```typescript
❌ Modificar App.tsx
❌ Adicionar rotas
❌ Importar em outros arquivos
❌ Registrar manualmente
❌ Modificar core
❌ Tocar em outros módulos
```

---

## 🏆 Benefícios

1. **Independência:** Módulo é auto-contido
2. **Simplicidade:** Apenas criar configs
3. **Automação:** Core faz todo o trabalho
4. **Escalabilidade:** Adicionar módulos não aumenta complexidade
5. **Manutenibilidade:** Cada módulo é isolado

---

**Sistema Modular:** v2.1.0  
**Atualizado:** 2025-01-09


