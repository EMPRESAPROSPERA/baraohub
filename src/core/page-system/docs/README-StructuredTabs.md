# 🎯 Sistema de Abas Padronizado - TabPageSystem

O `@/core/page-system` agora inclui um sistema completo e padronizado para criar páginas com abas que seguem uma estrutura consistente: **Header + Content + Footer + Sistema de Colunas**.

## 🏗️ Estrutura Padronizada

Cada aba segue uma estrutura consistente:

```
┌─────────────────────────────────────┐
│              HEADER                 │ ← Título, subtítulo e ações
├─────────────────────────────────────┤
│                                     │
│              CONTENT                │ ← Conteúdo principal com sistema de colunas
│           [Colunas]                 │
│                                     │
├─────────────────────────────────────┤
│              FOOTER                 │ ← Ações e informações adicionais
└─────────────────────────────────────┘
```

## 🚀 Como Usar

### 1. Importar os Componentes

```tsx
import { 
  TabPageSystem, 
  createStructuredTab, 
  createColumn 
} from '@/modules/page-system';
```

### 2. Definir as Abas

```tsx
const tabSections = [
  createStructuredTab('dashboard', 'Dashboard', {
    icon: <BarChart3 className="h-4 w-4" />,
    description: 'Visão geral do sistema',
    header: {
      title: 'Dashboard Principal',
      subtitle: 'Monitore os principais indicadores',
      actions: <button>Atualizar</button>
    },
    content: {
      padding: 'lg',
      columns: [
        createColumn('stats', <StatsComponent />, { span: 8, title: 'Estatísticas' }),
        createColumn('chart', <ChartComponent />, { span: 4, title: 'Gráfico' })
      ]
    },
    footer: {
      children: <span>Última atualização: há 5 minutos</span>,
      sticky: true
    }
  })
];
```

### 3. Implementar na Página

```tsx
export const MyPage = () => (
  <StandardPage header={{ title: "Minha Página" }}>
    <TabPageSystem
      sections={tabSections}
      defaultSelected="dashboard"
      variant="tabs"
      layout="vertical"
    />
  </StandardPage>
);
```

## 📋 Tipos e Interfaces

### TabSection

```tsx
interface TabSection {
  id: string;                    // Identificador único
  label: string;                 // Texto visível na aba
  icon?: React.ReactNode;        // Ícone da aba
  description?: string;           // Descrição da aba
  badge?: string | number;       // Badge para notificações
  disabled?: boolean;            // Se a aba está desabilitada
  children?: TabSection[];       // Sub-abas
  
  // Estrutura padronizada
  header?: TabHeader;            // Header da aba
  content?: TabContent;          // Conteúdo com sistema de colunas
  footer?: TabFooter;            // Footer da aba
}
```

### TabHeader

```tsx
interface TabHeader {
  title: string;                 // Título principal
  subtitle?: string;             // Subtítulo/descrição
  actions?: React.ReactNode;     // Botões e ações
  className?: string;            // Classes CSS adicionais
}
```

### TabContent

```tsx
interface TabContent {
  children: React.ReactNode;     // Conteúdo direto (sem colunas)
  columns?: TabColumn[];         // Sistema de colunas
  className?: string;            // Classes CSS adicionais
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}
```

### TabColumn

```tsx
interface TabColumn {
  id: string;                    // Identificador da coluna
  title?: string;                // Título da coluna
  children: React.ReactNode;     // Conteúdo da coluna
  span?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12;  // Largura da coluna
  spanSm?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12; // Largura em telas pequenas
  spanMd?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12; // Largura em telas médias
  spanLg?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12; // Largura em telas grandes
  spanXl?: 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12; // Largura em telas extra grandes
  className?: string;            // Classes CSS adicionais
}
```

### TabFooter

```tsx
interface TabFooter {
  children: React.ReactNode;     // Conteúdo do footer
  className?: string;            // Classes CSS adicionais
  sticky?: boolean;              // Se deve ficar fixo na parte inferior
}
```

## 🎨 Sistema de Colunas

### Grid Responsivo

O sistema usa um grid de 12 colunas baseado no Tailwind CSS:

```tsx
// Coluna que ocupa 8/12 colunas (2/3 da largura)
createColumn('main', <MainContent />, { span: 8 })

// Coluna que ocupa 4/12 colunas (1/3 da largura)
createColumn('sidebar', <SidebarContent />, { span: 4 })

// Layout responsivo
createColumn('content', <Content />, { 
  span: 12,      // Mobile: largura total
  spanMd: 8,     // Tablet: 2/3 da largura
  spanLg: 6      // Desktop: 1/2 da largura
})
```

### Exemplos de Layouts

#### Layout 2 Colunas (8 + 4)

```tsx
columns: [
  createColumn('main', <MainContent />, { span: 8, title: 'Conteúdo Principal' }),
  createColumn('sidebar', <SidebarContent />, { span: 4, title: 'Barra Lateral' })
]
```

#### Layout 3 Colunas (4 + 4 + 4)

```tsx
columns: [
  createColumn('left', <LeftContent />, { span: 4, title: 'Esquerda' }),
  createColumn('center', <CenterContent />, { span: 4, title: 'Centro' }),
  createColumn('right', <RightContent />, { span: 4, title: 'Direita' })
]
```

#### Layout Responsivo

```tsx
columns: [
  createColumn('content', <Content />, { 
    span: 12,      // Mobile: largura total
    spanMd: 8,     // Tablet: 2/3
    spanLg: 6      // Desktop: 1/2
  }),
  createColumn('sidebar', <Sidebar />, { 
    span: 12,      // Mobile: largura total
    spanMd: 4,     // Tablet: 1/3
    spanLg: 6      // Desktop: 1/2
  })
]
```

## 🔧 Helpers para Criação

### createSimpleTab

Cria uma aba simples sem estrutura complexa:

```tsx
const simpleTab = createSimpleTab(
  'simple',
  'Aba Simples',
  <div>Conteúdo simples aqui</div>,
  {
    icon: <Settings className="h-4 w-4" />,
    description: 'Uma aba simples',
    badge: '3'
  }
);
```

### createStructuredTab

Cria uma aba com estrutura completa:

```tsx
const structuredTab = createStructuredTab('dashboard', 'Dashboard', {
  icon: <BarChart3 className="h-4 w-4" />,
  description: 'Visão geral do sistema',
  header: {
    title: 'Dashboard Principal',
    subtitle: 'Monitore os principais indicadores',
    actions: <button>Atualizar</button>
  },
  content: {
    padding: 'lg',
    columns: [/* ... */]
  },
  footer: {
    children: <span>Última atualização: há 5 minutos</span>,
    sticky: true
  }
});
```

### createColumn

Cria uma coluna para o sistema de grid:

```tsx
const column = createColumn(
  'stats',
  <StatsComponent />,
  {
    title: 'Estatísticas',
    span: 6,
    spanMd: 8,
    spanLg: 4,
    className: 'bg-gray-50'
  }
);
```

## 📱 Variantes de Navegação

### Tabs (Abas Horizontais)

```tsx
variant="tabs"
```

- Abas horizontais no topo
- Ideal para poucas seções
- Layout limpo e organizado

### Sidebar (Menu Lateral)

```tsx
variant="sidebar"
```

- Menu vertical à esquerda
- Suporta sub-abas aninhadas
- Ideal para muitas opções

### Cards (Cards de Seleção)

```tsx
variant="cards"
```

- Cards clicáveis
- Suporta descrições longas
- Ideal para dashboards

## 🔄 Layouts Disponíveis

### Vertical (Recomendado para Abas)

```tsx
layout="vertical"
```

- Navegação no topo
- Conteúdo ocupa todo o espaço restante
- Melhor para páginas com abas

### Horizontal

```tsx
layout="horizontal"
```

- Navegação e conteúdo lado a lado
- Navegação tem largura fixa
- Ideal para menus laterais

## 🌟 Funcionalidades Avançadas

### Sub-abas Aninhadas

```tsx
createStructuredTab('users', 'Usuários', {
  // ... configurações da aba principal
  children: [
    createStructuredTab('user-list', 'Lista', {
      content: { children: <UserList /> }
    }),
    createStructuredTab('user-settings', 'Configurações', {
      content: { children: <UserSettings /> }
    })
  ]
})
```

### Abas Desabilitadas

```tsx
createStructuredTab('debug', 'Debug', {
  disabled: true, // Aba não clicável
  content: { children: <div>Esta aba está desabilitada</div> }
})
```

### Footer Sticky

```tsx
footer: {
  children: <button>Salvar</button>,
  sticky: true // Fica fixo na parte inferior
}
```

### Sistema de Padding

```tsx
content: {
  padding: 'lg', // none | sm | md | lg | xl
  children: <Content />
}
```

## 📝 Exemplo Completo

```tsx
import React from 'react';
import { StandardPage, TabPageSystem, createStructuredTab, createColumn } from '@/modules/page-system';
import { BarChart3, Users, Settings } from 'lucide-react';

const tabSections = [
  createStructuredTab('dashboard', 'Dashboard', {
    icon: <BarChart3 className="h-4 w-4" />,
    header: {
      title: 'Dashboard Principal',
      subtitle: 'Monitore os principais indicadores',
      actions: <button>Atualizar</button>
    },
    content: {
      columns: [
        createColumn('stats', <StatsComponent />, { span: 8, title: 'Estatísticas' }),
        createColumn('chart', <ChartComponent />, { span: 4, title: 'Gráfico' })
      ]
    },
    footer: {
      children: <span>Última atualização: há 5 minutos</span>
    }
  }),
  
  createStructuredTab('users', 'Usuários', {
    icon: <Users className="h-4 w-4" />,
    content: { children: <UserList /> }
  })
];

export const MyPage = () => (
  <StandardPage header={{ title: "Minha Página" }}>
    <TabPageSystem
      sections={tabSections}
      defaultSelected="dashboard"
      variant="tabs"
      layout="vertical"
    />
  </StandardPage>
);
```

## 💡 Dicas de Uso

1. **Use IDs únicos**: Cada aba e coluna deve ter um `id` único
2. **Estrutura consistente**: Mantenha Header + Content + Footer em todas as abas
3. **Sistema de colunas**: Use o grid de 12 colunas para layouts responsivos
4. **Sub-abas**: Use `children` para criar hierarquias de navegação
5. **Padding consistente**: Use os níveis de padding predefinidos
6. **Footer sticky**: Use para ações importantes que devem estar sempre visíveis

## 🔍 Exemplos no Código

- **ExampleStructuredTabs**: Exemplo completo com todas as funcionalidades
- **TabPageSystem**: Implementação principal do sistema
- **Helpers**: Funções auxiliares para criação rápida

## 📚 Recursos Relacionados

- [README-Tabs.md](./README-Tabs.md) - Sistema de abas básico
- [README.md](./README.md) - Visão geral do page-system
- [GridLayout.tsx](../components/GridLayout.tsx) - Sistema de grid base
