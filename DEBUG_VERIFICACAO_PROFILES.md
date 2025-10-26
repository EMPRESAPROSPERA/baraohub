# 🔍 Debug: Verificação de Tabelas profiles e settings

## ⚠️ Problema Relatado

As tabelas `profiles` e `settings` **existem** no Supabase, mas o sistema mostra:

```
⚠️ profiles - não encontrada
⚠️ settings - não encontrada
⚠️ Sistema Base NÃO instalado. 0/2 tabelas encontradas.
```

---

## 🧪 Testes Diagnósticos

### **1. Verificar se Tabelas Existem (SQL)**

Execute no **Supabase SQL Editor**:

```sql
-- Verificar tabelas profiles e settings
SELECT 
  table_name,
  table_schema
FROM information_schema.tables 
WHERE table_name IN ('profiles', 'settings')
  AND table_schema = 'public'
ORDER BY table_name;
```

**Resultado Esperado**:
```
table_name  | table_schema
------------|-------------
profiles    | public
settings    | public
```

---

### **2. Verificar RLS (Row Level Security)**

```sql
-- Verificar se RLS está habilitado
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename IN ('profiles', 'settings')
  AND schemaname = 'public';
```

**Se RLS = true**, verificar policies:

```sql
-- Ver policies das tabelas
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename IN ('profiles', 'settings')
ORDER BY tablename, policyname;
```

---

### **3. Verificar Permissões (GRANTS)**

```sql
-- Verificar grants para authenticated role
SELECT 
  grantee,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_name IN ('profiles', 'settings')
  AND table_schema = 'public'
  AND grantee = 'authenticated'
ORDER BY table_name, privilege_type;
```

**Resultado Esperado**:
```
grantee       | table_name | privilege_type
--------------|------------|---------------
authenticated | profiles   | SELECT
authenticated | profiles   | INSERT
authenticated | profiles   | UPDATE
authenticated | profiles   | DELETE
authenticated | settings   | SELECT
authenticated | settings   | INSERT
authenticated | settings   | UPDATE
authenticated | settings   | DELETE
```

---

### **4. Verificar no Console do Navegador**

Abra **DevTools (F12)** → **Console** e execute:

```javascript
// Teste 1: Verificar se Supabase cliente está conectado
const { data, error } = await window.supabase
  .from('profiles')
  .select('*', { count: 'exact', head: true });

console.log('Teste profiles:');
console.log('- Dados:', data);
console.log('- Erro:', error);
console.log('- Count:', error ? 'N/A' : 'OK');

// Teste 2: Verificar settings
const { data: data2, error: error2 } = await window.supabase
  .from('settings')
  .select('*', { count: 'exact', head: true });

console.log('\nTeste settings:');
console.log('- Dados:', data2);
console.log('- Erro:', error2);
console.log('- Count:', error2 ? 'N/A' : 'OK');
```

**Interpretar Resultados**:

| Erro | Significa |
|------|-----------|
| `null` (sem erro) | ✅ Tabela existe e acessível |
| `"relation ... does not exist"` | ❌ Tabela realmente não existe |
| `"permission denied"` | ⚠️ Tabela existe mas sem permissão |
| `code: "PGRST301"` | ⚠️ RLS bloqueando (sem policy para SELECT) |
| `code: "42P01"` | ❌ Tabela não existe |

---

## 🔧 Soluções por Cenário

### **Cenário A: Tabelas não têm GRANTS**

```sql
-- Conceder permissões para authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON settings TO authenticated;
```

---

### **Cenário B: RLS sem Policies**

```sql
-- Criar policies básicas para profiles
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Criar policies básicas para settings
CREATE POLICY "Users can view their own settings"
  ON settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own settings"
  ON settings FOR ALL
  USING (auth.uid() = user_id);
```

---

### **Cenário C: Schema Diferente**

Se as tabelas estiverem em `auth` schema ou outro:

```sql
-- Ver em qual schema estão
SELECT 
  table_schema,
  table_name
FROM information_schema.tables
WHERE table_name IN ('profiles', 'settings');
```

Se estiverem em schema diferente, mover para `public`:

```sql
-- Mover de auth para public (exemplo)
ALTER TABLE auth.profiles SET SCHEMA public;
ALTER TABLE auth.settings SET SCHEMA public;
```

---

## 🚀 Solução Rápida (Teste)

Execute este SQL para liberar acesso temporariamente:

```sql
-- TEMPORÁRIO: Liberar acesso total (apenas para teste)
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE settings DISABLE ROW LEVEL SECURITY;

GRANT ALL ON profiles TO authenticated;
GRANT ALL ON settings TO authenticated;
```

Depois, volte ao Baron Hub e clique em **"Limpar Cache e Recarregar"** → **"Verificar"**

---

## 📊 Coletar Logs Completos

No **Console do Navegador**, após clicar em "Verificar", procure por:

```
[VERIFY] 🔎 Verificando tabela: profiles...
[VERIFY] ❌ Tabela profiles - ERRO: <mensagem_do_erro>
```

**Me envie a mensagem completa do erro!** Ela dirá exatamente qual é o problema:
- Permission denied?
- Does not exist?
- RLS?
- Outro erro?

---

## ✅ Checklist de Diagnóstico

- [ ] Executei SQL 1 - Tabelas existem?
- [ ] Executei SQL 2 - RLS habilitado?
- [ ] Executei SQL 3 - GRANTS corretos?
- [ ] Executei JavaScript no Console - Que erro apareceu?
- [ ] Copiei logs completos do console ([VERIFY] ...)

---

**Me envie os resultados e o erro exato para eu ajustar o código!** 🔍

