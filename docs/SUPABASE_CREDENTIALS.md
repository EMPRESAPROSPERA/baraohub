# Sistema Seguro de Credenciais Supabase

## Visão Geral

Sistema completo e seguro para armazenar todas as credenciais do Supabase com acesso restrito apenas a superadmins. Suporta criptografia opcional e integração completa com webhooks.

## Características

- **Acesso Restrito**: Apenas superadmins podem visualizar, criar, atualizar ou deletar credenciais
- **Criptografia Opcional**: Campos sensíveis podem ser criptografados usando pgcrypto (AES-256)
- **Armazenamento Completo**: Armazena todas as credenciais necessárias:
  - URLs (base, REST, Meta, Auth, Storage, Functions, Realtime)
  - **Legacy API Keys**: `anon_key`, `service_role_key` (mantidas para compatibilidade)
  - **Novas API Keys**: `publishable_key`, `secret_key` (recomendadas)
  - Credenciais de Login (login, password)
  - Senhas (database_password)
  - Connection strings
  - Access tokens (access_token, personal_access_token, jwt_secret)
- **Compatibilidade**: Mantém compatibilidade com sistema antigo (core_settings)
- **Migração Automática**: Script para migrar dados existentes

## Estrutura

### Tabela: `core_supabase_credentials`

Armazena todas as credenciais do Supabase com RLS habilitado e políticas restritas apenas a superadmin.

**Campos Principais:**
- `url`: URL base do Supabase
- `project_ref`: Project reference (ID do projeto)
- `project_id`: Project ID (geralmente igual ao project_ref)
- `project_name`: Nome do projeto no Supabase Dashboard
- **Legacy API Keys** (mantidas para compatibilidade):
  - `anon_key`: Chave pública/anônima (Legacy)
  - `service_role_key`: Chave service role (Legacy, criptografada se necessário)
- **Novas API Keys** (recomendadas):
  - `publishable_key`: Nova API Key pública do Supabase (substitui anon_key)
  - `secret_key`: Nova API Key secreta do Supabase (substitui service_role_key, criptografada se necessário)
- `login`: Login/username do Supabase ou PostgreSQL (criptografado se necessário)
- `password`: Senha de login do Supabase ou PostgreSQL (criptografada se necessário)
- `database_password`: Senha do PostgreSQL (criptografada se necessário)
- `connection_string`: Connection string completa (criptografada se necessário)
- `access_token`: Access Token do Supabase (criptografado se necessário)
- `personal_access_token`: Personal Access Token (criptografado se necessário)
- `jwt_secret`: JWT Secret para assinatura (criptografado se necessário)
- URLs derivadas (rest_url, meta_url, auth_url, etc.)
- Metadados (region, environment)
- Configurações de segurança (is_encrypted, encryption_key_id)

## API Keys: Legacy vs Novas

O Supabase agora oferece dois tipos de API Keys:

### Legacy API Keys (Compatibilidade)
- **`anon_key`**: Chave pública/anônima (Legacy)
- **`service_role_key`**: Chave service role com acesso total (Legacy)

Estas chaves são mantidas para compatibilidade com sistemas antigos, mas não são mais recomendadas para novos projetos.

### Novas API Keys (Recomendado)
- **`publishable_key`**: Nova API Key pública do Supabase
  - Substitui `anon_key` nas novas versões
  - Usada no frontend para operações públicas
  - Disponível em: Supabase Dashboard → Settings → API Keys → Publishable Key
  
- **`secret_key`**: Nova API Key secreta do Supabase
  - Substitui `service_role_key` nas novas versões
  - Tem acesso total ao banco (use apenas em Edge Functions)
  - Disponível em: Supabase Dashboard → Settings → API Keys → Secret Keys

### Recomendação
- **Novos projetos**: Use `publishable_key` e `secret_key`
- **Projetos existentes**: Mantenha `anon_key` e `service_role_key` para compatibilidade, mas considere migrar para as novas chaves
- **Ambos**: Você pode configurar ambos os tipos simultaneamente durante a transição

### Onde Encontrar as Novas API Keys
1. Acesse: https://supabase.com/dashboard/project/[seu-projeto]/settings/api-keys
2. Na seção "API Keys" (não "Legacy API Keys")
3. Copie a **Publishable Key** e a **Secret Key**

## Instalação

As migrations `012`, `013`, `014` e `015` são executadas automaticamente pelo sistema de instalação do core.

**Dependências:**
- Migration 001 (Core Schema) - para tabela core_profiles
- Migration 003 (Permissions Setup) - para RLS policies
- Migration 012 (Supabase Credentials) - tabela base e sistema de auditoria inicial
- Migration 013 (New API Keys) - adiciona campos publishable_key e secret_key
- Migration 014 (Project Name) - adiciona campo project_name
- Migration 015 (Detailed Audit) - adiciona campos field_name, old_value, new_value na tabela de auditoria e função core_update_supabase_credential_field para edição individual de campos

## Uso

### 1. Service Layer

```typescript
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';

// Buscar credenciais (apenas superadmin)
const result = await SupabaseCredentialsService.getSupabaseCredentials();
if (result.success) {
  console.log('URL:', result.data?.url);
  console.log('Service Role Key:', result.data?.service_role_key);
}

// Salvar credenciais (apenas superadmin)
await SupabaseCredentialsService.saveSupabaseCredentials({
  url: 'https://seu-projeto.supabase.co',
  project_ref: 'seu-projeto-ref',
  anon_key: 'eyJhbGci...', // Legacy API Key (opcional, mantida para compatibilidade)
  service_role_key: 'eyJhbGci...', // Legacy API Key (opcional)
  publishable_key: 'eyJhbGci...', // Nova API Key pública (recomendado)
  secret_key: 'eyJhbGci...', // Nova API Key secreta (recomendado)
  // ... outros campos
});

// Obter credenciais descriptografadas para webhook
const webhookCreds = await SupabaseCredentialsService.getDecryptedCredentialsForWebhook();
```

### 2. Hook React

```typescript
import { useSupabaseCredentials } from '@/core/systems/database/hooks/useSupabaseCredentials';

function MyComponent() {
  const { 
    credentials, 
    isLoading, 
    saveCredentials, 
    updateCredentials,
    testConnection 
  } = useSupabaseCredentials();

  if (!credentials) return <div>Nenhuma credencial configurada</div>;

  return (
    <div>
      <p>URL: {credentials.url}</p>
      <button onClick={() => testConnection()}>Testar Conexão</button>
    </div>
  );
}
```

### 3. Helper para Webhooks

```typescript
import { getAllSupabaseCredentials } from '@/core/systems/database/helpers/getSupabaseCredentials';

// Obter todas as credenciais (com fallback automático)
const creds = await getAllSupabaseCredentials();
// Retorna objeto completo com todas as URLs, chaves, tokens, etc.
```

## Criptografia em Produção

### Configurar Chave de Criptografia

1. **Definir variável de ambiente** (recomendado):
```bash
# .env.local ou variável de ambiente do servidor
NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY=sua-chave-secreta-de-32-bytes-ou-mais-aqui
```

2. **Usar criptografia ao salvar credenciais**:
```typescript
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';

// Salvar com criptografia
await SupabaseCredentialsService.saveSupabaseCredentials({
  url: 'https://seu-projeto.supabase.co',
  project_ref: 'seu-projeto-ref',
  anon_key: 'eyJhbGci...', // Legacy API Key (opcional)
  service_role_key: 'eyJhbGci...', // Legacy API Key - será criptografado automaticamente
  publishable_key: 'eyJhbGci...', // Nova API Key pública (recomendado)
  secret_key: 'eyJhbGci...', // Nova API Key secreta - será criptografado automaticamente
  login: 'usuario@exemplo.com', // Será criptografado automaticamente
  password: 'senha123', // Será criptografado automaticamente
  database_password: 'senha123', // Será criptografado automaticamente
  is_encrypted: true, // ← IMPORTANTE: Ativar criptografia
});
```

### Como Funciona a Criptografia

- **Criptografia**: Feita na aplicação usando Web Crypto API (AES-256-GCM)
- **Armazenamento**: Valores criptografados são salvos no banco como base64
- **Descriptografia**: Feita automaticamente na aplicação ao recuperar credenciais
- **Segurança**: Chave de criptografia nunca é armazenada no banco

### Exemplo Completo com Criptografia

```typescript
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';

// 1. Salvar credenciais com criptografia
const result = await SupabaseCredentialsService.saveSupabaseCredentials({
  url: 'https://seu-projeto.supabase.co',
  project_ref: 'seu-projeto-ref',
  anon_key: 'eyJhbGci...', // Legacy API Key (opcional)
  service_role_key: 'eyJhbGci...', // Legacy API Key - será criptografado
  publishable_key: 'eyJhbGci...', // Nova API Key pública (recomendado)
  secret_key: 'eyJhbGci...', // Nova API Key secreta - será criptografado
  login: 'usuario@exemplo.com', // Será criptografado
  password: 'senha123', // Será criptografado
  database_password: 'senha123', // Será criptografado
  access_token: 'token123', // Será criptografado
  is_encrypted: true, // Ativar criptografia
});

// 2. Buscar credenciais (descriptografadas automaticamente)
const credentials = await SupabaseCredentialsService.getSupabaseCredentials();
if (credentials.success) {
  console.log('Service Role Key:', credentials.data?.service_role_key); // Já descriptografado
  console.log('Secret Key:', credentials.data?.secret_key); // Já descriptografado
  console.log('Login:', credentials.data?.login); // Já descriptografado
  console.log('Password:', credentials.data?.password); // Já descriptografado
  console.log('Database Password:', credentials.data?.database_password); // Já descriptografado
}

// 3. Usar em webhook (também descriptografadas automaticamente)
const webhookCreds = await SupabaseCredentialsService.getDecryptedCredentialsForWebhook();
// Todas as credenciais já estão descriptografadas e prontas para uso
```

## Políticas de Segurança

### Row Level Security (RLS)

- **SELECT**: Apenas superadmin
- **INSERT**: Apenas superadmin
- **UPDATE**: Apenas superadmin
- **DELETE**: Apenas superadmin

### Funções PostgreSQL

- `core_is_superadmin()`: Verifica se usuário é superadmin
- `core_get_supabase_credentials()`: Retorna credenciais descriptografadas (apenas superadmin)
- `core_encrypt_supabase_value(value)`: Criptografa valor
- `core_decrypt_supabase_value(encrypted_value)`: Descriptografa valor

## Migração de Dados

### Migrar de core_settings para core_supabase_credentials

```typescript
import { migrateSupabaseCredentialsFromSettings } from '@/core/systems/database/helpers/migrateSupabaseCredentials';

const result = await migrateSupabaseCredentialsFromSettings();
if (result.success && result.migrated) {
  console.log('Migração concluída!');
}
```

### Verificar se Migração é Necessária

```typescript
import { checkMigrationNeeded } from '@/core/systems/database/helpers/migrateSupabaseCredentials';

const check = await checkMigrationNeeded();
if (check.needsMigration) {
  console.log('Migração recomendada:', check.message);
}
```

## Integração com Webhooks

O helper `getAllSupabaseCredentials()` retorna todas as credenciais formatadas para uso em webhooks:

```typescript
const creds = await getAllSupabaseCredentials();
// Inclui:
// - Todas as URLs (rest_url, meta_url, auth_url, etc.)
// - Legacy API Keys (anon_key, service_role_key)
// - Novas API Keys (publishable_key, secret_key)
// - Credenciais de login (login, password)
// - Senhas e tokens (database_password, access_token, etc.)
// - Metadados (project_ref, region, environment)
```

## Configuração de Variáveis de Ambiente

Para usar criptografia, configure a variável de ambiente:

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY=sua-chave-secreta-de-32-bytes-ou-mais
```

**Ver documentação completa**: [ENV_CONFIG.md](./ENV_CONFIG.md)

## Monitoramento e Auditoria

### Visualizar Logs de Auditoria

```typescript
import { useSupabaseCredentialsAuditLogs } from '@/core/systems/database/hooks/useSupabaseCredentialsAudit';

function AuditLogsComponent({ credentialId }: { credentialId?: string }) {
  const { data: logs, isLoading } = useSupabaseCredentialsAuditLogs(credentialId);
  
  if (isLoading) return <div>Carregando logs...</div>;
  
  return (
    <div>
      {logs?.map(log => (
        <div key={log.id}>
          <p>Ação: {log.action}</p>
          <p>Usuário: {log.user_email}</p>
          <p>Data: {new Date(log.created_at).toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}
```

## Auditoria Detalhada por Campo

A partir da Migration 015, o sistema suporta auditoria detalhada por campo individual, permitindo rastrear exatamente qual campo foi alterado, seu valor anterior e novo valor.

### Campos de Auditoria Detalhada

A tabela `core_supabase_credentials_audit` agora inclui:
- `field_name`: Nome do campo que foi alterado
- `old_value`: Valor anterior do campo (criptografado se necessário)
- `new_value`: Novo valor do campo (criptografado se necessário)

### Edição Individual de Campos

O sistema agora suporta edição individual de campos através da função `core_update_supabase_credential_field`:

```typescript
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';

// Atualizar um campo individual
const result = await SupabaseCredentialsService.updateField(
  credentialId,
  'url', // nome do campo
  'https://novo-projeto.supabase.co', // novo valor
  false // isEncrypted
);

if (result.success) {
  console.log('Campo atualizado! Audit ID:', result.auditId);
}
```

### Visualizar Histórico de um Campo

```typescript
// Buscar histórico de alterações de um campo específico
const history = await SupabaseCredentialsService.getFieldHistory(
  credentialId,
  'url' // nome do campo
);

if (history.success && history.data) {
  history.data.forEach(log => {
    console.log('Campo:', log.field_name);
    console.log('Valor Anterior:', log.old_value);
    console.log('Novo Valor:', log.new_value);
    console.log('Data:', log.created_at);
  });
}
```

### Componente FieldEditor

O componente `FieldEditor` fornece uma interface completa para edição individual de campos:

```typescript
import { FieldEditor } from '@/modules/sistema/settings/components/FieldEditor';

<FieldEditor
  label="URL do Projeto"
  fieldName="url"
  value={credentials.url}
  credentialId={credentials.id}
  placeholder="https://seu-projeto.supabase.co"
  description="Encontre em: Supabase Dashboard → Settings → API"
  required
  isPassword={false}
  isEncrypted={credentials.is_encrypted}
  onUpdate={refetch}
/>
```

**Características do FieldEditor:**
- Edição individual com botão "Editar"
- Diálogo de confirmação mostrando valor anterior vs novo
- Visualização de histórico completo do campo
- Suporte a campos de senha com show/hide
- Botões integrados de copiar e ver histórico
- Criptografia automática quando necessário

### Consultar Histórico Detalhado via SQL

```sql
-- Ver histórico de alterações de um campo específico
SELECT 
  field_name,
  old_value,
  new_value,
  user_email,
  created_at
FROM core_supabase_credentials_audit
WHERE credential_id = 'uuid-da-credencial'
  AND field_name = 'url'
ORDER BY created_at DESC;

-- Ver todas as alterações de campos com histórico detalhado
SELECT 
  field_name,
  old_value,
  new_value,
  action,
  user_email,
  created_at
FROM core_supabase_credentials_audit
WHERE credential_id = 'uuid-da-credencial'
  AND field_name IS NOT NULL
ORDER BY created_at DESC;
```

### Logs Registrados Automaticamente

### Consultar Logs via SQL

```sql
-- Ver últimos 50 acessos
SELECT 
  action,
  user_email,
  created_at,
  details
FROM core_supabase_credentials_audit
WHERE action = 'accessed'
ORDER BY created_at DESC
LIMIT 50;

-- Ver todas as ações de um usuário específico
SELECT *
FROM core_supabase_credentials_audit
WHERE user_email = 'admin@example.com'
ORDER BY created_at DESC;
```

### Erro: "Acesso negado: apenas superadmin pode acessar"

- Verifique se o usuário atual tem role `superadmin` na tabela `core_profiles`
- Use `useIsSuperAdmin()` hook para verificar permissões no frontend

### Criptografia não funciona

- Verifique se a extensão `pgcrypto` está instalada no PostgreSQL
- Verifique se a variável de ambiente `app.supabase_encryption_key` está configurada
- Certifique-se de que `is_encrypted = true` ao salvar credenciais

### Credenciais não aparecem

- Verifique se as migrations 012, 013, 014 e 015 foram executadas
- Verifique se há credenciais na tabela `core_supabase_credentials`
- Use `checkMigrationNeeded()` para verificar se há dados para migrar

## Arquivos Relacionados

- **Migrations**: 
  - `src/core/systems/database/installer/migrations.ts` 
    - `MIGRATION_012_SUPABASE_CREDENTIALS` - Tabela base e sistema de auditoria inicial
    - `MIGRATION_013_NEW_API_KEYS` - Campos publishable_key e secret_key
    - `MIGRATION_014_PROJECT_NAME` - Campo project_name
    - `MIGRATION_015_DETAILED_AUDIT` - Auditoria detalhada por campo
- **Service**: `src/core/systems/database/services/supabaseCredentialsService.ts`
- **Hook**: `src/core/systems/database/hooks/useSupabaseCredentials.ts`
- **Types**: `src/core/systems/database/types/supabaseCredentials.ts`
- **Components**:
  - `src/modules/sistema/settings/components/FieldEditor.tsx` - Editor individual de campos
  - `src/modules/sistema/settings/components/SupabaseCredentialsSettings.tsx` - UI principal
- **Helpers**: 
  - `src/core/systems/database/helpers/getSupabaseCredentials.ts`
  - `src/core/systems/database/helpers/migrateSupabaseCredentials.ts`

## Segurança

### Boas Práticas

1. **Nunca exponha service_role_key no frontend**
2. **Use criptografia para campos sensíveis em produção**
3. **Configure variável de ambiente para chave de criptografia**
4. **Mantenha credenciais apenas na nova tabela** (migre de core_settings)
5. **Revise regularmente quem tem acesso de superadmin**

### Auditoria

- Campos `created_by` e `updated_by` rastreiam quem criou/atualizou credenciais
- Logs podem ser adicionados futuramente para rastrear acessos

## Compatibilidade

O sistema mantém compatibilidade com o sistema antigo (`core_settings`):

1. **Prioridade 1**: `core_supabase_credentials` (nova tabela)
2. **Prioridade 2**: `core_settings` (sistema antigo, fallback)
3. **Prioridade 3**: Lovable config (hardcoded, fallback final)

Isso garante que o sistema continue funcionando mesmo durante a migração.

