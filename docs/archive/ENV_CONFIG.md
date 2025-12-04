# Configuração de Variáveis de Ambiente - Credenciais Supabase

## Variáveis Necessárias

### Criptografia (Opcional mas Recomendado)

```bash
# Chave de criptografia para credenciais sensíveis
# Deve ter pelo menos 32 caracteres para máxima segurança
# NUNCA commitar esta chave no repositório!
NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY=sua-chave-secreta-de-32-bytes-ou-mais-aqui-12345678901234567890
```

## Como Gerar uma Chave Segura

### Opção 1: Usando Node.js

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Opção 2: Usando OpenSSL

```bash
openssl rand -hex 32
```

### Opção 3: Usando Python

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

## Configuração por Ambiente

### Desenvolvimento (.env.local)

```bash
# Desenvolvimento - pode usar chave menos segura
NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY=dev-key-change-in-production-32bytes!!
```

### Produção

```bash
# Produção - SEMPRE usar chave forte e única
# Armazenar em variável de ambiente segura (AWS Secrets Manager, etc)
NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY=<chave-gerada-seguramente>
```

## Segurança

### ⚠️ IMPORTANTE

1. **NUNCA** commitar a chave de criptografia no repositório
2. **SEMPRE** usar chaves diferentes para desenvolvimento e produção
3. **ROTACIONAR** chaves periodicamente (a cada 90 dias recomendado)
4. **ARMAZENAR** chaves em serviços de gerenciamento de segredos em produção

### Adicionar ao .gitignore

```gitignore
# Variáveis de ambiente
.env.local
.env.production
.env*.local
```

## Verificação

Para verificar se a chave está configurada:

```typescript
import { getEncryptionKey } from '@/core/systems/database/utils/supabaseEncryption';

const key = getEncryptionKey();
console.log('Chave configurada:', key ? 'SIM' : 'NÃO');
console.log('Tamanho da chave:', key?.length || 0, 'caracteres');
```

