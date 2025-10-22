# Core Permissions Module

## Descrição

Sistema genérico de permissões que permite verificação e controle de acesso baseado em permissões customizáveis.

## Estrutura

```
src/core/permissions/
├── components/
│   └── PermissionGuard.tsx     - Componente de proteção por permissão
├── PermissionProvider.tsx      - Provider de contexto de permissões
├── types.ts                    - Tipos de permissões
└── index.ts                    - Exports consolidados
```

## Uso

### PermissionProvider

Provider genérico para qualquer sistema de permissões:

```typescript
import { PermissionProvider } from '@/core/permissions';

interface MyPermissions {
  canEdit: boolean;
  canDelete: boolean;
  canShare: boolean;
}

function App() {
  const loadPermissions = async () => {
    // Buscar permissões do backend
    return { canEdit: true, canDelete: false, canShare: true };
  };

  return (
    <PermissionProvider loadPermissions={loadPermissions}>
      {/* sua aplicação */}
    </PermissionProvider>
  );
}
```

### PermissionGuard

Componente para proteger rotas ou conteúdo baseado em permissões:

```typescript
import { PermissionGuard } from '@/core/permissions';

// Proteger por role
<PermissionGuard requiredRole="admin">
  <AdminPanel />
</PermissionGuard>

// Proteger por permissão específica
<PermissionGuard requiredPermission="can_access_crm">
  <CRMDashboard />
</PermissionGuard>

// Proteger por função customizada
<PermissionGuard checkPermission={(perms) => perms.can_edit && perms.is_active}>
  <EditButton />
</PermissionGuard>

// Com fallback customizado
<PermissionGuard 
  requiredRole="admin"
  fallback={<div>Você não tem permissão para acessar esta área</div>}
>
  <AdminContent />
</PermissionGuard>
```

## API

### PermissionProvider Props

```typescript
interface PermissionProviderProps<T> {
  children: React.ReactNode;
  loadPermissions?: () => Promise<T>;
  initialPermissions?: T;
}
```

### PermissionGuard Props

```typescript
interface PermissionGuardProps {
  children: React.ReactNode;
  requiredRole?: UserRole;             // Requer role específica
  requiredPermission?: string;         // Requer permissão específica
  checkPermission?: (permissions: any) => boolean; // Verificação customizada
  fallback?: React.ReactNode;          // Conteúdo se não tiver permissão
  showFallback?: boolean;              // Mostrar fallback ou null
}
```

### usePermissions Hook

```typescript
import { usePermissions } from '@/core/permissions';

function MyComponent() {
  const { permissions, loading, hasPermission } = usePermissions();

  if (loading) return <div>Carregando...</div>;

  return (
    <div>
      {hasPermission('can_edit') && <EditButton />}
      {hasPermission('can_delete') && <DeleteButton />}
    </div>
  );
}
```

## Tipos

### BasePermissions

```typescript
interface BasePermissions {
  role?: string;
  is_active?: boolean;
  is_admin?: boolean;
  is_superadmin?: boolean;
  custom?: Record<string, any>;
}
```

### PermissionChecker

```typescript
type PermissionChecker<T = BasePermissions> = (permissions: T) => boolean;
```

## Exemplos de Uso

### Exemplo 1: Proteger Rota Administrativa

```typescript
import { PermissionGuard } from '@/core/permissions';

function AdminRoute() {
  return (
    <PermissionGuard 
      requiredRole="admin"
      fallback={<Navigate to="/" />}
    >
      <AdminDashboard />
    </PermissionGuard>
  );
}
```

### Exemplo 2: Botão Condicional

```typescript
import { PermissionGuard } from '@/core/permissions';

function ActionButtons() {
  return (
    <div>
      <PermissionGuard requiredPermission="can_edit" showFallback={false}>
        <Button>Editar</Button>
      </PermissionGuard>
      
      <PermissionGuard requiredPermission="can_delete" showFallback={false}>
        <Button variant="destructive">Deletar</Button>
      </PermissionGuard>
    </div>
  );
}
```

### Exemplo 3: Permissões Complexas

```typescript
import { PermissionGuard } from '@/core/permissions';

function ComplexPermissionCheck() {
  const hasComplexPermission = (perms: any) => {
    return (
      perms.can_access_crm &&
      perms.is_active &&
      (perms.role === 'admin' || perms.role === 'supervisor')
    );
  };

  return (
    <PermissionGuard checkPermission={hasComplexPermission}>
      <AdvancedFeature />
    </PermissionGuard>
  );
}
```

## Integração com Sistema de Usuários

O PermissionGuard se integra automaticamente com o sistema de usuários quando usado em conjunto com `AuthProvider`:

```typescript
import { AuthProvider } from '@/core/auth';
import { PermissionGuard } from '@/core/permissions';

function App() {
  return (
    <AuthProvider>
      <PermissionGuard requiredRole="admin">
        <AdminPanel />
      </PermissionGuard>
    </AuthProvider>
  );
}
```

## Melhores Práticas

1. **Use PermissionGuard para UI**: Esconda componentes que o usuário não pode usar
2. **Sempre valide no backend**: PermissionGuard é apenas UI, backend deve validar permissões
3. **Permissões granulares**: Prefira permissões específicas (`can_edit_users`) ao invés de apenas roles
4. **Fallbacks informativos**: Forneça feedback claro quando usuário não tem permissão
5. **Carregamento**: Sempre trate o estado de loading

## Compatibilidade

Este módulo mantém re-exports em:

- `src/components/permissions/PermissionGuard.tsx` → `@/core/permissions/components/PermissionGuard`

Imports antigos continuam funcionando durante a migração.
