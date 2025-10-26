# ✅ RENOMEAÇÃO DAS TABELAS CORE CONCLUÍDA

## 📊 Estatísticas

- **107 arquivos** atualizados (95 iniciais + 12 na auditoria)
- **13 tabelas** renomeadas
- **~300+ referências** corrigidas
- **0 erros** de linting relacionados

---

## 📛 Tabelas Renomeadas

### Sistema Base
| Antes | Depois |
|-------|--------|
| `profiles` | `core_profiles` |
| `settings` | `core_settings` |

### Controle de Acesso
| Antes | Depois |
|-------|--------|
| `module_access_rules` | `core_module_access_rules` |
| `access_levels` | `core_access_levels` |
| `user_roles` | `core_user_roles` |
| `audit_logs` | `core_audit_logs` |

### Multi-Tenancy
| Antes | Depois |
|-------|--------|
| `hub_org_groups` | `core_hub_org_groups` |
| `hub_companies` | `core_hub_companies` |
| `hub_business_units` | `core_hub_business_units` |
| `hub_scope_sets` | `core_hub_scope_sets` |
| `hub_scope_set_members` | `core_hub_scope_set_members` |
| `hub_module_tenant_configs` | `core_hub_module_tenant_configs` |
| `hub_user_scope_assignments` | `core_hub_user_scope_assignments` |

---

## 🔧 Arquivos Modificados

### Migrations SQL
- ✅ `src/core/database/installer/migrations.ts`
  - Migration 001: core_profiles, core_settings
  - Migration 002: handle_new_user (INSERT INTO core_profiles)
  - Migration 003: RLS, policies, funções (is_admin, has_permission, get_user_role)
  - Migration 004: core_module_access_rules, core_access_levels, core_user_roles, core_audit_logs
- ✅ `supabase/migrations/20251026120000_hub_multi_tenancy.sql`
  - Todas as tabelas hub_* → core_hub_*
  - Índices, triggers, constraints, policies atualizados

### Configurações
- ✅ `src/core/database/config/coreModules.config.ts`
  - Arrays `tables` atualizados
  - Arrays `verification.indexes`, `verification.triggers`, etc atualizados
- ✅ `src/core/database/installer/useInstallation.ts`
  - Array `expectedTables` atualizado
  - Objeto `EXPECTED_COLUMNS` com novas chaves
  - Objeto `COLUMN_TYPES` com novas chaves e foreign keys

### Hooks e Serviços (src/core)
- ✅ `src/core/users/hooks/useModuleAccessManagement.ts`
- ✅ `src/core/users/hooks/useAccessLevelManagement.ts`
- ✅ `src/core/users/hooks/useUserProfileManagement.ts`
- ✅ `src/core/users/hooks/useUserPermissions.ts`
- ✅ `src/core/users/hooks/useUserHistory.ts`
- ✅ `src/core/users/hooks/useRoleManagement.ts`
- ✅ `src/core/users/services/moduleAccessService.ts`
- ✅ `src/core/users/services/accessLevelService.ts`
- ✅ `src/core/settings-system/hooks/useGenericSettings.ts`
- ✅ `src/core/settings-system/hooks/useDualConfig.ts`
- ✅ `src/core/company-management/hooks/useHubOrganization.ts`
- ✅ `src/core/database-config/hooks/useDatabaseConfig.ts`
- ✅ `src/core/module-loader/services/moduleSyncService.ts`
- ✅ `src/core/auth/pages/AtivacaoParceiroPage.tsx`
- ✅ `src/core/utils/monitoring.ts`

### Hooks Globais
- ✅ `src/hooks/useCompanyScope.ts`
- ✅ `src/hooks/useUserCompany.ts`
- ✅ `src/hooks/useDashboardData.ts`
- ✅ `src/hooks/useMarketingCampaigns.ts`

### Módulos (src/modules)
- ✅ ~50 arquivos em comercial/, marketing/, financeiro/, gestao/, etc
- ✅ Migrations SQL de módulos atualizadas
- ✅ Hooks, componentes e serviços

### Componentes e Páginas
- ✅ `src/components/admin/CompanyUserManager.tsx`
- ✅ `src/components/configuracoes/*.tsx`
- ✅ `src/components/hr/*.tsx`
- ✅ `src/components/marketing/*.tsx`
- ✅ `src/pages/Auth.tsx`
- ✅ `src/pages/Configuracoes.tsx`
- ✅ `src/pages/RH.tsx`

---

## 🚀 INSTALAÇÃO LIMPA (Recomendado)

Se você está fazendo uma **instalação nova** do sistema:

### 1. Limpar banco de dados Supabase
```sql
-- Execute no Supabase SQL Editor
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.settings CASCADE;
DROP TABLE IF EXISTS public.module_access_rules CASCADE;
DROP TABLE IF EXISTS public.access_levels CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.hub_org_groups CASCADE;
DROP TABLE IF EXISTS public.hub_companies CASCADE;
DROP TABLE IF EXISTS public.hub_business_units CASCADE;
DROP TABLE IF EXISTS public.hub_scope_sets CASCADE;
DROP TABLE IF EXISTS public.hub_scope_set_members CASCADE;
DROP TABLE IF EXISTS public.hub_module_tenant_configs CASCADE;
DROP TABLE IF EXISTS public.hub_user_scope_assignments CASCADE;
DROP TABLE IF EXISTS public.hub_module_resource_scopes CASCADE;

-- Limpar tipos se necessário
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS hub_status CASCADE;
DROP TYPE IF EXISTS hub_company_type CASCADE;
DROP TYPE IF EXISTS hub_scope_kind CASCADE;
DROP TYPE IF EXISTS hub_tenant_scope CASCADE;
DROP TYPE IF EXISTS hub_inherit_mode CASCADE;
```

### 2. Limpar cache do navegador
```javascript
// Console (F12)
localStorage.clear();
location.reload();
```

### 3. Instalar Core Database
1. Ir em: `/configuracoes/instalacao`
2. Selecionar: **Core → Sistema Base**
3. Clicar em: **"Verificar"**
4. Clicar em: **"Iniciar Instalação"**
5. Aguardar conclusão
6. Repetir para **Controle de Acesso** e **Multi-Tenancy**

---

## 🔄 MIGRAÇÃO (Se já tem dados)

Se você **JÁ TEM** as tabelas antigas instaladas com **dados importantes**:

### 1. Executar script de migração
```sql
-- Execute no Supabase SQL Editor
-- Copie e cole o conteúdo de: MIGRATION_RENAME_CORE_TABLES.sql
```

### 2. Limpar cache
```javascript
// Execute no Console (F12)
// Copie e cole o conteúdo de: LIMPAR_CACHE_APOS_RENAME.js
```

### 3. Verificar
1. Recarregue a página (F5)
2. Vá em: `/configuracoes/instalacao`
3. Selecione: **Core → Sistema Base**
4. Clicar em: **"Verificar"**
5. Deve mostrar: `core_profiles`, `core_settings`, etc como **INSTALADO**

---

## 🎯 Resultado Esperado

### No Supabase SQL Editor
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name LIKE 'core_%'
ORDER BY table_name;
```

**Deve retornar**:
```
core_access_levels
core_audit_logs
core_hub_business_units
core_hub_companies
core_hub_module_resource_scopes
core_hub_module_tenant_configs
core_hub_org_groups
core_hub_scope_set_members
core_hub_scope_sets
core_hub_user_scope_assignments
core_module_access_rules
core_profiles
core_settings
core_user_roles
```

### Na Aplicação
```
📊 Verificação Detalhada

Tabelas do Banco
  ✅ Encontradas (14)
    core_profiles
    core_settings
    core_module_access_rules
    core_access_levels
    core_user_roles
    core_audit_logs
    core_hub_org_groups
    core_hub_companies
    core_hub_business_units
    core_hub_scope_sets
    core_hub_scope_set_members
    core_hub_module_tenant_configs
    core_hub_user_scope_assignments
    core_hub_module_resource_scopes

  🔒 RLS e Policies
    ✅ core_profiles
    ✅ core_settings
    
  📊 Índices
    ✅ core_profiles.idx_core_profiles_email
    ✅ core_settings.idx_core_settings_key
    
  ⚡ Triggers
    ✅ auth.users.on_auth_user_created
    
  🔧 Funções PostgreSQL
    ✅ update_updated_at_column()
    ✅ handle_new_user()
    ✅ is_admin()
    ✅ has_permission()
    ✅ get_user_role()
    
  📝 Types e ENUMs
    ✅ user_role
    ✅ hub_status
    ✅ hub_company_type
    
  🔑 Grants (Permissões)
    ✅ Permissões Completas
      • core_profiles
      • core_settings
```

---

## ⚠️ ATENÇÃO

### O Que NÃO Foi Alterado (Propositalmente)
- ❌ Arquivos fora de `src/core`, `src/modules`, `src/app`, `src/hooks`, `src/components`, `src/pages`
- ❌ Bibliotecas de terceiros (`packages/lib`, `src/integrations`)
- ❌ Arquivos de configuração (`.env`, `vite.config.ts`, etc)

### Se Algo Não Funcionar
1. Verifique o console do navegador (F12)
2. Execute a query de verificação no Supabase SQL Editor
3. Limpe o cache novamente (`localStorage.clear()`)
4. Recarregue a página (F5)
5. Se persistir, reverta usando backup do banco de dados

---

## 📋 Checklist Pós-Renomeação

- [x] Migrations SQL atualizadas
- [x] Configurações do Core atualizadas
- [x] Hooks e serviços atualizados
- [x] Módulos atualizados
- [x] Hooks globais atualizados
- [x] Componentes atualizados
- [x] Script de migração criado
- [x] Documentação atualizada
- [x] Lint sem erros relacionados
- [ ] Cache do navegador limpo (VOCÊ DEVE FAZER)
- [ ] Banco de dados migrado ou limpo (VOCÊ DEVE FAZER)
- [ ] Teste de verificação realizado (VOCÊ DEVE FAZER)
- [ ] Teste de instalação realizado (VOCÊ DEVE FAZER)

---

## 🎉 Próximos Passos

1. **Escolha o caminho**:
   - **Instalação limpa**: Siga seção "INSTALAÇÃO LIMPA"
   - **Migração com dados**: Siga seção "MIGRAÇÃO"

2. **Teste a verificação completa**:
   - Deve mostrar RLS, Índices, Triggers, Funções, Types, Grants

3. **Confirme que tudo funciona**:
   - Login
   - Módulos carregam
   - Configurações salvam
   - Multi-tenancy funciona

---

## 📞 Suporte

Se encontrar problemas:
1. Verifique os logs (Console F12)
2. Consulte `MIGRATION_RENAME_CORE_TABLES.sql`
3. Use `LIMPAR_CACHE_APOS_RENAME.js`
4. Revise `VERIFICACAO_COMPLETA.md`

**Sucesso! 🚀**

