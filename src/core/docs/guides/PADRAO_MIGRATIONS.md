# 📋 PADRÃO DE MIGRATIONS - Baron Hub

**Última atualização:** 2025-01-XX  
**Status:** ✅ Padrão obrigatório para todas as migrations

---

## 🎯 OBJETIVO

Este documento define o **padrão obrigatório** que **TODAS as migrations** devem seguir para garantir:
- ✅ Segurança (proteção contra SQL injection)
- ✅ Consistência (mesmo formato em todo o projeto)
- ✅ Manutenibilidade (fácil de entender e modificar)
- ✅ Performance (índices corretos)

---

## 1️⃣ FORMATO DE FUNÇÕES POSTGRESQL

### ✅ **PADRÃO OBRIGATÓRIO:**

```sql
CREATE OR REPLACE FUNCTION nome_da_funcao(parametros)
RETURNS TIPO_RETORNO
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  -- código da função
END;
$$;
```

### ❌ **NUNCA FAÇA:**

```sql
-- ❌ ERRADO: Sem search_path
CREATE OR REPLACE FUNCTION nome_da_funcao()
RETURNS TRIGGER AS $$
BEGIN
  -- código
END;
$$ LANGUAGE plpgsql;

-- ❌ ERRADO: Apenas public (sem "$user")
CREATE OR REPLACE FUNCTION nome_da_funcao()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- código
END;
$$;
```

### 📝 **EXPLICAÇÃO:**

- **`SET search_path = "$user", public`**: Protege contra SQL injection ao limitar o schema search path
- **`SECURITY DEFINER`**: Permite que a função execute com privilégios do criador
- **Formato explícito**: `RETURNS`, `LANGUAGE`, `SECURITY DEFINER`, `SET search_path` devem estar explícitos

---

## 2️⃣ ORDEM DE CRIAÇÃO DE TABELAS

### ✅ **PADRÃO OBRIGATÓRIO:**

```sql
-- 1. Criar tabelas SEM dependências primeiro
CREATE TABLE IF NOT EXISTS tabela_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ...
);

-- 2. Criar tabelas que dependem de (1)
CREATE TABLE IF NOT EXISTS tabela_dependente (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_id UUID REFERENCES tabela_base(id) ON DELETE CASCADE,
  ...
);

-- 3. Criar índices APÓS todas as tabelas
CREATE INDEX IF NOT EXISTS idx_tabela_dependente_base_id 
ON tabela_dependente(base_id);

-- 4. Habilitar RLS APÓS criar tabelas e índices
ALTER TABLE tabela_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE tabela_dependente ENABLE ROW LEVEL SECURITY;

-- 5. Criar policies APÓS habilitar RLS
CREATE POLICY "policy_name" ON tabela_base
FOR SELECT
USING (...);
```

### ❌ **NUNCA FAÇA:**

```sql
-- ❌ ERRADO: Criar tabela dependente antes da base
CREATE TABLE IF NOT EXISTS tabela_dependente (
  base_id UUID REFERENCES tabela_base(id) -- ERRO: tabela_base não existe ainda!
);

CREATE TABLE IF NOT EXISTS tabela_base (
  id UUID PRIMARY KEY
);
```

---

## 3️⃣ ÍNDICES EM FOREIGN KEYS

### ✅ **PADRÃO OBRIGATÓRIO:**

**TODA Foreign Key DEVE ter um índice:**

```sql
-- Criar tabela
CREATE TABLE IF NOT EXISTS mod_exemplo_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES mod_exemplo_parents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES core_hub_companies(id) ON DELETE SET NULL,
  ...
);

-- Criar índices para TODAS as FKs
CREATE INDEX IF NOT EXISTS idx_mod_exemplo_items_parent_id 
ON mod_exemplo_items(parent_id);

CREATE INDEX IF NOT EXISTS idx_mod_exemplo_items_user_id 
ON mod_exemplo_items(user_id);

CREATE INDEX IF NOT EXISTS idx_mod_exemplo_items_company_id 
ON mod_exemplo_items(company_id);
```

### 📋 **CHECKLIST:**

- [ ] Toda FK tem índice?
- [ ] Índices criados APÓS as tabelas?
- [ ] Nome do índice segue padrão: `idx_{tabela}_{coluna}`?

---

## 4️⃣ ROW LEVEL SECURITY (RLS)

### ✅ **PADRÃO OBRIGATÓRIO:**

**TODA tabela pública DEVE ter RLS habilitado:**

```sql
-- 1. Habilitar RLS
ALTER TABLE mod_exemplo_items ENABLE ROW LEVEL SECURITY;

-- 2. Criar policies para cada operação necessária
-- SELECT
CREATE POLICY "mod_exemplo_items_users_view_accessible"
ON mod_exemplo_items
FOR SELECT
USING (
  is_admin() OR
  check_user_has_scope_access(company_id, false) OR
  auth.uid() = user_id
);

-- INSERT
CREATE POLICY "mod_exemplo_items_users_create"
ON mod_exemplo_items
FOR INSERT
WITH CHECK (
  is_admin() OR
  auth.uid() = user_id
);

-- UPDATE
CREATE POLICY "mod_exemplo_items_users_update"
ON mod_exemplo_items
FOR UPDATE
USING (
  is_admin() OR
  auth.uid() = user_id
)
WITH CHECK (
  is_admin() OR
  auth.uid() = user_id
);

-- DELETE
CREATE POLICY "mod_exemplo_items_users_delete"
ON mod_exemplo_items
FOR DELETE
USING (
  is_admin() OR
  auth.uid() = user_id
);
```

### 📋 **CHECKLIST:**

- [ ] RLS habilitado em TODAS as tabelas?
- [ ] Policies criadas para SELECT, INSERT, UPDATE, DELETE?
- [ ] Policies usam `is_admin()` ou `check_user_has_scope_access()` quando necessário?
- [ ] Nome das policies segue padrão: `{tabela}_{operacao}_{descricao}`?

---

## 5️⃣ SEEDS E DADOS INICIAIS

### ✅ **PADRÃO OBRIGATÓRIO:**

**NUNCA use UUIDs hardcoded inválidos:**

```sql
-- ✅ CORRETO: Verificar auth.uid() e buscar admin se necessário
DO $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  -- Se não houver usuário autenticado, buscar primeiro admin
  IF current_user_id IS NULL THEN
    SELECT id INTO current_user_id
    FROM core_profiles
    WHERE role IN ('admin', 'superadmin')
    ORDER BY created_at
    LIMIT 1;
    
    IF current_user_id IS NULL THEN
      RAISE EXCEPTION 'Nenhum usuário admin encontrado. Crie um admin primeiro ou execute esta migration com um usuário logado.';
    END IF;
  END IF;
  
  -- Inserir usando current_user_id válido
  INSERT INTO mod_exemplo_items (user_id, ...)
  VALUES (current_user_id, ...);
END $$;
```

### ❌ **NUNCA FAÇA:**

```sql
-- ❌ ERRADO: UUID inválido hardcoded
INSERT INTO mod_exemplo_items (user_id, ...)
VALUES (
  COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID),
  ...
);
```

---

## 6️⃣ REFERÊNCIAS A TABELAS

### ✅ **PADRÃO OBRIGATÓRIO:**

**Use sempre os nomes corretos das tabelas:**

```sql
-- ✅ CORRETO: Tabela correta
FROM core_user_companies
WHERE user_id = auth.uid()

-- ✅ CORRETO: Tabela do core
FROM core_profiles
WHERE user_id = auth.uid()

-- ✅ CORRETO: Tabela do hub
FROM core_hub_companies
WHERE id = company_id
```

### ❌ **NUNCA FAÇA:**

```sql
-- ❌ ERRADO: Tabela que não existe
FROM core_hub_user_companies  -- Esta tabela não existe!
WHERE user_id = auth.uid()

-- ❌ ERRADO: Tabela deprecated
FROM profiles  -- Use core_profiles!
WHERE user_id = auth.uid()
```

---

## 7️⃣ ESTRUTURA DE UMA MIGRATION COMPLETA

### ✅ **PADRÃO OBRIGATÓRIO:**

```sql
-- ==========================================
-- MÓDULO: NOME_DO_MÓDULO
-- Descrição: Descrição do que esta migration faz
-- Dependências: 001_schema.sql, 002_triggers.sql
-- Convenção: mod_{area}_{modulo}_*
-- ==========================================

-- ==========================================
-- 1. TABELAS BASE (sem dependências)
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_exemplo_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 2. TABELAS DEPENDENTES
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_exemplo_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_id UUID NOT NULL REFERENCES mod_exemplo_base(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 3. ÍNDICES (após todas as tabelas)
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_mod_exemplo_items_base_id 
ON mod_exemplo_items(base_id);

CREATE INDEX IF NOT EXISTS idx_mod_exemplo_items_user_id 
ON mod_exemplo_items(user_id);

-- ==========================================
-- 4. FUNÇÕES E TRIGGERS
-- ==========================================

CREATE OR REPLACE FUNCTION update_mod_exemplo_items_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_mod_exemplo_items_updated_at
BEFORE UPDATE ON mod_exemplo_items
FOR EACH ROW
EXECUTE FUNCTION update_mod_exemplo_items_updated_at();

-- ==========================================
-- 5. RLS (após tabelas e índices)
-- ==========================================

ALTER TABLE mod_exemplo_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_exemplo_items ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 6. POLICIES RLS
-- ==========================================

CREATE POLICY "mod_exemplo_base_users_view_accessible"
ON mod_exemplo_base
FOR SELECT
USING (is_admin() OR auth.uid() = user_id);

-- ... outras policies ...

-- ==========================================
-- ✅ FIM DA MIGRATION
-- ==========================================
```

---

## 8️⃣ CHECKLIST DE REVISÃO

Antes de considerar uma migration pronta, verifique:

### **Segurança:**
- [ ] Todas as funções têm `SET search_path = "$user", public`?
- [ ] Todas as funções têm `SECURITY DEFINER` quando necessário?
- [ ] Todas as tabelas têm RLS habilitado?
- [ ] Todas as tabelas têm policies RLS?

### **Performance:**
- [ ] Todas as Foreign Keys têm índices?
- [ ] Índices criados após todas as tabelas?
- [ ] Índices compostos para queries frequentes?

### **Integridade:**
- [ ] Ordem de criação de tabelas está correta?
- [ ] Foreign Keys referenciam tabelas que existem?
- [ ] Seeds não usam UUIDs inválidos?
- [ ] Referências a tabelas estão corretas?

### **Consistência:**
- [ ] Nomes seguem convenção: `mod_{area}_{modulo}_{tabela}`?
- [ ] Índices seguem padrão: `idx_{tabela}_{coluna}`?
- [ ] Policies seguem padrão: `{tabela}_{operacao}_{descricao}`?
- [ ] Funções seguem padrão: `{acao}_{tabela}_{descricao}`?

---

## 9️⃣ EXEMPLOS COMPLETOS

### **Migration de Schema:**

```sql
-- ==========================================
-- MÓDULO: EXEMPLO
-- Migration: 001_exemplo_schema.sql
-- ==========================================

-- Tabelas base
CREATE TABLE IF NOT EXISTS mod_exemplo_parents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabelas dependentes
CREATE TABLE IF NOT EXISTS mod_exemplo_children (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES mod_exemplo_parents(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_mod_exemplo_parents_user_id 
ON mod_exemplo_parents(user_id);

CREATE INDEX IF NOT EXISTS idx_mod_exemplo_children_parent_id 
ON mod_exemplo_children(parent_id);

-- RLS
ALTER TABLE mod_exemplo_parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_exemplo_children ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "mod_exemplo_parents_users_view_accessible"
ON mod_exemplo_parents
FOR SELECT
USING (auth.uid() = user_id OR is_admin());
```

### **Migration de Triggers:**

```sql
-- ==========================================
-- MÓDULO: EXEMPLO
-- Migration: 002_exemplo_triggers.sql
-- ==========================================

CREATE OR REPLACE FUNCTION update_mod_exemplo_parents_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_mod_exemplo_parents_updated_at
BEFORE UPDATE ON mod_exemplo_parents
FOR EACH ROW
EXECUTE FUNCTION update_mod_exemplo_parents_updated_at();
```

### **Migration de Seeds:**

```sql
-- ==========================================
-- MÓDULO: EXEMPLO
-- Migration: 003_exemplo_seeds.sql
-- ==========================================

DO $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    SELECT id INTO current_user_id
    FROM core_profiles
    WHERE role IN ('admin', 'superadmin')
    ORDER BY created_at
    LIMIT 1;
    
    IF current_user_id IS NULL THEN
      RAISE EXCEPTION 'Nenhum usuário admin encontrado.';
    END IF;
  END IF;
  
  INSERT INTO mod_exemplo_parents (id, name, user_id)
  SELECT 
    'a0000000-0000-0000-0000-000000000001'::UUID,
    'Exemplo Padrão',
    current_user_id
  WHERE NOT EXISTS (
    SELECT 1 FROM mod_exemplo_parents 
    WHERE id = 'a0000000-0000-0000-0000-000000000001'::UUID
  );
END $$;
```

---

## 🔟 REFERÊNCIAS

- **Documento de Correções:** `src/core/docs/guides/CORRECOES_INSTALADORES.md`
- **Sistema de Instalação:** `src/core/systems/database/installer/INSTALLATION_SYSTEM.md`
- **Exemplos Corretos:** Ver migrations do módulo CRM e Atendimento

---

## 📝 CONCLUSÃO

**TODAS as migrations DEVE seguir este padrão.** Não há exceções.

Se encontrar uma migration que não segue este padrão:
1. ✅ Corrija imediatamente
2. ✅ Documente a correção
3. ✅ Atualize este documento se necessário

---

**Fim do Documento**





