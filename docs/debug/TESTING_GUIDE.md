# Guia de Testes - Sistema de Credenciais Supabase

Este guia explica como testar o sistema completo de credenciais Supabase.

## 1. Configurar Variável de Ambiente

### Passo 1: Criar arquivo .env.local

Copie o arquivo `.env.local.example` para `.env.local`:

```bash
cp .env.local.example .env.local
```

### Passo 2: Gerar chave de criptografia segura

Escolha uma das opções:

**Opção A: Node.js**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Opção B: OpenSSL**
```bash
openssl rand -hex 32
```

**Opção C: Python**
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

### Passo 3: Configurar no .env.local

```bash
NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY=sua-chave-gerada-aqui
```

## 2. Testar Criptografia

### Usando o Hook

```typescript
import { useSupabaseCredentials } from '@/core/systems/database/hooks/useSupabaseCredentials';

function TestComponent() {
  const { testEncryption } = useSupabaseCredentials();
  
  const handleTest = async () => {
    const result = await testEncryption();
    console.log('Resultado:', result);
  };
  
  return <button onClick={handleTest}>Testar Criptografia</button>;
}
```

### Usando Funções Diretamente

```typescript
import { runAllEncryptionTests } from '@/core/systems/database/utils/encryptionTests';

// Executar todos os testes
const result = await runAllEncryptionTests();
console.log('Todos os testes passaram?', result.allPassed);
console.log('Resultados:', result.results);
```

## 3. Testar Salvamento com Criptografia

```typescript
import { useSupabaseCredentials } from '@/core/systems/database/hooks/useSupabaseCredentials';

function SaveCredentialsComponent() {
  const { saveCredentials } = useSupabaseCredentials();
  
  const handleSave = async () => {
    const result = await saveCredentials({
      url: 'https://seu-projeto.supabase.co',
      project_ref: 'seu-projeto-ref',
      anon_key: 'eyJhbGci...',
      service_role_key: 'eyJhbGci...', // Será criptografado
      login: 'usuario@exemplo.com', // Será criptografado
      password: 'senha123', // Será criptografado
      database_password: 'senha123', // Será criptografado
      is_encrypted: true, // ← IMPORTANTE: Ativar criptografia
    });
    
    if (result.success) {
      console.log('✅ Credenciais salvas com criptografia!');
    }
  };
  
  return <button onClick={handleSave}>Salvar com Criptografia</button>;
}
```

## 4. Verificar Logs de Auditoria

### Usando o Componente

```typescript
import { SupabaseCredentialsAuditLogs } from '@/core/systems/database/components/SupabaseCredentialsAuditLogs';

function AuditPage() {
  return (
    <div>
      <h1>Logs de Auditoria</h1>
      <SupabaseCredentialsAuditLogs limit={50} />
    </div>
  );
}
```

### Usando o Hook

```typescript
import { useSupabaseCredentialsAuditLogs } from '@/core/systems/database/hooks/useSupabaseCredentialsAudit';

function AuditComponent({ credentialId }: { credentialId?: string }) {
  const { data: logs, isLoading } = useSupabaseCredentialsAuditLogs(credentialId);
  
  if (isLoading) return <div>Carregando...</div>;
  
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

## 5. Verificar Validações de Segurança

```typescript
import { 
  validateSecuritySettings, 
  validateRLS, 
  validateSuperAdmins 
} from '@/core/systems/database/utils/securityValidation';

async function checkSecurity() {
  // Validar configurações gerais
  const security = await validateSecuritySettings();
  console.log('Segurança:', security);
  
  // Validar RLS
  const rls = await validateRLS();
  console.log('RLS:', rls);
  
  // Validar superadmins
  const admins = await validateSuperAdmins();
  console.log('Superadmins:', admins);
}
```

## 6. Consultar Logs via SQL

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

-- Estatísticas por ação
SELECT 
  action,
  COUNT(*) as total,
  MAX(created_at) as ultima_acao
FROM core_supabase_credentials_audit
GROUP BY action
ORDER BY total DESC;
```

## Checklist de Testes

- [ ] Variável de ambiente configurada
- [ ] Teste de criptografia básica passou
- [ ] Teste de criptografia de credenciais passou
- [ ] Salvamento com criptografia funcionando
- [ ] Recuperação com descriptografia funcionando
- [ ] Logs de auditoria sendo registrados
- [ ] Visualização de logs funcionando
- [ ] Validações de segurança passando

## Troubleshooting

### Erro: "Web Crypto API não disponível"
- **Causa**: Executando em ambiente sem Web Crypto API
- **Solução**: Use Node.js 15+ ou navegador moderno

### Erro: "Chave padrão detectada"
- **Causa**: Variável de ambiente não configurada
- **Solução**: Configure `NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY` no `.env.local`

### Erro: "Acesso negado"
- **Causa**: Usuário não é superadmin
- **Solução**: Verifique role na tabela `core_profiles`

