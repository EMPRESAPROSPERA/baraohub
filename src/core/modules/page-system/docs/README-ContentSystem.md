# 🧩 Sistema de Conteúdo Modular - "Peças de Lego"

Sistema flexível de componentes que permite criar páginas de conteúdo com diferentes layouts de colunas, seguindo a lógica do Bootstrap Grid System.

## 📁 Estrutura do Sistema

```
src/components/
├── ui/
│   └── GridLayout.tsx        # Sistema de grid (equivalente ao Bootstrap)
├── content/
│   ├── ContentPage.tsx       # Páginas de conteúdo modulares
│   ├── ContentMenu.tsx       # Sistema de menu/navegação
│   ├── examples/
│   │   └── ExampleContentPages.tsx  # Exemplos de páginas
│   └── README-ContentSystem.md
└── pages/
    └── ContentSystemDemo.tsx  # Demonstração completa
```

## 🎯 Conceito

### Problema Resolvido

- **Menu/Navegação** abre diferentes **Páginas de Conteúdo**
- **Páginas de Conteúdo** são componentes independentes e reutilizáveis
- **Layouts flexíveis**: 1, 2, 3, 4 colunas (como Bootstrap)
- **Peças de Lego**: Componentes desacoplados para máxima reutilização

### Vantagens

✅ **Modularidade**: Cada página é um componente independente  
✅ **Reutilização**: Use a mesma página em diferentes contextos  
✅ **Flexibilidade**: Diferentes layouts de colunas  
✅ **Manutenibilidade**: Código organizado e fácil de manter  
✅ **Escalabilidade**: Adicionar novas páginas é simples  

## 🏗️ Componentes Principais

### 1. 📐 GridLayout.tsx - Sistema de Grid

Baseado no Bootstrap Grid System com Tailwind CSS:

```typescript
import { Grid } from '@/modules/page-system';

// Container principal
<Grid.Container padding="md" gap="lg">
  <Grid.Row align="center" justify="between">
    <Grid.Column span={6} spanMd={4} spanLg={3}>
      Conteúdo aqui
    </Grid.Column>
  </Grid.Row>
</Grid.Container>

// Layouts pré-definidos
<Grid.SingleColumn>Largura completa</Grid.SingleColumn>
<Grid.TwoColumns left={<>Esquerda</>} right={<>Direita</>} leftSpan={4} />
<Grid.ThreeColumns left={<>L</>} center={<>C</>} right={<>R</>} />
<Grid.FourColumns>{[<>1</>, <>2</>, <>3</>, <>4</>]}</Grid.FourColumns>
<Grid.DashboardLayout sidebar={<>Menu</>} main={<>Conteúdo</>} sidebarWidth={3} />
```

### 2. 📄 ContentPage.tsx - Páginas Modulares

Componentes de página para diferentes layouts:

```typescript
import { Content } from '@/modules/page-system';

// 1 Coluna (largura completa)
<Content.SingleColumn>
  <Content.Section title="Título" description="Descrição">
    Seu conteúdo aqui
  </Content.Section>
</Content.SingleColumn>

// 2 Colunas
<Content.TwoColumns
  left={<>Sidebar</>}
  right={<>Conteúdo principal</>}
  leftSpan={4}  // 4/12 = 33.33%
/>

// 3 Colunas
<Content.ThreeColumns
  left={<>Esquerda</>}
  center={<>Centro</>}
  right={<>Direita</>}
/>

// 4 Colunas
<Content.FourColumns
  columns={[<>Col 1</>, <>Col 2</>, <>Col 3</>, <>Col 4</>]}
/>

// Dashboard com sidebar
<Content.Dashboard
  sidebar={<>Menu lateral</>}
  main={<>Área principal</>}
  sidebarWidth={3}  // 3/12 = 25%
/>
```

### 3. 📋 ContentMenu.tsx - Sistema de Menu

Menu que abre diferentes páginas de conteúdo:

```typescript
import { ContentWithMenu, ContentMenuItem } from '@/modules/page-system';

const menuItems: ContentMenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: <BarChart3 className="h-4 w-4" />,
    component: DashboardPage,  // Sua página como componente
    description: 'Visão geral do sistema',
    badge: 'Novo',
    children: [  // Submenu opcional
      {
        id: 'metrics',
        label: 'Métricas',
        component: MetricsPage
      }
    ]
  }
];

// Menu completo com visualizador
<ContentWithMenu
  items={menuItems}
  defaultSelected="dashboard"
  menuVariant="sidebar"  // ou "tabs", "cards"
  layout="horizontal"    // ou "vertical"
  menuWidth="lg"        // "sm", "md", "lg"
/>
```

## 🎨 Layouts Disponíveis

### 1. 📱 Uma Coluna (Largura Completa)

```typescript
// Largura completa (sem padding interno)
export const FullWidthPage: React.FC = () => (
  <Content.SingleColumn padding="none">
    <Content.Section title="Configurações">
      <Content.Card>
        {/* Conteúdo de largura completa */}
      </Content.Card>
    </Content.Section>
  </Content.SingleColumn>
);

// Com padding interno (padrão)
export const PaddedPage: React.FC = () => (
  <Content.SingleColumn>  {/* padding="md" por padrão */}
    <Content.Section title="Formulário">
      <Content.Card>
        {/* Conteúdo com espaçamento interno */}
      </Content.Card>
    </Content.Section>
  </Content.SingleColumn>
);

// Largura limitada (para formulários centralizados)
export const CenteredFormPage: React.FC = () => (
  <Content.SingleColumn className="max-w-2xl mx-auto">
    <Content.Section title="Formulário">
      <Content.Card>
        {/* Formulário centralizado */}
      </Content.Card>
    </Content.Section>
  </Content.SingleColumn>
);
```

#### **⚠️ Importante - Padding**

- **`padding="none"`**: Largura 100% completa (ideal para dashboards, tabelas, listas)
- **`padding="md"` (padrão)**: Com espaçamento interno (ideal para formulários, textos)
- **`className="max-w-*"`**: Largura limitada (ideal para formulários centralizados)

### 2. 📊 Duas Colunas (Sidebar + Main)

```typescript
export const ReportPage: React.FC = () => {
  const sidebar = (
    <Content.Section title="Filtros">
      {/* Filtros aqui */}
    </Content.Section>
  );

  const main = (
    <Content.Section title="Relatório">
      {/* Relatório aqui */}
    </Content.Section>
  );

  return (
    <Content.TwoColumns
      left={sidebar}
      right={main}
      leftSpan={4}  // 4/12 = 33.33%
    />
  );
};
```

### 3. 🎛️ Três Colunas (Perfil + Config + Atividade)

```typescript
export const SettingsPage: React.FC = () => (
  <Content.ThreeColumns
    left={<ProfileSection />}
    center={<ConfigSection />}
    right={<ActivitySection />}
  />
);
```

### 4. 📈 Quatro Colunas (Métricas)

```typescript
export const MetricsPage: React.FC = () => {
  const metrics = [
    <MetricCard title="Vendas" value="R$ 125k" />,
    <MetricCard title="Clientes" value="1.254" />,
    <MetricCard title="Conversão" value="24.5%" />,
    <MetricCard title="Tickets" value="89" />
  ];

  return <Content.FourColumns columns={metrics} />;
};
```

### 5. 🏠 Dashboard Completo

```typescript
export const DashboardPage: React.FC = () => (
  <Content.Dashboard
    sidebar={<NavigationMenu />}
    main={<MainDashboard />}
    sidebarWidth={3}  // 3/12 = 25%
  />
);
```

## 🧩 Como Criar Novas "Peças de Lego"

### 1. Crie sua página de conteúdo

```typescript
// src/components/content/pages/MyCustomPage.tsx
import React from 'react';
import { Content } from '@/modules/page-system';

export const MyCustomPage: React.FC = () => (
  <Content.TwoColumns
    left={<>Meu sidebar</>}
    right={<>Meu conteúdo principal</>}
    leftSpan={4}
  />
);
```

### 2. Adicione no menu

```typescript
const menuItems: ContentMenuItem[] = [
  {
    id: 'my-page',
    label: 'Minha Página',
    icon: <Star className="h-4 w-4" />,
    component: MyCustomPage,  // ← Sua página aqui
    description: 'Descrição da minha página'
  }
];
```

### 3. Use onde quiser

```typescript
<ContentWithMenu
  items={menuItems}
  defaultSelected="my-page"
  menuVariant="sidebar"
/>
```

## 🎯 Variantes de Menu

### Sidebar (Padrão)

```typescript
<ContentWithMenu menuVariant="sidebar" />
```

- Menu lateral com árvore hierárquica
- Suporte a submenus
- Ícones e badges

### Tabs

```typescript
<ContentWithMenu menuVariant="tabs" />
```

- Navegação horizontal em tabs
- Ideal para poucas opções
- Visual limpo

### Cards

```typescript
<ContentWithMenu menuVariant="cards" />
```

- Menu em formato de cards
- Mostra descrições
- Visual atrativo para dashboards

## 🔧 Componentes Auxiliares

### Content.Section

```typescript
<Content.Section 
  title="Título da Seção"
  description="Descrição opcional"
  headerActions={<Button>Ação</Button>}
>
  Conteúdo da seção
</Content.Section>
```

### Content.Card

```typescript
<Content.Card 
  title="Título do Card"
  actions={<Button size="sm">Ação</Button>}
>
  Conteúdo do card
</Content.Card>
```

## 📊 Responsividade (Bootstrap-like)

O sistema segue a lógica do Bootstrap:

```typescript
<Grid.Column 
  span={12}     // Mobile: 100%
  spanSm={6}    // Small: 50%
  spanMd={4}    // Medium: 33.33%
  spanLg={3}    // Large: 25%
  spanXl={2}    // Extra Large: 16.66%
/>
```

Breakpoints:

- **sm**: 640px+
- **md**: 768px+
- **lg**: 1024px+
- **xl**: 1280px+
- **2xl**: 1536px+

## 🚀 Exemplo Completo

Ver `src/pages/ContentSystemDemo.tsx` para uma demonstração completa do sistema.

## 🎯 Benefícios vs Sistema Tradicional

### ❌ Antes (Sistema tradicional)

```typescript
// Página específica, não reutilizável
const SpecificPage = () => (
  <div className="p-6">
    <div className="grid grid-cols-3">
      {/* Layout hardcoded */}
    </div>
  </div>
);
```

### ✅ Agora (Sistema modular)

```typescript
// Componente reutilizável
export const MyPage: React.FC = () => (
  <Content.ThreeColumns
    left={<>A</>}
    center={<>B</>}
    right={<>C</>}
  />
);

// Use em qualquer lugar
<ContentWithMenu items={[{
  id: 'page',
  component: MyPage  // ← Reutilizável!
}]} />
```

## 🎨 Customização

### Espaçamentos

```typescript
<Grid.Container 
  gap="lg"        // none, sm, md, lg, xl
  padding="md"    // none, sm, md, lg, xl
>
```

### Alinhamento

```typescript
<Grid.Row 
  align="center"    // start, center, end, stretch
  justify="between" // start, center, end, between, around, evenly
>
```

### Classes customizadas

```typescript
<Content.TwoColumns 
  className="min-h-screen bg-gray-50"
  left={<>Sidebar</>}
  right={<>Main</>}
/>
```

Este sistema transforma o desenvolvimento em um processo de **"montagem de peças"**, onde você:

1. 🧩 **Cria** páginas como componentes independentes
2. 📋 **Organiza** via menu/navegação
3. 🔄 **Reutiliza** em diferentes contextos
4. 🎯 **Mantém** código limpo e escalável

**Resultado**: Desenvolvimento mais rápido, código mais limpo, maior flexibilidade! 🚀
