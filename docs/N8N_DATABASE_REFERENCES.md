# N8N Setup - Referências de Banco de Dados

## ✅ Sistema NOVO Multi-Tenant

### Tabelas Utilizadas:

| Tabela | Uso | Sistema |
|--------|-----|---------|
| `core_hub_companies` | Empresas (holdings, filiais) | ✅ NOVO |
| `core_profiles` | Perfis e roles de usuários | ✅ NOVO |
| `auth.users` | Autenticação | ✅ Supabase Auth |
| `companies` | ⚠️ DEPRECATED | ❌ Legado |
| `profiles` | ⚠️ DEPRECATED | ❌ Legado |

---

## 🔗 Foreign Keys da Tabela de Instâncias

### `mod_comercial_atendimento_whatsapp_instances`

```sql
-- FK para empresa (sistema NOVO)
company_id → core_hub_companies(id) ✅

-- FK para usuário criador
created_by → auth.users(id) ✅

-- Arrays de controle de acesso
allowed_users[] → Array de UUIDs (auth.users) ✅
allowed_roles[] → Array de TEXT (valores do enum core_user_role) ✅
```

---

## 👥 Roles Disponíveis (core_user_role)

Sistema **NOVO** usa enum `core_user_role`:

| Role | Nível | Descrição |
|------|-------|-----------|
| `superadmin` | 1 | Super Administrador |
| `admin` | 2 | Administrador |
| `manager` | 3 | Gerente |
| `user` | 4 | Usuário comum |

**Fonte:** `core_profiles.role`

---

## 🏢 Empresas (core_hub_companies)

### Estrutura:
```sql
CREATE TABLE core_hub_companies (
  id UUID PRIMARY KEY,
  org_group_id UUID REFERENCES core_hub_org_groups(id),
  legal_name TEXT NOT NULL,
  trade_name TEXT,
  cnpj TEXT UNIQUE,
  code TEXT NOT NULL,
  company_type core_hub_company_type,
  status core_hub_status DEFAULT 'active',
  ...
);
```

**Tipos de empresa:**
- `holding` - Holding
- `sister` - Empresa irmã
- `subsidiary` - Subsidiária
- `branch` - Filial
- `unit` - Unidade
- `other` - Outro

---

## 🔍 Como o useCompanyScope Funciona

### Fluxo:

```
1. Busca user autenticado (auth.users)
   ↓
2. Busca perfil (core_profiles)
   ↓
3. Extrai role do core_profiles.role
   ↓
4. Se isAdmin: Permite selecionar empresa
   ↓
5. Busca lista de empresas (core_hub_companies)
   ↓
6. Retorna companyId selecionado
```

**Código:**
```typescript
// Linha 132-135: useCompanyScope.ts
const { data, error } = await supabase
  .from("core_hub_companies")  // ✅ Sistema NOVO
  .select("id, trade_name, legal_name, code")
  .order("trade_name");
```

---

## 💾 Dados Salvos no Setup

### Tabela: `mod_comercial_atendimento_whatsapp_instances`

```sql
INSERT INTO mod_comercial_atendimento_whatsapp_instances (
  instance_name,
  instance_scope,
  company_id,                    -- FK → core_hub_companies ✅
  user_access_type,
  allowed_roles,                 -- ['admin', 'superadmin'] ✅
  allowed_users,                 -- [uuid1, uuid2] ✅
  created_by                     -- FK → auth.users ✅
) VALUES (
  'producao-loja',
  'company',
  'ca5a72d0-55af-4367-bb99-255b2c43c580',  -- ID de core_hub_companies
  'role',
  ARRAY['admin', 'superadmin'],
  ARRAY[]::uuid[],
  '550e8400-e29b-41d4-a716-446655440000'   -- ID de auth.users
);
```

---

## 🔐 Validação de Acesso (Futuro)

### Query para verificar se usuário tem acesso:

```sql
SELECT i.*
FROM mod_comercial_atendimento_whatsapp_instances i
WHERE i.is_active = true
  AND (
    -- Escopo: Global OU empresa do usuário
    i.instance_scope = 'global'
    OR (i.instance_scope = 'company' AND i.company_id = $user_company_id)
  )
  AND (
    -- Acesso: Todos OU role permitido OU usuário específico
    i.user_access_type = 'all'
    OR (i.user_access_type = 'role' AND $user_role = ANY(i.allowed_roles))
    OR (i.user_access_type = 'specific' AND $user_id = ANY(i.allowed_users))
  );
```

---

## 📊 Verificação das Referências

### Comando executado:
```sql
-- FK corrigida para sistema NOVO
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
DROP CONSTRAINT IF EXISTS mod_comercial_atendimento_whatsapp_instances_company_id_fkey;

ALTER TABLE mod_comercial_atendimento_whatsapp_instances
ADD CONSTRAINT mod_comercial_atendimento_whatsapp_instances_company_id_fkey
FOREIGN KEY (company_id) REFERENCES core_hub_companies(id) ON DELETE CASCADE;
```

### ✅ Status Atual:

- ✅ `company_id` → `core_hub_companies(id)`
- ✅ `created_by` → `auth.users(id)`
- ✅ `allowed_users[]` → Array de UUIDs (`auth.users`)
- ✅ `allowed_roles[]` → Array de TEXT (`core_user_role` values)

---

## 🎯 Resumo

**Tudo está usando o SISTEMA NOVO!**

- ✅ Empresas: `core_hub_companies`
- ✅ Perfis: `core_profiles`
- ✅ Roles: `core_user_role` enum
- ✅ Autenticação: `auth.users`

**Nenhuma referência ao sistema legado (`companies`, `profiles`)** ❌

---

## 🔒 Segurança (RLS)

### Tabelas com Row Level Security Habilitado:

#### `mod_comercial_atendimento_whatsapp_n8n_setup`
- ✅ RLS habilitado (Migration: `009_n8n_setup_rls.sql`)
- ✅ 4 policies criadas com prefixo `mod_comercial_atendimento_`
- ✅ Acesso baseado em escopo da instância relacionada
- ✅ Usuários podem ver setups de instâncias que têm acesso
- ✅ Apenas quem criou ou admins podem deletar

#### `mod_comercial_atendimento_whatsapp_n8n_logs`
- ✅ RLS habilitado (Migration: `009_n8n_setup_rls.sql`)
- ✅ 4 policies criadas com prefixo `mod_comercial_atendimento_`
- ✅ Acesso baseado em acesso ao setup/instância
- ✅ Sistema pode criar logs (service role)
- ✅ Apenas admins podem deletar logs

**Migration:** `src/modules/comercial/atendimento/database/migrations/009_n8n_setup_rls.sql`

---

## 🚀 Pronto para Uso

O sistema está 100% compatível com a arquitetura multi-tenant moderna do Baron Uni Nexus!

**Segurança:** ✅ RLS habilitado em todas as tabelas N8N


