# Core Database

## Visão Geral

Este diretório contém a documentação e scripts SQL para as tabelas fundamentais do sistema que são gerenciadas pelo CORE. Estas tabelas devem ser criadas primeiro antes de qualquer módulo.

## Tabelas do Core

### 1. Autenticação (Supabase Auth)

- `auth.users` - Tabela gerenciada pelo Supabase Auth
- `core_profiles` - Perfis de usuários e permissões

### 2. Configurações

- `core_settings` - Configurações do sistema
- `core_supabase_credentials` - Credenciais seguras do Supabase (apenas superadmin)

### 3. Sistema de Credenciais Supabase

O sistema inclui uma tabela dedicada para armazenar todas as credenciais do Supabase de forma segura:

- **Tabela**: `core_supabase_credentials`
- **Acesso**: Apenas superadmin
- **Criptografia**: Opcional (usando Web Crypto API - AES-256-GCM)
- **Auditoria**: Sistema completo de auditoria com histórico detalhado por campo (`core_supabase_credentials_audit`)
- **Campos**: 
  - URLs (base, REST, Meta, Auth, Storage, Functions, Realtime)
  - Identificação do projeto (`project_ref`, `project_id`, `project_name`)
  - **Legacy API Keys**: `anon_key`, `service_role_key` (mantidas para compatibilidade)
  - **Novas API Keys**: `publishable_key`, `secret_key` (recomendadas)
  - Credenciais de login (`login`, `password`)
  - Senhas (`database_password`)
  - Connection strings
  - Access tokens (`access_token`, `personal_access_token`, `jwt_secret`)

**Migrations relacionadas:**
- Migration 012: Tabela base e sistema de auditoria inicial
- Migration 013: Campos `publishable_key` e `secret_key` (Novas API Keys)
- Migration 014: Campo `project_name`
- Migration 015: Auditoria detalhada por campo (`field_name`, `old_value`, `new_value`) e função `core_update_supabase_credential_field`

Para mais informações, consulte: [docs/SUPABASE_CREDENTIALS.md](../../../../docs/SUPABASE_CREDENTIALS.md)

## Ordem de Instalação

1. **Setup do Supabase** - Criar projeto no Supabase
2. **Auth Setup** - Configurar autenticação (automático no Supabase)
3. **Core Schema** - Executar `core-schema.sql`
4. **Auth Functions** - Executar `auth-setup.sql`
5. **Permissions** - Executar `permissions-setup.sql`
6. **Validar** - Verificar que tudo foi criado

## Arquivos

- `README.md` - Este arquivo
- `core-schema.sql` - Tabelas fundamentais (profiles, settings)
- `auth-setup.sql` - Functions de autenticação segura
- `permissions-setup.sql` - RLS policies e permissões
- `GUIDELINES.md` - Diretrizes para módulos
- `types/supabaseCredentials.ts` - Types para credenciais Supabase
- `services/supabaseCredentialsService.ts` - Service para gerenciar credenciais
- `hooks/useSupabaseCredentials.ts` - Hook React para credenciais
- `helpers/getSupabaseCredentials.ts` - Helper para obter credenciais completas
- `helpers/migrateSupabaseCredentials.ts` - Script de migração de dados

## Dependências

**O Core NÃO depende de nenhum módulo** - ele fornece as tabelas base que outros módulos usam.

## Módulos que Dependem do Core

Praticamente todos os módulos dependem do Core para:

- Autenticação de usuários (`auth.users`)
- Perfis e permissões (`profiles`)
- Configurações (`settings`)

## Princípios de Design

### 1. Minimalismo

O Core deve conter **apenas** as tabelas absolutamente essenciais:

- Autenticação e usuários
- Configurações básicas
- Nada mais

### 2. Extensibilidade

Módulos podem:

- ✅ Fazer FK para `profiles` (user_id, created_by, assigned_to, etc)
- ✅ Fazer FK para `auth.users`
- ❌ NUNCA modificar tabelas do core
- ❌ NUNCA adicionar campos em profiles (usar tabelas próprias)

### 3. Segurança

- Todas as tabelas do core usam RLS
- Functions seguras para operações críticas
- Audit logging de ações administrativas

## Como Usar em Novos Projetos

1. Copiar `src/core/database/` para o novo projeto
2. Executar scripts na ordem especificada
3. Validar que tudo foi criado
4. Instalar módulos adicionais conforme necessário

## Referências

- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Database Functions](https://supabase.com/docs/guides/database/functions)
