# 📄 Sistema de Páginas Modulares v3.0 - COMPLETO

Sistema robusto e completo para criação de páginas com estados automáticos, variants especializados e componentes de esqueleto reutilizáveis.

## 🚀 **NOVIDADES V3.0**

✨ **Estados Automáticos**: Loading, Error, Empty integrados  
🎯 **Novos Variants**: Form, Table, Chat, Reports  
🧩 **Componentes de Estado**: LoadingStates, ErrorStates, EmptyStates  
⚡ **Performance**: Otimizações e melhores práticas  
🔧 **TypeScript**: Tipagem completa e robusta  

## 🎯 **VARIANTS DISPONÍVEIS**

### 1. **`default`** - Página Padrão

```tsx
<StandardPage
  variant="default"
  header={{ title: "Página Padrão" }}
>
  <Content />
</StandardPage>
```

### 2. **`dashboard`** - Dashboards e Métricas

```tsx
<StandardPage
  variant="dashboard"
  header={{ 
    title: "Dashboard Executivo",
    actions: <RefreshButton />
  }}
  loading={isLoading}
  loadingProps={{ variant: "dashboard" }}
>
  <MetricsGrid />
</StandardPage>
```

### 3. **`analytics`** - Relatórios e Análises

```tsx
<StandardPage
  variant="analytics"
  header={{
    title: "Indicadores de Performance",
    description: "Última atualização: há 5 minutos",
    actions: <ExportButton />
  }}
  filters={<ComplexFilters />}
  loading={isLoading}
  loadingProps={{ variant: "analytics" }}
>
  <AnalyticsGrid />
</StandardPage>
```

### 4. **`form`** - Formulários

```tsx
<StandardPage
  variant="form"
  header={{ 
    title: "Cadastro de Usuário",
    description: "Preencha os dados abaixo"
  }}
  loading={isSaving}
  error={saveError}
  loadingProps={{ variant: "form" }}
>
  <UserForm />
</StandardPage>
```

### 5. **`table`** - Listagens e Tabelas

```tsx
<StandardPage
  variant="table"
  header={{ 
    title: "Lista de Usuários",
    actions: <NewUserButton />
  }}
  filters={<UserFilters />}
  loading={isLoading}
  empty={users.length === 0}
  loadingProps={{ variant: "table", rows: 10 }}
  emptyProps={{ 
    variant: "create",
    onAction: () => setShowCreateModal(true),
    actionLabel: "Criar primeiro usuário"
  }}
>
  <UsersTable />
</StandardPage>
```

### 6. **`live`** - Tempo Real (Chat, Live)

```tsx
<StandardPage
  variant="live"
  header={{ 
    title: "Chat Live",
    actions: <StatusIndicator />
  }}
  content={{ className: "mx-4" }}
>
  <div style={{ height: 'calc(100vh - 6rem)' }}>
    <ChatLayout />
  </div>
</StandardPage>
```

### 7. **`chat`** - Chat/Mensagens

```tsx
<StandardPage
  variant="chat"
  header={{ 
    title: "Conversas",
    actions: <NewChatButton />
  }}
  empty={conversations.length === 0}
  emptyProps={{ 
    variant: "messages",
    onAction: startNewConversation
  }}
>
  <ConversationsList />
</StandardPage>
```

### 8. **`data`** - Dados e Relatórios

```tsx
<StandardPage
  variant="data"
  header={{ 
    title: "Relatório de Vendas",
    actions: <ExportButton />
  }}
  filters={<DateRangeFilter />}
  loading={isLoading}
  error={fetchError}
>
  <SalesReport />
</StandardPage>
```

### 9. **`settings`** - Configurações

```tsx
<StandardPage
  variant="settings"
  header={{ 
    title: "Configurações do Sistema",
    description: "Gerencie as configurações da aplicação"
  }}
>
  <SettingsTabs />
</StandardPage>
```

### 10. **`reports`** - Relatórios Avançados

```tsx
<StandardPage
  variant="reports"
  header={{ 
    title: "Relatórios Avançados",
    actions: <ScheduleReportButton />
  }}
  filters={<ReportFilters />}
  loading={isGenerating}
  loadingProps={{ variant: "analytics" }}
>
  <ReportViewer />
</StandardPage>
```

## 🔄 **ESTADOS AUTOMÁTICOS**

### ⏳ Loading States

```tsx
<StandardPage
  variant="dashboard"
  loading={true}
  loadingProps={{
    variant: "dashboard",  // auto-detecta do variant da página
    rows: 3,
    columns: 4
  }}
  header={{ title: "Dashboard" }}
>
  {/* Será substituído pelo LoadingState */}
</StandardPage>
```

**Variants de Loading**:

- `default`: Cards simples
- `dashboard`: Métricas + gráficos
- `table`: Header + linhas
- `form`: Labels + inputs
- `analytics`: KPIs + charts
- `cards`: Grid de cards

### ❌ Error States

```tsx
<StandardPage
  variant="default"
  error="Falha na conexão com o servidor"
  errorProps={{
    variant: "network",
    onRetry: () => refetch(),
    onGoHome: () => navigate('/')
  }}
  header={{ title: "Dados" }}
>
  {/* Será substituído pelo ErrorState */}
</StandardPage>
```

**Variants de Error**:

- `network`: Problemas de conexão
- `permission`: Acesso negado
- `notfound`: Recurso não encontrado
- `server`: Erro do servidor
- `timeout`: Tempo limite
- `generic`: Erro geral

### 📭 Empty States

```tsx
<StandardPage
  variant="table"
  empty={data.length === 0}
  emptyProps={{
    variant: "create",
    title: "Nenhum usuário encontrado",
    onAction: () => setShowCreate(true),
    actionLabel: "Criar primeiro usuário"
  }}
  header={{ title: "Usuários" }}
>
  {/* Será substituído pelo EmptyState */}
</StandardPage>
```

**Variants de Empty**:

- `nodata`: Sem dados
- `search`: Sem resultados
- `filter`: Filtros sem resultados
- `create`: Criar primeiro item
- `inbox`: Caixa vazia
- `cart`: Carrinho vazio
- `messages`: Sem conversas
- `events`: Sem eventos
- `leads`: Sem leads
- `metrics`: Dados insuficientes

## 🎨 **LAYOUTS E ESTRUTURAS**

### Página Simples

```tsx
<StandardPage
  header={{ title: "Dashboard" }}
  loading={isLoading}
>
  <MetricsGrid />
</StandardPage>
```

### Página com Filtros

```tsx
<StandardPage
  header={{ title: "Relatórios" }}
  filters={<ReportFilters />}
  loading={isLoading}
  empty={reports.length === 0}
>
  <ReportsList />
</StandardPage>
```

### Página com Actions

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

### Página sem Padding

```tsx
<StandardPage
  header={{ title: "Mapa" }}
  content={{ padding: false }}
>
  <FullscreenMap />
</StandardPage>
```

### Página com Altura Customizada

```tsx
<StandardPage
  header={{ title: "Chat" }}
  container={{ fullHeight: true }}
  content={{ 
    padding: false,
    className: "flex flex-col min-h-0"
  }}
>
  <ChatInterface />
</StandardPage>
```

## 🎯 **EXEMPLOS PRÁTICOS**

### Dashboard Executivo

```tsx
const ExecutiveDashboard = () => {
  const { data, isLoading, error } = useDashboardData();

  return (
    <StandardPage
      variant="dashboard"
      header={{
        title: "Dashboard Executivo",
        description: `Última atualização: ${formatTime(new Date())}`,
        actions: <RefreshButton onRefresh={refetch} />
      }}
      filters={<DashboardFilters />}
      loading={isLoading}
      error={error}
      empty={!data || data.metrics.length === 0}
      loadingProps={{ variant: "dashboard" }}
      emptyProps={{ 
        variant: "metrics",
        title: "Configurando métricas...",
        message: "Configure suas primeiras métricas para ver o dashboard"
      }}
    >
      <MetricsGrid data={data} />
    </StandardPage>
  );
};
```

### Lista de Usuários

```tsx
const UsersList = () => {
  const { data: users, isLoading, error } = useUsers();
  const [showCreate, setShowCreate] = useState(false);

  return (
    <StandardPage
      variant="table"
      header={{
        title: "Usuários",
        description: `${users?.length || 0} usuários cadastrados`,
        actions: <Button onClick={() => setShowCreate(true)}>Novo Usuário</Button>
      }}
      filters={<UserFilters />}
      loading={isLoading}
      error={error}
      empty={users?.length === 0}
      loadingProps={{ variant: "table", rows: 10 }}
      emptyProps={{
        variant: "create",
        title: "Nenhum usuário cadastrado",
        message: "Comece adicionando o primeiro usuário",
        onAction: () => setShowCreate(true),
        actionLabel: "Adicionar usuário"
      }}
    >
      <UsersTable users={users} />
      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} />}
    </StandardPage>
  );
};
```

### Formulário de Cadastro

```tsx
const UserForm = () => {
  const { mutate: saveUser, isLoading, error } = useSaveUser();

  return (
    <StandardPage
      variant="form"
      header={{
        title: "Cadastro de Usuário",
        description: "Preencha os dados do novo usuário"
      }}
      loading={isLoading}
      error={error}
      loadingProps={{ variant: "form", rows: 6 }}
      errorProps={{
        variant: "generic",
        onRetry: () => form.handleSubmit(saveUser)()
      }}
    >
      <UserFormFields onSubmit={saveUser} />
    </StandardPage>
  );
};
```

### Chat/Mensagens

```tsx
const ChatPage = () => {
  const { data: conversations, isLoading } = useConversations();

  return (
    <StandardPage
      variant="chat"
      header={{
        title: "Conversas",
        description: "Suas mensagens e conversas",
        actions: <NewChatButton />
      }}
      loading={isLoading}
      empty={conversations?.length === 0}
      loadingProps={{ variant: "cards", rows: 3, columns: 1 }}
      emptyProps={{
        variant: "messages",
        title: "Nenhuma conversa",
        message: "Comece uma nova conversa",
        onAction: startNewChat,
        actionLabel: "Nova conversa"
      }}
    >
      <ConversationsList conversations={conversations} />
    </StandardPage>
  );
};
```

## 🔧 **CUSTOMIZAÇÃO AVANÇADA**

### Estados Condicionais

```tsx
const DataPage = () => {
  const { data, isLoading, error, isEmpty } = usePageData();

  return (
    <StandardPage
      variant="data"
      header={{ title: "Dados" }}
      loading={isLoading}
      error={error}
      empty={isEmpty}
      // Estados condicionais baseados nos dados
      loadingProps={{
        variant: data?.type === 'analytics' ? 'analytics' : 'default'
      }}
      errorProps={{
        variant: error?.code === 'NETWORK_ERROR' ? 'network' : 'generic',
        onRetry: refetch
      }}
      emptyProps={{
        variant: 'search',  // Se vier de busca
        onAction: clearFilters
      }}
    >
      <DataContent />
    </StandardPage>
  );
};
```

### Múltiplos Estados

```tsx
const ComplexPage = () => {
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  // Prioridade: loading > error > empty > content
  return (
    <StandardPage
      variant="form"
      header={{ title: "Página Complexa" }}
      loading={isInitialLoading || isSaving}
      error={error}
      empty={!isInitialLoading && !error && isEmpty}
      loadingProps={{
        variant: isSaving ? 'form' : 'default'
      }}
    >
      <ComplexContent />
    </StandardPage>
  );
};
```

## 📱 **RESPONSIVIDADE**

Todos os variants são automaticamente responsivos:

```tsx
// Automaticamente ajusta para mobile/tablet/desktop
<StandardPage variant="dashboard">
  {/* Grid responsivo automático */}
</StandardPage>
```

## 🚀 **MIGRAÇÃO PARA V3.0**

### V2.0 → V3.0

```tsx
// Antes (V2.0)
const OldPage = () => {
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage />;
  if (isEmpty) return <EmptyMessage />;
  
  return (
    <StandardPage variant="dashboard">
      <Content />
    </StandardPage>
  );
};

// Depois (V3.0)
const NewPage = () => (
  <StandardPage
    variant="dashboard"
    loading={isLoading}
    error={error}
    empty={isEmpty}
    loadingProps={{ variant: "dashboard" }}
    errorProps={{ onRetry: refetch }}
    emptyProps={{ variant: "nodata" }}
  >
    <Content />
  </StandardPage>
);
```

## ✅ **BENEFÍCIOS V3.0**

1. **🎯 Estados Automáticos**: Loading, error, empty gerenciados automaticamente
2. **⚡ Performance**: Componentes otimizados e memo
3. **🧩 Modularidade**: Componentes de estado reutilizáveis
4. **📱 Responsividade**: Layouts que se adaptam a qualquer tela
5. **🔧 TypeScript**: Tipagem completa e intellisense
6. **🎨 Consistência**: Visual unificado em toda aplicação
7. **🚀 Produtividade**: Menos código, mais funcionalidades

## 🎯 **PARA NOVAS PÁGINAS**

**Use sempre este template**:

```tsx
import StandardPage from '@/core/ui/library/StandardPage';

const NovaPage = () => {
  const { data, isLoading, error } = useData();

  return (
    <StandardPage
      variant="dashboard" // Escolha o variant apropriado
      header={{
        title: "Minha Nova Página",
        description: "Descrição da funcionalidade",
        actions: <ActionButtons />
      }}
      filters={<PageFilters />} // Opcional
      loading={isLoading}
      error={error}
      empty={data?.length === 0}
      loadingProps={{ variant: "dashboard" }}
      errorProps={{ onRetry: refetch }}
      emptyProps={{ 
        variant: "create",
        onAction: createNew,
        actionLabel: "Criar primeiro item"
      }}
    >
      <PageContent data={data} />
    </StandardPage>
  );
};

export default NovaPage;
```

**Pronto!** Sua página terá:

- ✅ Layout padronizado
- ✅ Estados automáticos
- ✅ Responsividade
- ✅ TypeScript
- ✅ Acessibilidade
- ✅ Performance otimizada

---

**🎉 O Sistema de Páginas V3.0 é o esqueleto completo para qualquer aplicação React moderna!**
