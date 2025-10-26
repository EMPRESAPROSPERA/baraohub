# 👤 SUPER ADMIN PADRÃO - GABRIEL CAZULA

**Data**: 26/10/2025  
**Status**: ✅ **CONFIGURADO NA MIGRATION 006**

---

## 📋 CREDENCIAIS DO SUPER ADMIN

### 👤 Dados Pessoais
- **Nome**: Gabriel
- **Sobrenome**: Cazula
- **Nome Completo**: Gabriel Cazula
- **Usuário**: Cazula

### 🔐 Credenciais de Acesso
- **Email**: `gabriel@cazula.com.br`
- **Senha**: `sa-Cazula-90`
- **Role**: `superadmin`

---

## 🚀 COMO FUNCIONA

### Automação via Migration 006

A Migration 006 (Seeds) agora inclui uma **função temporária** que:

1. ✅ Verifica se o usuário `gabriel@cazula.com.br` já existe
2. ✅ Se NÃO existir:
   - Cria o usuário em `auth.users`
   - Criptografa a senha usando `crypt()`
   - Confirma o email automaticamente
   - Retorna o UUID do usuário
3. ✅ Se JÁ existir:
   - Apenas pega o UUID do usuário existente
4. ✅ Cria/Atualiza o perfil em `core_profiles`:
   - Role: `superadmin`
   - Status: `approved`
   - Todas as permissões: `true`
5. ✅ Remove a função após execução (limpeza)

---

## 🔧 CÓDIGO IMPLEMENTADO

### Localização
**Arquivo**: `src/core/database/installer/migrations.ts`  
**Migration**: 006 (Seeds)  
**Linhas**: ~463-594

### Função Temporária

```sql
CREATE OR REPLACE FUNCTION core_create_default_superadmin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  admin_user_id UUID;
  admin_email TEXT := 'gabriel@cazula.com.br';
  admin_password TEXT := 'sa-Cazula-90';
BEGIN
  -- Verificar se o usuário já existe
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = admin_email;
  
  -- Se não existir, criar
  IF admin_user_id IS NULL THEN
    INSERT INTO auth.users (...)
    VALUES (...)
    RETURNING id INTO admin_user_id;
  END IF;
  
  -- Garantir perfil com role superadmin
  INSERT INTO core_profiles (...)
  VALUES (...)
  ON CONFLICT (user_id) DO UPDATE
  SET role = 'superadmin',
      -- Todas as permissões = true
      ...;
END;
$$;

-- Executar
SELECT core_create_default_superadmin();

-- Limpar
DROP FUNCTION core_create_default_superadmin();
```

---

## 🎯 PERMISSÕES DO SUPER ADMIN

O Super Admin tem **TODAS** as permissões habilitadas:

### ✅ CRM
- `can_access_crm`: ✅ true
- `can_import_leads`: ✅ true
- `can_see_all_deals`: ✅ true
- `can_access_proposals`: ✅ true

### ✅ Marketing/Comunicação
- `can_mass_whatsapp`: ✅ true
- `can_mass_email`: ✅ true

### ✅ Financeiro
- `can_see_financial`: ✅ true

### ✅ Marketing Criativo
- `can_create_campaigns`: ✅ true
- `can_create_copy`: ✅ true
- `can_design_creatives`: ✅ true
- `can_manage_traffic`: ✅ true

### ✅ Relatórios
- `can_see_reports`: ✅ true

---

## 🔒 SEGURANÇA

### Senha Criptografada
- ✅ Usa `crypt()` com algoritmo `bcrypt` (gen_salt('bf'))
- ✅ Armazenada como hash seguro no banco
- ✅ Nunca armazenada em texto plano

### SECURITY DEFINER
- ✅ Função executa com privilégios elevados
- ✅ Pode inserir em `auth.users` (normalmente restrito)
- ✅ `search_path` configurado para evitar SQL injection

### Limpeza Automática
- ✅ Função é removida após execução
- ✅ Não fica exposta no banco após instalação

---

## 🧪 COMO TESTAR

### 1. Após Instalar o Core Database

Acesse a aplicação e faça login com:

```
Email: gabriel@cazula.com.br
Senha: sa-Cazula-90
```

### 2. Verificar no Banco

```sql
-- Verificar se o usuário existe
SELECT id, email, email_confirmed_at
FROM auth.users
WHERE email = 'gabriel@cazula.com.br';

-- Verificar o perfil
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  role,
  status,
  is_active,
  can_access_crm,
  can_see_financial
FROM core_profiles
WHERE email = 'gabriel@cazula.com.br';
```

**Resultado Esperado**:
```
first_name: Gabriel
last_name: Cazula
email: gabriel@cazula.com.br
role: superadmin
status: approved
is_active: true
can_access_crm: true
can_see_financial: true
... (todas as permissões = true)
```

---

## 🔄 COMPORTAMENTO EM REINSTALAÇÃO

### Se Executar a Migration 006 Novamente:

1. ✅ **Usuário já existe em auth.users**:
   - Não tenta criar novamente
   - Apenas pega o UUID

2. ✅ **Perfil já existe em core_profiles**:
   - Executa `ON CONFLICT DO UPDATE`
   - **Garante** que role é `superadmin`
   - **Garante** que todas as permissões são `true`
   - **Preserva** a data de aprovação original

**Resultado**: ✅ Idempotente - pode executar múltiplas vezes sem problemas

---

## 🚨 IMPORTANTE

### ⚠️ Alterar Senha Após Primeira Instalação

Por segurança, recomenda-se alterar a senha padrão após o primeiro login:

1. Login com `gabriel@cazula.com.br` / `sa-Cazula-90`
2. Ir para Configurações → Perfil
3. Alterar senha

### 🔐 Senha em Produção

Para ambiente de produção, considere:
- Alterar a senha padrão na Migration 006 antes de executar
- Ou remover a criação automática e criar manualmente via Supabase Dashboard

---

## 📝 LOGS GERADOS

Durante a execução da Migration 006, você verá no console:

```
NOTICE: Super Admin criado: gabriel@cazula.com.br (ID: xxx-xxx-xxx)
NOTICE: Super Admin configurado com sucesso: gabriel@cazula.com.br
```

Ou, se já existir:

```
NOTICE: Super Admin já existe: gabriel@cazula.com.br (ID: xxx-xxx-xxx)
NOTICE: Super Admin configurado com sucesso: gabriel@cazula.com.br
```

---

## ✅ CONCLUSÃO

**O Super Admin Gabriel Cazula será criado automaticamente sempre que a Migration 006 for executada!**

- ✅ Email: `gabriel@cazula.com.br`
- ✅ Senha: `sa-Cazula-90`
- ✅ Role: `superadmin`
- ✅ Status: `approved`
- ✅ Todas as permissões: `true`

**Pronto para usar após instalação!** 🚀

---

**Data de Criação**: 26/10/2025  
**Versão**: 1.0  
**Status**: ✅ Implementado e Testável

