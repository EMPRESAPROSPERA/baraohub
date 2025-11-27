# 📄 Sistema de Páginas Modulares v2.0

Este sistema fornece componentes reutilizáveis e flexíveis para criar páginas com layout consistente em todo o aplicativo.

## 🧩 Componentes Disponíveis

### 1. `StandardPage` - Componente Completo (Recomendado)

Versão melhorada com suporte a variants, filtros e layouts específicos:

```tsx
import { StandardPage } from '@/core/ui/library/StandardPage';
import { Button } from '@/core/ui/library/button';

const MinhaPage = () => {
  return (
    <StandardPage
      variant="dashboard"
      header={{
        title: "Minha Página",
        description: "Descrição da página",
        actions: <Button>Ação</Button>
      }}
      filters={<FiltersComponent />}
    >
      <div>Conteúdo da página aqui</div>
    </StandardPage>
  );
};
```

### 2. `FlexiblePage` - Para Layouts Complexos

Para páginas com múltiplas seções customizadas:

```tsx
import { FlexiblePage } from '@/core/ui/library/FlexiblePage';

const PaginaComplexa = () => {
  return (
    <FlexiblePage
      header={{
        title: "Layout Complexo",
        actions: <Button>Ação</Button>
      }}
      sections={[
        {
          id: "filters",
          content: <FiltersComponent />,
          className: "bg-white border-b",
          padding: true
        },
        {
          id: "tabs",
          content: <TabsNavigation />,
          className: "bg-gray-50",
          padding: false
        }
      ]}
    >
      <MainContent />
    </FlexiblePage>
  );
};
```

### 3. `usePageConfig` - Hook para Configurações

Configurações automáticas baseadas no tipo da página:

```tsx
import { usePageConfig } from '@/hooks/usePageConfig';
import { StandardPage } from '@/core/ui/library/StandardPage';

const DashboardPage = () => {
  const config = usePageConfig('dashboard', {
    content: { maxWidth: '1200px' }
  });

  return (
    <StandardPage
      container={config.container}
      content={config.content}
      header={{ title: "Dashboard" }}
    >
      <MetricsGrid />
    </StandardPage>
  );
};
```

### 2. Componentes Individuais

Para mais controle, use os componentes separadamente:

```tsx
import { PageContainer } from '@/core/ui/library/PageContainer';
import { PageHeader } from '@/core/ui/library/PageHeader';
import { PageContent } from '@/core/ui/library/PageContent';

const MinhaPageCustomizada = () => {
  return (
    <PageContainer>
      <PageHeader 
        title="Título"
        description="Descrição"
        actions={<button>Ação</button>}
      />
      <PageContent>
        <div>Conteúdo personalizado</div>
      </PageContent>
    </PageContainer>
  );
};
```

## 🎨 Variantes Disponíveis

### `variant="default"` - Página Padrão

```tsx
<StandardPage
  variant="default"
  header={{ title: "Página Padrão" }}
>
  <Content />
</StandardPage>
```

### `variant="dashboard"` - Dashboard com Métricas

```tsx
<StandardPage
  variant="dashboard"
  header={{ 
    title: "Dashboard Executivo",
    actions: <RefreshButton />
  }}
  filters={<DateRangeFilter />}
  container={{
    className: "bg-gradient-to-br from-blue-50 to-indigo-100"
  }}
>
  <MetricsGrid />
</StandardPage>
```

### `variant="live"` - Páginas em Tempo Real

```tsx
<StandardPage
  variant="live"
  header={{ 
    title: "Chat Live",
    actions: <StatusIndicator />
  }}
  content={{
    className: "mx-4"  // Margens específicas
  }}
>
  <div style={{ height: 'calc(100vh - 6rem)' }}>
    <ChatLayout />
  </div>
</StandardPage>
```

### `variant="analytics"` - Análises e Relatórios

```tsx
<StandardPage
  variant="analytics"
  header={{
    title: "Indicadores de Performance",
    description: "Última atualização: há 5 minutos",
    actions: <ExportButton />
  }}
  filters={<ComplexFilters />}
>
  <ReportsGrid />
</StandardPage>
```

## 📖 Exemplos de Uso por Caso

### Página Simples

```tsx
<StandardPage
  header={{
    title: "Dashboard",
    description: "Visão geral do sistema"
  }}
>
  <div className="grid grid-cols-2 gap-4">
    <div>Card 1</div>
    <div>Card 2</div>
  </div>
</StandardPage>
```

### Página com Ações no Header

```tsx
<StandardPage
  header={{
    title: "Usuários",
    description: "Gerenciar usuários do sistema",
    actions: (
      <div className="flex gap-2">
        <Button variant="outline">Exportar</Button>
        <Button>Novo Usuário</Button>
      </div>
    )
  }}
>
  <UsersTable />
</StandardPage>
```

### Página com Tabs

```tsx
<StandardPage
  header={{
    title: "Configurações",
    description: "Configurações do sistema"
  }}
>
  <Tabs defaultValue="geral">
    <TabsList>
      <TabsTrigger value="geral">Geral</TabsTrigger>
      <TabsTrigger value="seguranca">Segurança</TabsTrigger>
    </TabsList>
    <TabsContent value="geral">
      <ConfiguracoesGerais />
    </TabsContent>
    <TabsContent value="seguranca">
      <ConfiguracoesSeguranca />
    </TabsContent>
  </Tabs>
</StandardPage>
```

### Página sem Padding Interno

```tsx
<StandardPage
  header={{
    title: "Mapa",
    description: "Visualização geográfica"
  }}
  content={{ padding: false }}
>
  <div className="h-full">
    <MapComponent />
  </div>
</StandardPage>
```

### Página com Layout Customizado

```tsx
<StandardPage
  header={{
    title: "Relatórios",
    description: "Análises e relatórios"
  }}
  container={{ fullHeight: false }}
  content={{ className: "bg-gray-50" }}
>
  <RelatóriosGrid />
</StandardPage>
```

## 🎨 Personalização

### Props do Header

- `title`: Título principal (obrigatório)
- `description`: Subtítulo/descrição (opcional)
- `actions`: Elementos para o lado direito (botões, etc.)
- `className`: Classes CSS adicionais

### Props do Container

- `fullHeight`: Se usa altura total da tela (padrão: true)
- `className`: Classes CSS adicionais

### Props do Content

- `padding`: Se adiciona padding interno (padrão: true)
- `className`: Classes CSS adicionais

## 🔄 Migração de Páginas Existentes

### Antes (Estrutura Manual)

```tsx
const MinhaPage = () => {
  return (
    <div className="h-screen flex flex-col bg-background">
      <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-600 mx-4 px-6 py-4 shadow-inner">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">Título</h1>
            <p className="text-xs text-muted-foreground">Descrição</p>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6">
        <div>Conteúdo</div>
      </div>
    </div>
  );
};
```

### Depois (Usando StandardPage)

```tsx
import { StandardPage } from '@/core/ui/library/StandardPage';

const MinhaPage = () => {
  return (
    <StandardPage
      header={{
        title: "Título",
        description: "Descrição"
      }}
    >
      <div>Conteúdo</div>
    </StandardPage>
  );
};
```

## ✅ Benefícios

1. **Consistência**: Layout uniforme em todas as páginas
2. **Manutenibilidade**: Mudanças centralizadas nos componentes
3. **Produtividade**: Menos código boilerplate
4. **Flexibilidade**: Personalizável quando necessário
5. **TypeScript**: Tipagem completa para maior segurança
6. **Acessibilidade**: Headers semânticos e ARIA labels incluídos

## 🚀 Novas Páginas

Para criar uma nova página, simplesmente use:

```tsx
import { StandardPage } from '@/core/ui/library/StandardPage';

const NovaPage = () => {
  return (
    <StandardPage
      header={{
        title: "Nova Página",
        description: "Descrição da nova funcionalidade"
      }}
    >
      {/* Seu conteúdo aqui */}
    </StandardPage>
  );
};

export default NovaPage;
```

Pronto! Sua página já terá o layout padronizado automaticamente. 🎉
