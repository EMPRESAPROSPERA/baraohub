# 🚨 DIAGNÓSTICO: Erro de Validação de Perfil

**Data**: 26/10/2025  
**Erro**: `Could not find the table 'public.core_profiles' in the schema cache`  
**Código**: `PGRST205`

---

## 📋 PROBLEMA IDENTIFICADO

### ❌ Erro no Console

```
GET /rest/v1/core_profiles?select=status%2Crole&user_id=eq.xxx 404 (Not Found)

{
  code: 'PGRST205',
  message: "Could not find the table 'public.core_profiles' in the schema cache",
  hint: "Perhaps you meant the table 'public.cost_profiles'"
}
```

### 🎯 Causa Raiz

**A tabela `core_profiles` NÃO EXISTE no banco de dados!**

Isso significa que o **Core Database ainda não foi instalado**.

---

## 🔍 DIAGNÓSTICO RÁPIDO

### Passo 1: Verificar se Tabela Existe

Execute no **Supabase SQL Editor**:

```sql
SELECT EXISTS (
  SELECT 1 
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'core_profiles'
) as tabela_existe;
```

**Resultado Esperado**:
- ✅ `true` = Tabela existe (problema em outro lugar)
- ❌ `false` = Tabela NÃO existe (precisa instalar Core Database)

---

### Passo 2: Verificar Todas as Tabelas Core

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'core_%'
ORDER BY table_name;
```

**Resultado Esperado**: 13 tabelas

Se retornar **0 tabelas** = Core Database não foi instalado!

---

## ✅ SOLUÇÃO

### Opção 1: Instalação via UI (RECOMENDADO)

1. **Acesse a Página de Instalação**:
   ```
   http://localhost:5173/core/installation
   ```

2. **Instale os Módulos na Ordem**:
   
   **a) Sistema Base**
   - Clique em "Sistema Base"
   - Clique em "Verificar Status"
   - Clique em "Instalar"
   - Aguarde conclusão (✅ INSTALADO)
   
   **b) Controle de Acesso**
   - Clique em "Controle de Acesso"
   - Clique em "Verificar Status"
   - Clique em "Instalar"
   - Aguarde conclusão (✅ INSTALADO)
   
   **c) Multi-Tenancy** (opcional, mas recomendado)
   - Clique em "Multi-Tenancy"
   - Clique em "Verificar Status"
   - Clique em "Instalar"
   - Aguarde conclusão (✅ INSTALADO)

3. **Volte para Tela de Login**:
   - As tabelas agora existem
   - Pode fazer login normalmente

---

### Opção 2: Instalação Manual via SQL (SE UI NÃO FUNCIONAR)

Se a UI não estiver funcionando, execute manualmente no **Supabase SQL Editor**:

#### Passo 1: Executar Migration 001

```sql
-- Migration 001: Core Schema
-- Criação das tabelas fundamentais do sistema

-- Enum para roles de usuário
CREATE TYPE core_user_role AS ENUM ('superadmin', 'admin', 'manager', 'user');

-- Função helper para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION core_update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Tabela de perfis de usuário (estrutura completa)
CREATE TABLE IF NOT EXISTS core_profiles (
  -- Identificação
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  
  -- Status e aprovação
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_active BOOLEAN DEFAULT true,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  
  -- Role do usuário
  role core_user_role DEFAULT 'user',
  
  -- Permissões CRM
  can_access_crm BOOLEAN DEFAULT false,
  can_import_leads BOOLEAN DEFAULT false,
  can_see_all_deals BOOLEAN DEFAULT false,
  can_access_proposals BOOLEAN DEFAULT false,
  
  -- Permissões Marketing/Comunicação
  can_mass_whatsapp BOOLEAN DEFAULT false,
  can_mass_email BOOLEAN DEFAULT false,
  
  -- Permissões Financeiro
  can_see_financial BOOLEAN DEFAULT false,
  
  -- Permissões Marketing Criativo
  can_create_campaigns BOOLEAN DEFAULT false,
  can_create_copy BOOLEAN DEFAULT false,
  can_design_creatives BOOLEAN DEFAULT false,
  can_manage_traffic BOOLEAN DEFAULT false,
  
  -- Permissões Relatórios
  can_see_reports BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS core_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB,
  description TEXT,
  category TEXT DEFAULT 'general',
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_core_profiles_email ON core_profiles(email);
CREATE INDEX IF NOT EXISTS idx_core_profiles_role ON core_profiles(role);
CREATE INDEX IF NOT EXISTS idx_core_profiles_status ON core_profiles(status);
CREATE INDEX IF NOT EXISTS idx_core_settings_key ON core_settings(key);
CREATE INDEX IF NOT EXISTS idx_core_settings_category ON core_settings(category);

-- Triggers para atualizar updated_at automaticamente
CREATE TRIGGER core_profiles_updated_at
  BEFORE UPDATE ON core_profiles
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

CREATE TRIGGER core_settings_updated_at
  BEFORE UPDATE ON core_settings
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();
```

#### Passo 2: Verificar se Foi Criada

```sql
SELECT table_name, 
       (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'core_profiles') as total_colunas
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'core_profiles';
```

**Resultado Esperado**: `core_profiles | 25`

---

## 🔐 SUPER ADMIN PADRÃO

Após instalar o Core Database, você pode fazer login com:

```
📧 Email: gabriel@cazula.com.br
🔐 Senha: sa-Cazula-90
```

**NOTA**: O Super Admin é criado automaticamente pela Migration 006!

---

## 🧪 VALIDAÇÃO PÓS-INSTALAÇÃO

### 1. Verificar Tabelas Core

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'core_%'
ORDER BY table_name;
```

**Resultado Mínimo Esperado** (após Sistema Base + Controle de Acesso):
```
core_access_levels
core_audit_logs
core_module_access_rules
core_profiles          ← ESTA É A QUE ESTÁ FALTANDO!
core_settings
core_user_roles
```

---

### 2. Verificar Super Admin

```sql
SELECT 
  first_name,
  last_name,
  email,
  role::TEXT,
  status,
  is_active
FROM core_profiles
WHERE email = 'gabriel@cazula.com.br';
```

**Resultado Esperado**:
```
Gabriel | Cazula | gabriel@cazula.com.br | superadmin | approved | true
```

---

### 3. Testar Login

1. Acesse a tela de login
2. Use as credenciais:
   - Email: `gabriel@cazula.com.br`
   - Senha: `sa-Cazula-90`
3. Deve funcionar! ✅

---

## 🎯 CHECKLIST DE RESOLUÇÃO

- [ ] 1. Acessar `/core/installation`
- [ ] 2. Verificar se precisa instalar exec_sql (se houver alerta)
- [ ] 3. Instalar "Sistema Base"
- [ ] 4. Instalar "Controle de Acesso"
- [ ] 5. Verificar no Supabase que `core_profiles` existe
- [ ] 6. Verificar que super admin existe
- [ ] 7. Voltar para tela de login
- [ ] 8. Fazer login com gabriel@cazula.com.br

---

## 🚨 SE AINDA NÃO FUNCIONAR

### Problema: exec_sql não existe

Se aparecer erro sobre `exec_sql`, execute no Supabase:

```sql
CREATE OR REPLACE FUNCTION exec_sql(sql text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result json;
  result_data json;
BEGIN
  -- Se for SELECT, executar e retornar dados
  IF sql ILIKE 'SELECT%' THEN
    BEGIN
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  ELSE
    BEGIN
      EXECUTE sql;
      result := json_build_object('success', true, 'affected', 'DDL executado');
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
```

Depois volte para a UI e tente instalar novamente.

---

## 📝 RESUMO

**Problema**: Tabela `core_profiles` não existe  
**Causa**: Core Database não foi instalado  
**Solução**: Instalar via `/core/installation`  
**Login**: gabriel@cazula.com.br / sa-Cazula-90

---

**Status**: 🟡 Aguardando instalação do Core Database  
**Próximo Passo**: Acessar `/core/installation` e instalar os módulos


**Data**: 26/10/2025  
**Erro**: `Could not find the table 'public.core_profiles' in the schema cache`  
**Código**: `PGRST205`

---

## 📋 PROBLEMA IDENTIFICADO

### ❌ Erro no Console

```
GET /rest/v1/core_profiles?select=status%2Crole&user_id=eq.xxx 404 (Not Found)

{
  code: 'PGRST205',
  message: "Could not find the table 'public.core_profiles' in the schema cache",
  hint: "Perhaps you meant the table 'public.cost_profiles'"
}
```

### 🎯 Causa Raiz

**A tabela `core_profiles` NÃO EXISTE no banco de dados!**

Isso significa que o **Core Database ainda não foi instalado**.

---

## 🔍 DIAGNÓSTICO RÁPIDO

### Passo 1: Verificar se Tabela Existe

Execute no **Supabase SQL Editor**:

```sql
SELECT EXISTS (
  SELECT 1 
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'core_profiles'
) as tabela_existe;
```

**Resultado Esperado**:
- ✅ `true` = Tabela existe (problema em outro lugar)
- ❌ `false` = Tabela NÃO existe (precisa instalar Core Database)

---

### Passo 2: Verificar Todas as Tabelas Core

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'core_%'
ORDER BY table_name;
```

**Resultado Esperado**: 13 tabelas

Se retornar **0 tabelas** = Core Database não foi instalado!

---

## ✅ SOLUÇÃO

### Opção 1: Instalação via UI (RECOMENDADO)

1. **Acesse a Página de Instalação**:
   ```
   http://localhost:5173/core/installation
   ```

2. **Instale os Módulos na Ordem**:
   
   **a) Sistema Base**
   - Clique em "Sistema Base"
   - Clique em "Verificar Status"
   - Clique em "Instalar"
   - Aguarde conclusão (✅ INSTALADO)
   
   **b) Controle de Acesso**
   - Clique em "Controle de Acesso"
   - Clique em "Verificar Status"
   - Clique em "Instalar"
   - Aguarde conclusão (✅ INSTALADO)
   
   **c) Multi-Tenancy** (opcional, mas recomendado)
   - Clique em "Multi-Tenancy"
   - Clique em "Verificar Status"
   - Clique em "Instalar"
   - Aguarde conclusão (✅ INSTALADO)

3. **Volte para Tela de Login**:
   - As tabelas agora existem
   - Pode fazer login normalmente

---

### Opção 2: Instalação Manual via SQL (SE UI NÃO FUNCIONAR)

Se a UI não estiver funcionando, execute manualmente no **Supabase SQL Editor**:

#### Passo 1: Executar Migration 001

```sql
-- Migration 001: Core Schema
-- Criação das tabelas fundamentais do sistema

-- Enum para roles de usuário
CREATE TYPE core_user_role AS ENUM ('superadmin', 'admin', 'manager', 'user');

-- Função helper para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION core_update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Tabela de perfis de usuário (estrutura completa)
CREATE TABLE IF NOT EXISTS core_profiles (
  -- Identificação
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  
  -- Status e aprovação
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_active BOOLEAN DEFAULT true,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  
  -- Role do usuário
  role core_user_role DEFAULT 'user',
  
  -- Permissões CRM
  can_access_crm BOOLEAN DEFAULT false,
  can_import_leads BOOLEAN DEFAULT false,
  can_see_all_deals BOOLEAN DEFAULT false,
  can_access_proposals BOOLEAN DEFAULT false,
  
  -- Permissões Marketing/Comunicação
  can_mass_whatsapp BOOLEAN DEFAULT false,
  can_mass_email BOOLEAN DEFAULT false,
  
  -- Permissões Financeiro
  can_see_financial BOOLEAN DEFAULT false,
  
  -- Permissões Marketing Criativo
  can_create_campaigns BOOLEAN DEFAULT false,
  can_create_copy BOOLEAN DEFAULT false,
  can_design_creatives BOOLEAN DEFAULT false,
  can_manage_traffic BOOLEAN DEFAULT false,
  
  -- Permissões Relatórios
  can_see_reports BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS core_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB,
  description TEXT,
  category TEXT DEFAULT 'general',
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_core_profiles_email ON core_profiles(email);
CREATE INDEX IF NOT EXISTS idx_core_profiles_role ON core_profiles(role);
CREATE INDEX IF NOT EXISTS idx_core_profiles_status ON core_profiles(status);
CREATE INDEX IF NOT EXISTS idx_core_settings_key ON core_settings(key);
CREATE INDEX IF NOT EXISTS idx_core_settings_category ON core_settings(category);

-- Triggers para atualizar updated_at automaticamente
CREATE TRIGGER core_profiles_updated_at
  BEFORE UPDATE ON core_profiles
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

CREATE TRIGGER core_settings_updated_at
  BEFORE UPDATE ON core_settings
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();
```

#### Passo 2: Verificar se Foi Criada

```sql
SELECT table_name, 
       (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'core_profiles') as total_colunas
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'core_profiles';
```

**Resultado Esperado**: `core_profiles | 25`

---

## 🔐 SUPER ADMIN PADRÃO

Após instalar o Core Database, você pode fazer login com:

```
📧 Email: gabriel@cazula.com.br
🔐 Senha: sa-Cazula-90
```

**NOTA**: O Super Admin é criado automaticamente pela Migration 006!

---

## 🧪 VALIDAÇÃO PÓS-INSTALAÇÃO

### 1. Verificar Tabelas Core

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'core_%'
ORDER BY table_name;
```

**Resultado Mínimo Esperado** (após Sistema Base + Controle de Acesso):
```
core_access_levels
core_audit_logs
core_module_access_rules
core_profiles          ← ESTA É A QUE ESTÁ FALTANDO!
core_settings
core_user_roles
```

---

### 2. Verificar Super Admin

```sql
SELECT 
  first_name,
  last_name,
  email,
  role::TEXT,
  status,
  is_active
FROM core_profiles
WHERE email = 'gabriel@cazula.com.br';
```

**Resultado Esperado**:
```
Gabriel | Cazula | gabriel@cazula.com.br | superadmin | approved | true
```

---

### 3. Testar Login

1. Acesse a tela de login
2. Use as credenciais:
   - Email: `gabriel@cazula.com.br`
   - Senha: `sa-Cazula-90`
3. Deve funcionar! ✅

---

## 🎯 CHECKLIST DE RESOLUÇÃO

- [ ] 1. Acessar `/core/installation`
- [ ] 2. Verificar se precisa instalar exec_sql (se houver alerta)
- [ ] 3. Instalar "Sistema Base"
- [ ] 4. Instalar "Controle de Acesso"
- [ ] 5. Verificar no Supabase que `core_profiles` existe
- [ ] 6. Verificar que super admin existe
- [ ] 7. Voltar para tela de login
- [ ] 8. Fazer login com gabriel@cazula.com.br

---

## 🚨 SE AINDA NÃO FUNCIONAR

### Problema: exec_sql não existe

Se aparecer erro sobre `exec_sql`, execute no Supabase:

```sql
CREATE OR REPLACE FUNCTION exec_sql(sql text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result json;
  result_data json;
BEGIN
  -- Se for SELECT, executar e retornar dados
  IF sql ILIKE 'SELECT%' THEN
    BEGIN
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  ELSE
    BEGIN
      EXECUTE sql;
      result := json_build_object('success', true, 'affected', 'DDL executado');
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
```

Depois volte para a UI e tente instalar novamente.

---

## 📝 RESUMO

**Problema**: Tabela `core_profiles` não existe  
**Causa**: Core Database não foi instalado  
**Solução**: Instalar via `/core/installation`  
**Login**: gabriel@cazula.com.br / sa-Cazula-90

---

**Status**: 🟡 Aguardando instalação do Core Database  
**Próximo Passo**: Acessar `/core/installation` e instalar os módulos



































