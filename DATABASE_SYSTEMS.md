# 🗄️ DOCUMENTAÇÃO - Sistemas de Banco de Dados

**Última atualização:** 2025-10-27  
**Status:** ✅ Migração para sistema NOVO concluída

---

## 📊 **SISTEMAS EM USO:**

### **🆕 SISTEMA NOVO (CORE) - EM USO**

**Prefixo:** `core_*`

#### **👥 Usuários e Permissões:**
```
✅ core_profiles           → Perfis de usuários
✅ core_user_roles         → Definição de roles (superadmin, admin, etc)
✅ core_audit_logs         → Logs de auditoria
✅ core_access_levels      → Níveis de acesso personalizados
✅ core_module_access_rules → Regras de acesso por módulo
✅ core_settings           → Configurações do sistema
```

**IMPORTANTE:**
- `core_profiles.role` → Enum (superadmin, admin, manager, user)
- `core_profiles.role_id` → FK para `core_user_roles.id`
- NÃO usar mais `profiles` (antiga)
- NÃO usar mais `user_roles` (antiga)

---

#### **🏢 Empresas e Estrutura Multi-Tenant:**
```
✅ core_hub_org_groups           → Grupos econômicos (holdings)
✅ core_hub_companies            → Empresas controladas
✅ core_hub_business_units       → Unidades operacionais (filiais)
✅ core_hub_scope_sets           → Conjuntos de escopo (compartilhamento)
✅ core_hub_scope_set_members    → Membros dos escopos
✅ core_hub_company_types        → Tipos de empresa customizáveis
✅ core_hub_module_tenant_configs → Configurações por tenant
✅ core_hub_module_resource_scopes → Escopos de recursos
```

**HIERARQUIA:**
```
Grupo Econômico (org_group)
  └─ Empresa 1 (company)
      ├─ Unidade 1.1 (business_unit)
      └─ Unidade 1.2 (business_unit)
  └─ Empresa 2 (company)
      └─ Unidade 2.1 (business_unit)
```

**IMPORTANTE:**
- ✅ `core_hub_companies` → Empresas NOVAS (com MESMOS IDs das antigas!)
- ✅ Suporta multi-tenant, holdings, scope sets
- ✅ Campos adicionais: CNPJ, company_type, timezone, metadata

---

### **🗂️ SISTEMA ANTIGO (LEGADO) - MANTER POR ENQUANTO**

**Prefixo:** SEM prefixo (tabelas criadas antes de 2025-10-26)

#### **👥 Usuários (DEPRECATED):**
```
⚠️ profiles    → DEPRECATED - Use core_profiles
⚠️ user_roles  → DEPRECATED - Use core_profiles.role
```

#### **🏢 Empresas (MIGRADO PARA CORE):**
```
⚠️ companies → DEPRECATED - Dados COPIADOS para core_hub_companies
             → IDs MANTIDOS (ex: f7e8d9c0-... continua igual)
             → NÃO DELETAR AINDA (foreign keys ativas)
```

**Tabelas que usam `companies.id`:**
- `quotes` (817 registros)
- `customers` (790 registros)
- `products` (241 registros)
- `cash_entries` (3069 registros)
- `leads`, `sales`, `orders`, `suppliers`, etc. (40+ tabelas)

**STATUS:**
- ✅ Dados COPIADOS para `core_hub_companies`
- ✅ MESMOS IDs mantidos (FKs continuam funcionando)
- ⚠️ Tabela `companies` MANTIDA (não deletar!)
- 📋 FUTURO: Quando migrar FKs, então deletar

---

## 🔄 **MIGRAÇÃO REALIZADA (2025-10-27):**

### **Script executado:**
```sql
-- 1. Remover empresas vazias do novo sistema
DELETE FROM core_hub_companies 
WHERE id NOT IN (SELECT id FROM companies);

-- 2. Copiar empresas antigas para novo sistema (MESMOS IDs!)
INSERT INTO core_hub_companies (id, org_group_id, legal_name, trade_name, code, ...)
SELECT c.id, ..., c.name, c.name, c.code, ...
FROM companies c
ON CONFLICT (id) DO UPDATE SET ...;
```

### **Resultado:**
```
✅ Barão das Madeiras: ca5a72d0-55af-4367-bb99-255b2c43c580
✅ Barão dos Móveis:   f7e8d9c0-1234-5678-9abc-def012345678

ID antigo = ID novo → Nada quebrou!
```

---

## 🎯 **CÓDIGO ATUALIZADO:**

### **Usar sistema NOVO:**
```typescript
// ✅ CORRETO:
.from("core_hub_companies")
.select("id, trade_name, legal_name, code")

// ❌ EVITAR:
.from("companies") // Sistema antigo!
```

### **Arquivos que usam sistema NOVO:**
```
✅ src/hooks/useCompanyScope.ts → core_hub_companies
✅ src/core/modules/company-management/ → core_hub_*
✅ src/core/modules/users/ → core_profiles, core_user_roles
```

### **Arquivos que AINDA usam sistema ANTIGO:**
```
⚠️ src/hooks/useDashboardData.ts → companies (TODO: migrar)
⚠️ src/modules/*/hooks/*.ts → Várias queries antigas
⚠️ ~40 tabelas com FK para companies.id
```

---

## 📋 **PRÓXIMOS PASSOS (FUTURO):**

### **Fase 1: Atualizar queries (GRADUAL)**
- [ ] Substituir `.from("companies")` por `.from("core_hub_companies")`
- [ ] Ajustar SELECTs (`name` → `trade_name`)
- [ ] Testar cada módulo

### **Fase 2: Migrar FKs (CRÍTICO)**
```sql
-- Exemplo para quotes:
ALTER TABLE quotes
DROP CONSTRAINT quotes_company_id_fkey,
ADD CONSTRAINT quotes_company_id_fkey 
  FOREIGN KEY (company_id) 
  REFERENCES core_hub_companies(id);
```

### **Fase 3: Deletar sistema antigo**
```sql
-- Apenas quando TODAS as FKs migrarem!
DROP TABLE companies CASCADE;
DROP TABLE profiles CASCADE;
DROP TABLE user_roles CASCADE;
```

---

## 🔍 **COMO VERIFICAR SISTEMA EM USO:**

### **No código:**
```typescript
// Buscar por:
grep -r "\.from\(\"companies\"\)" src/
grep -r "\.from\(\"profiles\"\)" src/
grep -r "\.from\(\"user_roles\"\)" src/

// Substituir por:
.from("core_hub_companies")
.from("core_profiles")
core_profiles.role (direto do enum)
```

### **No banco:**
```sql
-- Ver FKs que apontam para sistema antigo:
SELECT 
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS references_table
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
WHERE ccu.table_name IN ('companies', 'profiles', 'user_roles')
  AND tc.constraint_type = 'FOREIGN KEY'
ORDER BY tc.table_name;
```

---

## ⚠️ **REGRAS IMPORTANTES:**

### **✅ PERMITIDO:**
- Usar `core_hub_companies` (NOVO)
- Usar `core_profiles` (NOVO)
- Usar `core_user_roles` (NOVO)
- Queries com `company_id` apontando para IDs migrados

### **⚠️ ATENÇÃO:**
- Não deletar tabela `companies` ainda
- Não deletar tabela `profiles` ainda
- Não deletar tabela `user_roles` ainda
- FKs ainda apontam para sistema antigo

### **❌ NUNCA:**
- Criar novos registros em `companies` (use `core_hub_companies`)
- Criar novos registros em `profiles` (use `core_profiles`)
- Alterar IDs de empresas migradas (quebraria FKs)

---

## 📌 **RESUMO RÁPIDO:**

```
┌─────────────────────────────────────────────────────────────┐
│ SISTEMA ANTIGO (LEGADO)        │ SISTEMA NOVO (CORE)        │
├────────────────────────────────┼────────────────────────────┤
│ companies                      │ core_hub_companies ✅      │
│ profiles                       │ core_profiles ✅           │
│ user_roles                     │ core_user_roles ✅         │
│ (sem estrutura multi-tenant)   │ + org_groups, units, etc ✅│
├────────────────────────────────┼────────────────────────────┤
│ Status: MANTIDO (FKs ativas)   │ Status: EM USO ATIVO       │
│ Ação: NÃO DELETAR              │ Ação: USAR EM NOVO CÓDIGO  │
└────────────────────────────────┴────────────────────────────┘
```

---

**Criado em:** 2025-10-27  
**Por:** AI Assistant  
**Migração:** ✅ Concluída (empresas copiadas com mesmos IDs)

