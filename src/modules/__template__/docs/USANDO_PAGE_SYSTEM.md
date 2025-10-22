# 📄 Usando Page System no Seu Módulo

O **Page System** (`@/core/page-system`) fornece componentes prontos para criar páginas com layout consistente, loading states, error handling e muito mais.

---

## 🎯 Componentes Principais

### 1. StandardPage

O componente mais usado. Fornece layout padronizado com header, loading e error states.

**Exemplo básico:**

```typescript
import { StandardPage } from '@/core/page-system';
import { Database } from 'lucide-react';

export function MinhaPage() {
  return (
    <StandardPage
      variant="default"  // ou "settings"
      header={{
        title: "Minha Página",
        description: "Descrição da página",
        icon: Database
      }}
    >
      {/* Seu conteúdo aqui */}
    </StandardPage>
  );
}
```

**Props disponíveis:**

```typescript
interface StandardPageProps {
  // Variante do layout
  variant?: 'default' | 'settings' | 'dashboard';
  
  // Header da página
  header: {
    title: string;
    description?: string;
    icon?: LucideIcon;
    actions?: React.ReactNode;  // Botões no header
  };
  
  // Estados
  loading?: boolean;           // Mostra loading state
  error?: Error | string;      // Mostra error state
  empty?: boolean;             // Mostra empty state
  
  // Conteúdo
  children: React.ReactNode;
  
  // Classes
  className?: string;
  contentClassName?: string;
}
```

**Exemplo com loading:**

```typescript
export function MinhaPage() {
  const { data, isLoading, error } = useMinhaQuery();

  return (
    <StandardPage
      variant="default"
      header={{ title: "Minha Página", icon: Database }}
      loading={isLoading}  // ← Loading automático
      error={error}        // ← Error handling automático
      empty={!data || data.length === 0}  // ← Empty state
    >
      {/* Renderizado apenas quando !loading && !error && !empty */}
      {data.map(item => <div key={item.id}>{item.name}</div>)}
    </StandardPage>
  );
}
```

---

### 2. TabPageSystem

Sistema de tabs avançado para páginas complexas.

**Exemplo:**

```typescript
import { TabPageSystem, createStructuredTab } from '@/core/page-system';
import { Settings, Database, Users } from 'lucide-react';

export function MinhaPageComTabs() {
  const tabs = [
    createStructuredTab({
      id: 'geral',
      label: 'Geral',
      icon: Settings,
      content: <ConfigGeralTab />
    }),
    createStructuredTab({
      id: 'database',
      label: 'Banco de Dados',
      icon: Database,
      content: <DatabaseTab />
    }),
    createStructuredTab({
      id: 'users',
      label: 'Usuários',
      icon: Users,
      content: <UsersTab />,
      badge: 'Admin'  // Badge opcional
    })
  ];

  return (
    <TabPageSystem
      title="Configurações Avançadas"
      description="Gerencie todas as configurações"
      tabs={tabs}
    />
  );
}
```

---

### 3. ContentWithMenu

Layout com sidebar + conteúdo (usado para dashboards com navegação lateral).

**Exemplo:**

```typescript
import { ContentWithMenu, ContentMenuItem } from '@/core/page-system';

export function MeuDashboard() {
  const menuItems: ContentMenuItem[] = [
    {
      id: 'overview',
      label: 'Visão Geral',
      icon: BarChart,
      content: <OverviewContent />
    },
    {
      id: 'details',
      label: 'Detalhes',
      icon: FileText,
      content: <DetailsContent />
    }
  ];

  return (
    <ContentWithMenu
      title="Meu Dashboard"
      menuItems={menuItems}
      defaultSelectedId="overview"
    />
  );
}
```

---

## 🎨 Variants do StandardPage

### default (Padrão)

```typescript
<StandardPage variant="default" header={{...}}>
  {/* Layout normal com header e conteúdo */}
</StandardPage>
```

### settings (Configurações)

```typescript
<StandardPage variant="settings" header={{...}}>
  {/* Layout otimizado para páginas de configuração */}
  {/* Espaçamento menor, foco no formulário */}
</StandardPage>
```

### dashboard (Dashboard)

```typescript
<StandardPage variant="dashboard" header={{...}}>
  {/* Layout para dashboards com métricas */}
  {/* Grid automático, responsivo */}
</StandardPage>
```

---

## 💡 Exemplos Práticos

### Página de Lista

```typescript
import { StandardPage } from '@/core/page-system';
import { useMinhaLista } from '../hooks/useMinhaLista';

export function ListaPage() {
  const { data, isLoading, error } = useMinhaLista();

  return (
    <StandardPage
      variant="default"
      header={{
        title: "Minha Lista",
        description: `${data?.length || 0} items encontrados`,
        icon: List,
        actions: (
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Item
          </Button>
        )
      }}
      loading={isLoading}
      error={error}
      empty={data?.length === 0}
    >
      <div className="space-y-4">
        {data.map(item => (
          <Card key={item.id}>
            <CardContent>{item.name}</CardContent>
          </Card>
        ))}
      </div>
    </StandardPage>
  );
}
```

### Página de Formulário

```typescript
import { StandardPage } from '@/core/page-system';

export function FormPage() {
  return (
    <StandardPage
      variant="settings"
      header={{
        title: "Novo Item",
        description: "Preencha os dados abaixo"
      }}
    >
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit}>
            {/* Seus campos */}
            <Button type="submit">Salvar</Button>
          </form>
        </CardContent>
      </Card>
    </StandardPage>
  );
}
```

### Dashboard com Métricas

```typescript
import { StandardPage } from '@/core/page-system';

export function Dashboard() {
  return (
    <StandardPage
      variant="dashboard"
      header={{
        title: "Dashboard",
        description: "Visão geral das métricas",
        icon: BarChart
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard title="Total" value="1,234" />
        <MetricCard title="Ativos" value="567" />
        <MetricCard title="Pendentes" value="89" />
      </div>
    </StandardPage>
  );
}
```

---

## 🔑 Dicas Importantes

### 1. Use variant apropriado

```typescript
// Páginas normais
variant="default"

// Páginas de configuração
variant="settings"

// Dashboards
variant="dashboard"
```

### 2. Loading state automático

```typescript
// NÃO faça:
if (isLoading) return <LoadingSpinner />;

// FAÇA:
<StandardPage loading={isLoading}>
```

### 3. Error handling automático

```typescript
// NÃO faça:
if (error) return <ErrorMessage error={error} />;

// FAÇA:
<StandardPage error={error}>
```

### 4. Actions no header

```typescript
<StandardPage
  header={{
    title: "...",
    actions: (
      <div className="flex gap-2">
        <Button>Ação 1</Button>
        <Button>Ação 2</Button>
      </div>
    )
  }}
>
```

---

## 📚 Mais Exemplos

Ver exemplos completos em:

- `src/core/page-system/examples/`
- `src/modules/atendimento/` (exemplo real)
- `src/modules/sistema/` (exemplo real)

---

**Documentação completa do Page System:** `src/core/page-system/README.md`


