# Core Users Module

## Descrição

Módulo core de gestão de usuários que fornece funcionalidades de gerenciamento de permissões, aprovação de usuários e controle de acesso baseado em roles.

## Estrutura

```
src/core/users/
├── pages/
│   └── UserPermissionsPage.tsx         - Página de gerenciamento de permissões
├── components/
│   ├── UserPermissionsPanel.tsx        - Painel principal de permissões
│   ├── UserApprovalModal.tsx           - Modal de aprovação de usuários
│   └── PendingUsersPanel.tsx           - Painel de usuários pendentes
├── hooks/
│   ├── useUserPermissions.ts           - Hook de permissões de usuário
│   ├── useUserRole.ts                  - Hook de roles de usuário
│   └── useSecureUserManagement.ts      - Hook seguro de gestão
├── services/
│   └── index.ts                        - Serviços de usuário
└── types/
    └── index.ts                        - Tipos de usuário
```

## Uso

### Gerenciar Permissões de Usuário

```typescript
import { useUserPermissions } from '@/core/modules/users';

function MyComponent() {
  const { data: permissions, isLoading } = useUserPermissions(userId);

  return (
    <div>
      {permissions?.can_access_crm && <CRMLink />}
      {permissions?.can_see_financial && <FinancialLink />}
    </div>
  );
}
```

### Verificar Role de Usuário

```typescript
import { useUserRole } from '@/core/modules/users';

function AdminPanel() {
  const { isAdmin, isSuperAdmin } = useUserRole();

  if (!isAdmin) return <div>Acesso negado</div>;

  return <div>Admin content...</div>;
}
```

### Gestão Segura de Usuários

```typescript
import { useSecureRoleUpdate, useSecureUserApproval } from '@/core/modules/users';

function UserManagement() {
  const updateRole = useSecureRoleUpdate();
  const approveUser = useSecureUserApproval();

  const handleApprove = async (userId: string) => {
    await approveUser.mutateAsync({ userId, role: 'vendedor' });
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    await updateRole.mutateAsync({ userId, role: newRole });
  };

  return (
    // UI components...
  );
}
```

## Roles de Usuário

```typescript
type UserRole = 
  | 'superadmin'  // Acesso total ao sistema
  | 'admin'       // Administrador com acesso amplo
  | 'supervisor'  // Supervisor de equipe
  | 'vendedor'    // Vendedor padrão
  | 'marketing'   // Acesso a marketing
  | 'parceiro'    // Parceiro externo
  | 'indicador';  // Indicador de clientes
```

## Permissões Disponíveis

```typescript
interface UserPermissions {
  can_access_crm: boolean;
  can_import_leads: boolean;
  can_mass_whatsapp: boolean;
  can_mass_email: boolean;
  can_see_financial: boolean;
  can_see_reports: boolean;
  can_see_all_deals: boolean;
  can_create_campaigns: boolean;
  can_access_proposals: boolean;
}
```

## Componentes

### UserPermissionsPanel

Painel completo de gerenciamento de permissões de usuários:

```typescript
import { UserPermissionsPanel } from '@/core/modules/users';

<UserPermissionsPanel />
```

**Funcionalidades:**

- Lista todos os usuários
- Editar roles
- Ativar/desativar usuários
- Gerenciar permissões individuais
- Visualizar usuários pendentes

### UserApprovalModal

Modal para aprovar ou rejeitar usuários pendentes:

```typescript
import { UserApprovalModal } from '@/core/modules/users';

<UserApprovalModal
  user={selectedUser}
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  action="approve"
/>
```

### PendingUsersPanel

Painel listando usuários aguardando aprovação:

```typescript
import { PendingUsersPanel } from '@/core/modules/users';

<PendingUsersPanel />
```

## Segurança

### Funções Seguras do Banco

Todas as operações de gestão de usuários usam funções RPC seguras no Supabase:

- `secure_update_user_role()` - Atualizar role com verificação de permissão
- `secure_approve_user()` - Aprovar usuário
- `secure_reject_user()` - Rejeitar usuário
- Prevenção de auto-escalação de privilégios
- Audit logs de todas as operações

### RLS (Row Level Security)

- Usuários só veem seu próprio perfil
- Admins podem ver todos os perfis
- Supervisores veem apenas sua equipe
- Operações críticas requerem role admin

## API

### useUserPermissions

```typescript
const {
  data: permissions,
  isLoading,
  error
} = useUserPermissions(userId?);
```

### useUserRole

```typescript
const {
  role,
  isAdmin,
  isSuperAdmin,
  isMarketing,
  isLoading
} = useUserRole();
```

### useSecureRoleUpdate

```typescript
const updateRole = useSecureRoleUpdate();

await updateRole.mutateAsync({
  userId: 'user-id',
  role: 'admin'
});
```

### useSecureUserApproval

```typescript
const approveUser = useSecureUserApproval();

await approveUser.mutateAsync({
  userId: 'user-id',
  role: 'vendedor'
});
```

## Compatibilidade

Este módulo mantém re-exports em:

- `src/hooks/useUserPermissions.ts` → `@/core/users/hooks/useUserPermissions`
- `src/hooks/useUserRole.ts` → `@/core/users/hooks/useUserRole`
- `src/hooks/useSecureUserManagement.ts` → `@/core/users/hooks/useSecureUserManagement`

Imports antigos continuam funcionando durante a migração.
