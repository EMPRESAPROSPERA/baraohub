# 📖 Como Usar o Baron Hub Core

> Guia completo para utilizar o Core em seus projetos

**Nível**: Intermediário  
**Tempo de Leitura**: 20 minutos  
**Pré-requisitos**: React 18+, TypeScript

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Conceitos Fundamentais](#conceitos-fundamentais)
3. [Sistemas Principais](#sistemas-principais)
4. [Componentes UI](#componentes-ui)
5. [Hooks e Utilities](#hooks-e-utilities)
6. [Boas Práticas](#boas-práticas)
7. [Exemplos Práticos](#exemplos-práticos)

---

## 🎯 Visão Geral

O Baron Hub Core é um sistema modular que fornece:

- ✅ **Sistema de Módulos** - Carregamento e gestão de módulos
- ✅ **Autenticação** - Sistema completo de auth com Supabase
- ✅ **UI Components** - 59 componentes prontos
- ✅ **Database Installer** - Sistema de instalação automatizado
- ✅ **Permissions** - Sistema de permissões granular
- ✅ **Routing** - Rotas dinâmicas baseadas em módulos

---

## 🧱 Conceitos Fundamentais

### 1. Módulos

Tudo no Core é baseado em **módulos**. Um módulo é uma unidade funcional que possui:

```typescript
interface ModuleConfig {
  id: string;              // Identificador único
  name: string;            // Nome exibido
  description: string;     // Descrição
  icon: string;            // Ícone Lucide
  path: string;            // Rota base
  order: number;           // Ordem no menu
  menu?: MenuItem[];       // Itens de menu
  settings?: SettingsItem[]; // Configurações
  database?: DatabaseConfig; // Config de BD
}
```

### 2. Auto-Discovery

O Core descobre módulos automaticamente via `import.meta.glob`:

```typescript
// Busca todos os módulos em src/modules/*/config/index.ts
const modules = import.meta.glob('/src/modules/*/config/index.ts', { eager: true });
```

### 3. Providers

O Core usa React Context para estado global:

```typescript
<AuthProvider>          {/* Autenticação */}
  <PermissionProvider>  {/* Permissões */}
    <DatabaseProvider>  {/* Database */}
      <App />
    </DatabaseProvider>
  </PermissionProvider>
</AuthProvider>
```

---

## 🏗️ Sistemas Principais

### 1. Sistema de Autenticação

#### Usar o Hook de Auth

```typescript
import { useAuth } from '@/core/systems/auth';

function MeuComponente() {
  const { user, loading, signIn, signOut } = useAuth();
  
  if (loading) return <LoadingSpinner />;
  if (!user) return <LoginPage />;
  
  return (
    <div>
      <p>Olá, {user.email}</p>
      <button onClick={signOut}>Sair</button>
    </div>
  );
}
```

#### Proteger Rotas

```typescript
import { ProtectedRoute } from '@/core/systems/routing';

<Route
  path="/admin"
  element={
    <ProtectedRoute requiredPermission="admin">
      <AdminPage />
    </ProtectedRoute>
  }
/>
```

### 2. Sistema de Módulos

#### Registrar um Módulo

```typescript
import { registerModule } from '@/core/systems/module-loader';

const meuModuloConfig = {
  id: 'meu-modulo',
  name: 'Meu Módulo',
  description: 'Descrição do módulo',
  icon: 'Package',
  path: '/meu-modulo',
  order: 100,
  menu: [
    {
      id: 'dashboard',
      label: 'Dashboard',
      path: '/meu-modulo/dashboard',
      icon: 'LayoutDashboard'
    }
  ]
};

registerModule(meuModuloConfig);
```

#### Usar Hooks de Módulos

```typescript
import { useModules, useModuleMenu } from '@/core/systems/module-loader';

function Sidebar() {
  const modules = useModules();
  const menuItems = useModuleMenu();
  
  return (
    <nav>
      {menuItems.map(item => (
        <MenuItem key={item.id} {...item} />
      ))}
    </nav>
  );
}
```

### 3. Sistema de Permissões

#### Verificar Permissões

```typescript
import { useUserPermissions } from '@/core/modules/users/hooks';

function AdminPanel() {
  const { data: permissions } = useUserPermissions();
  
  if (!permissions?.isAdmin) {
    return <AccessDenied />;
  }
  
  return <AdminContent />;
}
```

#### Usar PermissionGuard

```typescript
import { PermissionGuard } from '@/core/systems/permissions';

<PermissionGuard permission="manage_users">
  <UserManagement />
</PermissionGuard>
```

### 4. Sistema de Database

#### Verificar Instalação

```typescript
import { useModuleInstallation } from '@/core/systems/database/installer';

function ModuleInstaller() {
  const {
    verification,
    verify,
    isRunning,
    logs
  } = useModuleInstallation('meu-modulo', 'Meu Módulo', databaseConfig);
  
  return (
    <div>
      <button onClick={verify}>Verificar Instalação</button>
      {verification?.isInstalled ? '✓ Instalado' : '✗ Não instalado'}
    </div>
  );
}
```

---

## 🎨 Componentes UI

O Core inclui 59 componentes prontos em `ui/library/`:

### Componentes Básicos

```typescript
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Card } from '@/core/ui/library/card';

function Form() {
  return (
    <Card>
      <Input placeholder="Nome" />
      <Button>Salvar</Button>
    </Card>
  );
}
```

### Layout Components

```typescript
import { ModularLayout } from '@/core/ui/Layout';
import { DynamicSidebar } from '@/core/ui/DynamicSidebar';

function App() {
  return (
    <ModularLayout>
      <DynamicSidebar />
      <MainContent />
    </ModularLayout>
  );
}
```

### Page Components

```typescript
import { StandardPage } from '@/core/ui/library/StandardPage';

function MinhaPage() {
  return (
    <StandardPage
      title="Título da Página"
      description="Descrição"
      actions={<Button>Ação</Button>}
    >
      <p>Conteúdo</p>
    </StandardPage>
  );
}
```

---

## 🎣 Hooks e Utilities

### Hooks de UI

```typescript
import { useToast } from '@/core/ui/hooks/useToast';
import { useModal } from '@/core/ui/hooks/useModal';

function Component() {
  const { toast } = useToast();
  const { openModal, closeModal } = useModal();
  
  const handleSuccess = () => {
    toast.success('Operação realizada!');
  };
}
```

### Hooks de Dados

```typescript
import { usePaginatedData } from '@/core/data/hooks';

function List() {
  const {
    data,
    loading,
    page,
    totalPages,
    nextPage,
    prevPage
  } = usePaginatedData({
    fetchFn: fetchItems,
    pageSize: 10
  });
  
  return (
    <div>
      {data.map(item => <Item key={item.id} {...item} />)}
      <Pagination page={page} total={totalPages} />
    </div>
  );
}
```

### Hooks de Form

```typescript
import { useForm } from '@/core/forms/hooks';

function MeuForm() {
  const { values, errors, handleChange, handleSubmit } = useForm({
    initialValues: { name: '', email: '' },
    validate: (values) => {
      const errors = {};
      if (!values.name) errors.name = 'Nome obrigatório';
      return errors;
    },
    onSubmit: async (values) => {
      await saveData(values);
    }
  });
  
  return (
    <form onSubmit={handleSubmit}>
      <Input
        name="name"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
      />
      <Button type="submit">Salvar</Button>
    </form>
  );
}
```

---

## ✅ Boas Práticas

### 1. Organização de Código

```typescript
// ✅ BOM: Importar do core de forma organizada
import { useAuth } from '@/core/systems/auth';
import { Button, Card } from '@/core/ui/library';
import { useToast } from '@/core/ui/hooks';

// ❌ RUIM: Imports desestruturados demais
import { useAuth, usePermissions, useModules, Button, Card, Input } from '@/core';
```

### 2. Tipagem

```typescript
// ✅ BOM: Usar tipos do core
import type { ModuleConfig } from '@/core/systems/module-loader/types';
import type { UserPermissionsData } from '@/core/modules/users/hooks';

const config: ModuleConfig = { /* ... */ };
```

### 3. Providers

```typescript
// ✅ BOM: Usar providers corretamente
function App() {
  return (
    <AuthProvider>
      <PermissionProvider>
        <Routes />
      </PermissionProvider>
    </AuthProvider>
  );
}

// ❌ RUIM: Providers aninhados demais ou fora de ordem
```

### 4. Hooks

```typescript
// ✅ BOM: Verificar loading e errors
const { data, loading, error } = useUserPermissions();

if (loading) return <LoadingSpinner />;
if (error) return <ErrorMessage error={error} />;

// ❌ RUIM: Usar data sem verificar loading
const { data } = useUserPermissions();
return <div>{data.user.name}</div>; // Pode quebrar!
```

---

## 💡 Exemplos Práticos

### Exemplo 1: Criar uma Página com Form

```typescript
import { StandardPage } from '@/core/ui/library/StandardPage';
import { Button, Input, Card } from '@/core/ui/library';
import { useForm } from '@/core/forms/hooks';
import { useToast } from '@/core/ui/hooks';

export default function EditarPerfil() {
  const { toast } = useToast();
  const { values, errors, handleChange, handleSubmit } = useForm({
    initialValues: { name: '', email: '' },
    onSubmit: async (values) => {
      await updateProfile(values);
      toast.success('Perfil atualizado!');
    }
  });
  
  return (
    <StandardPage
      title="Editar Perfil"
      description="Atualize suas informações"
    >
      <Card>
        <form onSubmit={handleSubmit}>
          <Input
            name="name"
            label="Nome"
            value={values.name}
            onChange={handleChange}
            error={errors.name}
          />
          <Input
            name="email"
            label="Email"
            type="email"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
          <Button type="submit">Salvar</Button>
        </form>
      </Card>
    </StandardPage>
  );
}
```

### Exemplo 2: Lista Paginada com Filtros

```typescript
import { StandardPage } from '@/core/ui/library/StandardPage';
import { usePaginatedData } from '@/core/data/hooks';
import { Table } from '@/core/ui/library/table';

export default function ListaUsuarios() {
  const { data, loading, page, totalPages, nextPage, prevPage } = usePaginatedData({
    fetchFn: fetchUsers,
    pageSize: 20
  });
  
  return (
    <StandardPage title="Usuários">
      <Table
        columns={[
          { key: 'name', label: 'Nome' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Função' }
        ]}
        data={data}
        loading={loading}
      />
      <Pagination
        page={page}
        total={totalPages}
        onNext={nextPage}
        onPrev={prevPage}
      />
    </StandardPage>
  );
}
```

### Exemplo 3: Painel Admin com Permissões

```typescript
import { PermissionGuard } from '@/core/systems/permissions';
import { useUserPermissions } from '@/core/modules/users/hooks';
import { Tabs } from '@/core/ui/library/tabs';

export default function AdminPanel() {
  const { data: permissions } = useUserPermissions();
  
  return (
    <PermissionGuard permission="admin">
      <StandardPage title="Administração">
        <Tabs>
          <TabsList>
            <TabsTrigger value="users">Usuários</TabsTrigger>
            {permissions?.isSuperAdmin && (
              <TabsTrigger value="system">Sistema</TabsTrigger>
            )}
          </TabsList>
          
          <TabsContent value="users">
            <UserManagement />
          </TabsContent>
          
          {permissions?.isSuperAdmin && (
            <TabsContent value="system">
              <SystemSettings />
            </TabsContent>
          )}
        </Tabs>
      </StandardPage>
    </PermissionGuard>
  );
}
```

---

## 🔗 Próximos Passos

Agora que você sabe usar o Core:

1. 📖 **[Como Desenvolver →](./COMO_DESENVOLVER.md)** - Fazer melhorias e ajustes
2. 🛠️ **[Criar Funcionalidades →](./CRIAR_FUNCIONALIDADES.md)** - Adicionar novos recursos
3. 🏗️ **[Arquitetura →](../architecture/README.md)** - Entender a estrutura interna

---

## 💬 Dúvidas?

- Consulte a **[Documentação Completa](../README.md)**
- Veja exemplos em **`src/core/modules/`**
- Leia os **[ADRs](../architecture/DECISOES.md)**

---

**Última Atualização**: 06/11/2025  
**Versão do Core**: 1.0.0
