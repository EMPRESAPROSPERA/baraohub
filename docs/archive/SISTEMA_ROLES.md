# Sistema de Roles e Níveis de Permissão

## Visão Geral

O sistema implementa uma arquitetura híbrida de permissões baseada em:

1. **Níveis Hierárquicos (0-99)**: Quanto menor o número, maior o nível de acesso
2. **Roles Não-Custom**: Aprovação automática baseada apenas no nível
3. **Roles Custom**: Verificação dupla (nível + permissões específicas)

## Níveis Padrão

| Nível | Role | Descrição | Custom? | Permissões |
|-------|------|-----------|---------|------------|
| 0 | `superadmin` | Super Administrador | Não | Acesso total ao sistema |
| 1 | `admin` | Administrador | Não | Gerenciar usuários, configurações, módulos |
| 2 | `manager` | Gerente | Não | Visualizar usuários, acessar relatórios, CRM completo |
| 3 | `user` | Usuário | Não | Acesso básico, apenas dados próprios |

## Arquitetura

### Tabelas

```sql
-- Tabela mestra de roles
core_user_roles (
  id UUID PRIMARY KEY,
  name TEXT UNIQUE,
  access_level INTEGER (0-99),  -- Menor = mais acesso
  is_system BOOLEAN,             -- true = não pode deletar/editar
  is_custom BOOLEAN,             -- true = verifica permissions
  permissions JSONB,             -- null se não-custom
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

-- Perfis de usuário
core_profiles (
  user_id UUID PRIMARY KEY,
  role core_user_role,           -- ENUM (backward compatibility)
  role_id UUID FK → core_user_roles,  -- Novo sistema
  ...
)
```

### Lógica de Verificação

```typescript
function canAccess(user, permission, requiredLevel) {
  // 1️⃣ Verifica nível primeiro
  if (user.role.access_level > requiredLevel) {
    return false; // Nível insuficiente
  }
  
  // 2️⃣ Role não-custom? Aprova direto
  if (!user.role.is_custom) {
    return true; // Tem todas as permissões do nível
  }
  
  // 3️⃣ Role custom: verifica permissão específica
  return user.role.permissions[permission] === true;
}
```

## Exemplos de Uso

### Backend (PostgreSQL)

```sql
-- Verificar se usuário pode acessar financeiro (nível <= 2)
SELECT core_check_permission(
  'user-uuid-here',
  'can_access_financial',
  2
);
```

### Frontend (TypeScript)

```typescript
import { RolePermissionService } from '@/core/permissions/services/rolePermissionService';

// Verificar permissão específica
const canAccess = await RolePermissionService.checkPermission(
  userId,
  'can_access_financial',
  2  // nível exigido
);

// Verificar nível
const isAdmin = await RolePermissionService.isAdmin(userId);
const isSuperAdmin = await RolePermissionService.isSuperAdmin(userId);

// Buscar role completo
const role = await RolePermissionService.getUserRole(userId);
console.log(role.access_level); // 0-99
console.log(role.is_custom);    // true/false
console.log(role.permissions);  // {...} ou null
```

### React Components

```tsx
import { PermissionGuard } from '@/core/permissions/components/PermissionGuard';

// Proteger componente por nível
<PermissionGuard requiredLevel={1}>
  <AdminPanel />
</PermissionGuard>

// Proteger por permissão específica
<PermissionGuard 
  requiredLevel={2} 
  requiredPermission="can_access_financial"
>
  <FinancialDashboard />
</PermissionGuard>
```

## Criando Roles Customizados

### Exemplo 1: Gerente Comercial (Nível 2)

```sql
INSERT INTO core_user_roles (
  name, 
  access_level, 
  is_custom, 
  is_system, 
  permissions
) VALUES (
  'Gerente Comercial',
  2,
  true,
  false,
  '{"can_access_crm": true, "can_view_reports": true, "can_access_financial": false}'::jsonb
);
```

**Resultado:**
- ✅ Acesso ao CRM (permissão habilitada)
- ✅ Visualizar relatórios (permissão habilitada)
- ❌ Acesso financeiro (permissão desabilitada)
- ❌ Gerenciar usuários (nível 2 > 1 exigido)

### Exemplo 2: Gerente Financeiro (Nível 2)

```sql
INSERT INTO core_user_roles (
  name,
  access_level,
  is_custom,
  is_system,
  permissions
) VALUES (
  'Gerente Financeiro',
  2,
  true,
  false,
  '{"can_access_crm": false, "can_view_reports": true, "can_access_financial": true}"::jsonb
);
```

**Resultado:**
- ❌ Acesso ao CRM (permissão desabilitada)
- ✅ Visualizar relatórios (permissão habilitada)
- ✅ Acesso financeiro (permissão habilitada)
- ❌ Gerenciar usuários (nível 2 > 1 exigido)

## Interface de Gerenciamento

### Criar Role Custom via UI

```tsx
<FormField>
  <Label>Nome do Role</Label>
  <Input value="Gerente Comercial" />
</FormField>

<FormField>
  <Label>Nível de Acesso (2-99)</Label>
  <Slider min={2} max={99} value={2} />
  <p className="text-sm">Nível 2 = Manager</p>
</FormField>

<FormField>
  <Label>Role Customizado?</Label>
  <Switch checked={isCustom} />
</FormField>

{isCustom && (
  <FormField>
    <Label>Permissões Específicas</Label>
    <Checkbox name="can_access_crm">CRM</Checkbox>
    <Checkbox name="can_access_financial">Financeiro</Checkbox>
    <Checkbox name="can_view_reports">Relatórios</Checkbox>
  </FormField>
)}
```

## Permissões Disponíveis

### CRM
- `can_access_crm` - Acessar módulo CRM
- `can_import_leads` - Importar leads
- `can_see_all_deals` - Ver todos os negócios
- `can_access_proposals` - Acessar propostas

### Marketing
- `can_mass_whatsapp` - Envio em massa WhatsApp
- `can_mass_email` - Envio em massa Email
- `can_create_campaigns` - Criar campanhas
- `can_create_copy` - Criar textos/copy
- `can_design_creatives` - Design criativo
- `can_manage_traffic` - Gerenciar tráfego

### Financeiro
- `can_see_financial` - Visualizar dados financeiros

### Relatórios
- `can_see_reports` - Visualizar relatórios

### Sistema
- `can_manage_users` - Gerenciar usuários (nível <= 1)
- `can_manage_modules` - Gerenciar módulos (nível <= 1)
- `can_manage_settings` - Configurações sistema (nível <= 1)

## Migração de Dados

### Mapeamento Automático

A instalação mapeia automaticamente os roles existentes:

```sql
-- Executado na Migration 006
UPDATE core_profiles p
SET role_id = r.id
FROM core_user_roles r
WHERE p.role::text = r.name
  AND p.role_id IS NULL;
```

### Fallback para ENUM

Usuários sem `role_id` ainda funcionam via fallback no ENUM:

```sql
-- A função core_check_permission detecta e mapeia automaticamente:
-- 'superadmin' → nível 0
-- 'admin' → nível 1
-- 'manager' → nível 2
-- 'user' → nível 3
```

## Testes

Execute o script de teste para validar o sistema:

```bash
psql -U postgres -d your_database -f TESTE_SISTEMA_ROLES.sql
```

Testes incluem:
1. ✅ Verificação de roles padrão
2. ✅ Criação de roles custom
3. ✅ Mapeamento de profiles
4. ✅ Função `core_check_permission` (não-custom)
5. ✅ Função `core_check_permission` (custom)
6. ✅ Fallback para ENUM
7. ✅ Integridade de dados
8. ✅ Performance

## Troubleshooting

### Usuário não tem permissão esperada

1. Verifique o nível do role:
```sql
SELECT r.access_level, r.is_custom, r.permissions
FROM core_profiles p
JOIN core_user_roles r ON p.role_id = r.id
WHERE p.user_id = 'user-uuid';
```

2. Se `is_custom = true`, verifique permissões:
```sql
SELECT permissions->'can_access_financial' as has_permission
FROM core_user_roles
WHERE id = (SELECT role_id FROM core_profiles WHERE user_id = 'user-uuid');
```

### Role_id está NULL

Execute o mapeamento manual:
```sql
UPDATE core_profiles p
SET role_id = r.id
FROM core_user_roles r
WHERE p.role::text = r.name
  AND p.role_id IS NULL;
```

### Performance lenta

Verifique os índices:
```sql
-- Devem existir:
-- idx_core_profiles_role_id
-- idx_core_user_roles_access_level
-- idx_core_user_roles_is_custom
```

## Compatibilidade

✅ **Backward Compatible**: Campo `role` (ENUM) mantido  
✅ **Gradual Migration**: `role_id` é adicionado progressivamente  
✅ **Fallback Automático**: Função detecta usuários sem `role_id`  
✅ **Código Antigo**: Continua funcionando durante migração  

## Changelog

### v2.0.0 - Sistema de Níveis e Roles Custom

- ✅ Adicionado campo `access_level` (0-99)
- ✅ Adicionado campo `is_system` (proteção contra deleção)
- ✅ Adicionado campo `is_custom` (flag para verificação dupla)
- ✅ Adicionado campo `role_id` em `core_profiles`
- ✅ Criado função `core_check_permission()`
- ✅ Criado service `RolePermissionService`
- ✅ Atualizado migrations (001, 002, 004, 006)
- ✅ Implementado fallback para ENUM
- ✅ Criado documentação completa
- ✅ Criado suite de testes SQL



























