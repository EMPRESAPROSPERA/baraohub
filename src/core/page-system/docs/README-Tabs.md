# Sistema de Abas com ContentWithMenu

O `@/core/page-system` fornece um sistema robusto para criar páginas com navegação por abas usando o componente **`ContentWithMenu`**.

## 🎯 Visão Geral

O sistema de abas permite organizar conteúdo em seções navegáveis, mantendo a interface limpa e organizada. Cada aba pode conter componentes React completamente diferentes.

## 🏗️ Estrutura Básica

### 1. Importar os Componentes Necessários

```tsx
import { StandardPage, ContentWithMenu, ContentMenuItem } from '@/modules/page-system';
```

### 2. Definir os Componentes de Conteúdo

Cada aba precisa de um componente React que será renderizado:

```tsx
const FirstTabContent: React.FC = () => (
  <div className="p-6">
    <h3>Primeira Aba</h3>
    <p>Conteúdo da primeira aba...</p>
  </div>
);

const SecondTabContent: React.FC = () => (
  <div className="p-6">
    <h3>Segunda Aba</h3>
    <p>Conteúdo da segunda aba...</p>
  </div>
);
```

### 3. Configurar os Itens do Menu (Abas)

Use o tipo `ContentMenuItem[]` para definir suas abas:

```tsx
const tabItems: ContentMenuItem[] = [
  {
    id: 'first',                    // Identificador único da aba
    label: 'Primeira Aba',          // Texto visível na aba
    icon: <Bug className="h-4 w-4" />, // Ícone opcional
    component: FirstTabContent,      // Componente a ser renderizado
    description: 'Descrição da aba', // Descrição opcional
  },
  {
    id: 'second',
    label: 'Segunda Aba',
    icon: <Settings className="h-4 w-4" />,
    component: SecondTabContent,
    description: 'Outra descrição',
  },
];
```

### 4. Implementar na Página

```tsx
export const MyPage: React.FC = () => {
  return (
    <StandardPage
      header={{
        title: "Minha Página com Abas",
        description: "Descrição da página"
      }}
      content={{ padding: false }}
    >
      <ContentWithMenu
        items={tabItems}
        defaultSelected="first"        // Aba selecionada por padrão
        menuVariant="tabs"            // Define o estilo como abas
        layout="vertical"             // Abas no topo, conteúdo abaixo
        className="p-6"               // Padding adicional
      />
    </StandardPage>
  );
};
```

## ⚙️ Propriedades do ContentWithMenu

| Propriedade | Tipo | Padrão | Descrição |
|-------------|------|--------|-----------|
| `items` | `ContentMenuItem[]` | - | Array com as definições das abas |
| `defaultSelected` | `string` | - | ID da aba selecionada por padrão |
| `menuVariant` | `'tabs' \| 'sidebar' \| 'cards'` | `'sidebar'` | Estilo de navegação |
| `layout` | `'horizontal' \| 'vertical'` | `'horizontal'` | Layout das abas |
| `menuWidth` | `'sm' \| 'md' \| 'lg'` | `'md'` | Largura do menu (apenas horizontal) |
| `className` | `string` | - | Classes CSS adicionais |

## 🎨 Estilos de Navegação

### Tabs (Abas Horizontais)

```tsx
menuVariant="tabs"
```

- Abas horizontais no topo
- Ideal para páginas com poucas seções
- Layout limpo e organizado

### Sidebar (Menu Lateral)

```tsx
menuVariant="sidebar"
```

- Menu vertical à esquerda
- Suporta submenus aninhados
- Ideal para muitas opções

### Cards (Cards de Seleção)

```tsx
menuVariant="cards"
```

- Cards clicáveis
- Suporta descrições longas
- Ideal para dashboards

## 📱 Layouts Disponíveis

### Vertical (Recomendado para Abas)

```tsx
layout="vertical"
```

- Abas ficam no topo
- Conteúdo ocupa todo o espaço restante
- Melhor para páginas com abas

### Horizontal

```tsx
layout="horizontal"
```

- Menu e conteúdo lado a lado
- Menu tem largura fixa
- Ideal para menus laterais

## 🔧 Tipos TypeScript

### ContentMenuItem

```tsx
interface ContentMenuItem {
  id: string;                           // Identificador único
  label: string;                        // Texto visível
  icon?: React.ReactNode;               // Ícone opcional
  component: React.ComponentType<any>;  // Componente a renderizar
  props?: Record<string, any>;          // Props para o componente
  description?: string;                 // Descrição opcional
  badge?: string | number;              // Badge opcional
  disabled?: boolean;                   // Se a aba está desabilitada
  children?: ContentMenuItem[];         // Subitens (para sidebar)
}
```

## 📝 Exemplo Completo

```tsx
import React from 'react';
import { StandardPage, ContentWithMenu, ContentMenuItem } from '@/modules/page-system';
import { Bug, Settings, Database } from 'lucide-react';

// Componentes de conteúdo
const Tab1Content = () => <div>Conteúdo da aba 1</div>;
const Tab2Content = () => <div>Conteúdo da aba 2</div>;
const Tab3Content = () => <div>Conteúdo da aba 3</div>;

// Configuração das abas
const tabItems: ContentMenuItem[] = [
  {
    id: 'tab1',
    label: 'Primeira Aba',
    icon: <Bug className="h-4 w-4" />,
    component: Tab1Content,
    description: 'Descrição da primeira aba',
  },
  {
    id: 'tab2',
    label: 'Segunda Aba',
    icon: <Settings className="h-4 w-4" />,
    component: Tab2Content,
    description: 'Descrição da segunda aba',
  },
  {
    id: 'tab3',
    label: 'Terceira Aba',
    icon: <Database className="h-4 w-4" />,
    component: Tab3Content,
    description: 'Descrição da terceira aba',
  },
];

// Página principal
export const MyTabsPage: React.FC = () => {
  return (
    <StandardPage
      header={{
        title: "Página com Abas",
        description: "Demonstração do sistema de abas"
      }}
      content={{ padding: false }}
    >
      <ContentWithMenu
        items={tabItems}
        defaultSelected="tab1"
        menuVariant="tabs"
        layout="vertical"
        className="p-6"
      />
    </StandardPage>
  );
};
```

## 🚀 Funcionalidades Avançadas

### Badges nas Abas

```tsx
{
  id: 'notifications',
  label: 'Notificações',
  badge: '5', // Mostra "5" na aba
  component: NotificationsContent,
}
```

### Abas Desabilitadas

```tsx
{
  id: 'admin',
  label: 'Admin',
  disabled: true, // Aba não clicável
  component: AdminContent,
}
```

### Props para Componentes

```tsx
{
  id: 'user-profile',
  label: 'Perfil',
  component: UserProfileContent,
  props: { userId: '123', readOnly: false }, // Props passadas para o componente
}
```

## 💡 Dicas de Uso

1. **Use IDs únicos**: Cada aba deve ter um `id` único
2. **Ícones consistentes**: Use ícones do mesmo conjunto (ex: Lucide React)
3. **Layout vertical**: Para abas, use `layout="vertical"`
4. **Padding do conteúdo**: Configure `content={{ padding: false }}` no StandardPage
5. **Responsividade**: O sistema é responsivo por padrão

## 🔍 Exemplos no Código

- **DebugAndSettingsPage**: Página completa com sistema de debug
- **ExampleTabsPage**: Exemplo simples e didático
- **FunnelManagementTabs**: Exemplo de uso em contexto real

## 📚 Recursos Relacionados

- [README-Sidebar.md](./README-Sidebar.md) - Sistema de menu lateral
- [README.md](./README.md) - Visão geral do page-system
- [ContentMenu.tsx](../components/ContentMenu.tsx) - Implementação dos componentes
