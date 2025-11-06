# 🔄 PLANO DE MIGRAÇÃO - DUPLA ESTRUTURA (ANTIGAS + NOVAS)

**Data**: 26/10/2025  
**Estratégia**: Manter ambas estruturas durante transição  
**Tempo Total**: 3-4 horas

---

## 🎯 ESTRATÉGIA

Você vai:

1. ✅ **Ajustar código temporariamente** para usar tabelas antigas (sem `core_`)
2. ✅ **Acessar o sistema** e validar que está funcionando
3. ✅ **Instalar novas tabelas** `core_*` em paralelo
4. ✅ **Copiar todos os dados** antigas → novas
5. ✅ **Ajustar código** para usar novas tabelas `core_*`
6. ✅ **Remover tabelas antigas** (após validação)

**Benefício**: Sistema funciona durante TODO o processo! ✨

---

## 📋 FASE 1: FAZER O SISTEMA FUNCIONAR COM TABELAS ANTIGAS (30 min)

### Passo 1.1: Criar Views de Compatibilidade Reversa

Execute no **Supabase SQL Editor**:

```sql
-- ════════════════════════════════════════════════════════════════════
-- VIEWS DE COMPATIBILIDADE REVERSA
-- Permite código "core_*" funcionar com tabelas antigas
-- ════════════════════════════════════════════════════════════════════

-- Se core_profiles não existe mas profiles existe, criar view
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_profiles')
     AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    
    CREATE VIEW core_profiles AS
    SELECT 
      user_id,
      first_name,
      last_name,
      email,
      avatar_url,
      status,
      is_active,
      approved_by,
      approved_at,
      rejection_reason,
      CASE 
        WHEN access_level = 'superadmin' THEN 'superadmin'
        WHEN access_level = 'admin' THEN 'admin'
        WHEN access_level = 'manager' THEN 'manager'
        ELSE 'user'
      END::TEXT as role, -- Simular ENUM como TEXT
      COALESCE(can_access_crm, false) as can_access_crm,
      COALESCE(can_import_leads, false) as can_import_leads,
      COALESCE(can_see_all_deals, false) as can_see_all_deals,
      COALESCE(can_access_proposals, false) as can_access_proposals,
      COALESCE(can_mass_whatsapp, false) as can_mass_whatsapp,
      COALESCE(can_mass_email, false) as can_mass_email,
      COALESCE(can_see_financial, false) as can_see_financial,
      COALESCE(can_create_campaigns, false) as can_create_campaigns,
      COALESCE(can_create_copy, false) as can_create_copy,
      COALESCE(can_design_creatives, false) as can_design_creatives,
      COALESCE(can_manage_traffic, false) as can_manage_traffic,
      COALESCE(can_see_reports, false) as can_see_reports,
      created_at,
      updated_at
    FROM profiles;
    
    GRANT SELECT ON core_profiles TO authenticated, anon;
    
    RAISE NOTICE '✅ View core_profiles criada apontando para profiles';
  END IF;
END $$;

-- Se core_settings não existe mas settings existe, criar view
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_settings')
     AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings') THEN
    
    CREATE VIEW core_settings AS
    SELECT * FROM settings;
    
    GRANT SELECT ON core_settings TO authenticated, anon;
    
    RAISE NOTICE '✅ View core_settings criada apontando para settings';
  END IF;
END $$;

-- Mensagem de confirmação
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  ✅ VIEWS DE COMPATIBILIDADE CRIADAS!';
  RAISE NOTICE '';
  RAISE NOTICE '  Agora você pode:';
  RAISE NOTICE '  1. Acessar o sistema normalmente';
  RAISE NOTICE '  2. Fazer login';
  RAISE NOTICE '  3. Usar todas as funcionalidades';
  RAISE NOTICE '';
  RAISE NOTICE '  O código usa core_profiles mas lê de profiles (via view)';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;
```

### Passo 1.2: Testar Login

1. Limpe o cache do navegador:
```javascript
localStorage.clear();
location.reload();
```

2. Faça login com SEU usuário atual (não Gabriel Cazula ainda)

3. **Deve funcionar!** ✅

---

## 📋 FASE 2: INSTALAR TABELAS CORE_* EM PARALELO (30 min)

Agora vamos criar as tabelas `core_*` **REAIS** (não views):

### Passo 2.1: Remover Views Temporárias

Execute no **Supabase SQL Editor**:

```sql
-- Remover views antes de criar tabelas reais
DROP VIEW IF EXISTS core_profiles CASCADE;
DROP VIEW IF EXISTS core_settings CASCADE;
DROP VIEW IF EXISTS core_module_access_rules CASCADE;
DROP VIEW IF EXISTS core_access_levels CASCADE;
DROP VIEW IF EXISTS core_user_roles CASCADE;
DROP VIEW IF EXISTS core_audit_logs CASCADE;
```

### Passo 2.2: Instalar Core Database via UI

1. Acesse: `http://localhost:5173/core/installation`
2. **Instale Sistema Base**:
   - Clique em "Sistema Base"
   - Clique em "Verificar Status"
   - Clique em "Iniciar Instalação Automática"
   - Aguarde: ✅ INSTALADO

3. **Instale Controle de Acesso**:
   - Clique em "Controle de Acesso"
   - Clique em "Verificar Status"
   - Clique em "Iniciar Instalação Automática"
   - Aguarde: ✅ INSTALADO

4. **Instale Multi-Tenancy** (se tiver empresas):
   - Clique em "Multi-Tenancy"
   - Clique em "Verificar Status"
   - Clique em "Iniciar Instalação Automática"
   - Aguarde: ✅ INSTALADO

### Passo 2.3: Verificar Criação

Execute no **Supabase SQL Editor**:

```sql
-- Listar TODAS as tabelas (antigas + novas)
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

**Resultado Esperado**:
```
profiles               ← ANTIGA (ainda existe)
core_profiles          ← NOVA (recém criada, vazia)
settings               ← ANTIGA
core_settings          ← NOVA (com seeds)
hub_companies          ← ANTIGA (se existir)
core_hub_companies     ← NOVA (vazia)
...
```

**Agora você tem AMBAS as estruturas!** 🎉

---

## 📋 FASE 3: MIGRAR DADOS (30 min)

### Passo 3.1: Executar Migração de Dados

Execute: **`SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql`**

**O que acontece**:
- ✅ Dados de `profiles` → `core_profiles`
- ✅ Dados de `settings` → `core_settings` (merge com seeds)
- ✅ Dados de `hub_*` → `core_hub_*`
- ✅ Dados de controle de acesso → `core_*`

**Tabelas antigas NÃO são removidas!**

### Passo 3.2: Validar Migração

Execute: **`SCRIPT_3_VALIDAR_MIGRACAO.sql`**

**Deve mostrar**:
```
✅ profiles: 50 registros migrados
✅ settings: 14 registros migrados
✅ Super Admin Gabriel Cazula criado
✅ MIGRAÇÃO VALIDADA COM SUCESSO!
```

---

## 📋 FASE 4: RECRIAR VIEWS TEMPORÁRIAS (5 min)

Agora vamos criar views INVERSAS (antigas apontam para novas):

```sql
-- ════════════════════════════════════════════════════════════════════
-- VIEWS INVERSAS: antigas → novas
-- Permite código antigo funcionar lendo das novas
-- ════════════════════════════════════════════════════════════════════

-- Renomear tabela antiga profiles → profiles_old
ALTER TABLE IF EXISTS profiles RENAME TO profiles_old;

-- Criar view profiles apontando para core_profiles
CREATE OR REPLACE VIEW profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  role::TEXT as access_level, -- Mapear ENUM → TEXT
  can_access_crm,
  can_import_leads,
  can_see_all_deals,
  can_access_proposals,
  can_mass_whatsapp,
  can_mass_email,
  can_see_financial,
  can_create_campaigns,
  can_create_copy,
  can_design_creatives,
  can_manage_traffic,
  can_see_reports,
  created_at,
  updated_at
FROM core_profiles;

GRANT SELECT ON profiles TO authenticated, anon;

-- Mesmo para settings
ALTER TABLE IF EXISTS settings RENAME TO settings_old;

CREATE OR REPLACE VIEW settings AS
SELECT * FROM core_settings;

GRANT SELECT ON settings TO authenticated, anon;

RAISE NOTICE '✅ Views inversas criadas - sistema usa core_* via views antigas';
```

**Agora**:
- Código antigo que usa `profiles` → lê de `core_profiles` (via view)
- Código novo que usa `core_profiles` → lê diretamente
- **Ambos funcionam!** ✨

---

## 📋 FASE 5: TESTES COMPLETOS (1-2 semanas)

### Checklist de Testes:

- [ ] Login com usuários existentes funciona
- [ ] Login com Gabriel Cazula funciona
- [ ] Perfis carregam corretamente
- [ ] Pode editar perfil
- [ ] Permissões funcionam
- [ ] Seletor de empresas funciona
- [ ] Pode criar novos registros
- [ ] Pode editar registros
- [ ] Pode deletar registros
- [ ] Relatórios funcionam
- [ ] Sem erros 404 no console

---

## 📋 FASE 6: LIMPEZA FINAL (10 min)

Após 1-2 semanas de testes bem-sucedidos:

### Passo 6.1: Remover Views

```sql
DROP VIEW IF EXISTS profiles CASCADE;
DROP VIEW IF EXISTS settings CASCADE;
```

### Passo 6.2: Remover Tabelas Antigas

Execute: **`SCRIPT_4_LIMPEZA_FINAL.sql`**

**Será removido**:
- ❌ `profiles_old`
- ❌ `settings_old`
- ❌ Todas as `hub_*` antigas
- ❌ Funções sem prefixo `core_`
- ❌ ENUMs sem prefixo `core_`

**Será mantido**:
- ✅ Todas as `core_*`
- ✅ Backups em `backup_*_20251026`

---

## 🎯 RESUMO DO PLANO

```
AGORA (Fase 1)
├─ Criar views: core_profiles → profiles (temporária)
├─ Fazer login no sistema
└─ Sistema funciona normalmente

HOJE (Fases 2-3)
├─ Remover views temporárias
├─ Instalar tabelas core_* reais via /core/installation
├─ Executar SCRIPT_2 (migração de dados)
├─ Executar SCRIPT_3 (validação)
├─ Criar views inversas: profiles → core_profiles
└─ Sistema continua funcionando

SEMANAS 1-2 (Fase 5)
├─ Usar normalmente
├─ Monitorar
├─ Testar tudo
└─ Ambas estruturas convivendo

APÓS 2 SEMANAS (Fase 6)
├─ Remover views
├─ Remover tabelas antigas
└─ 100% core_* apenas
```

---

## 🚀 COMECE AGORA

Execute este SQL no Supabase para fazer o sistema funcionar:

```sql
-- ════════════════════════════════════════════════════════════════════
-- PASSO 1: FAZER LOGIN FUNCIONAR AGORA
-- Execute isto AGORA para poder acessar o sistema
-- ════════════════════════════════════════════════════════════════════

-- Criar view temporária core_profiles → profiles
CREATE OR REPLACE VIEW core_profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  CASE 
    WHEN access_level = 'superadmin' THEN 'superadmin'
    WHEN access_level = 'admin' THEN 'admin'
    WHEN access_level = 'manager' THEN 'manager'
    ELSE 'user'
  END::TEXT as role,
  COALESCE(can_access_crm, false) as can_access_crm,
  COALESCE(can_import_leads, false) as can_import_leads,
  COALESCE(can_see_all_deals, false) as can_see_all_deals,
  COALESCE(can_access_proposals, false) as can_access_proposals,
  COALESCE(can_mass_whatsapp, false) as can_mass_whatsapp,
  COALESCE(can_mass_email, false) as can_mass_email,
  COALESCE(can_see_financial, false) as can_see_financial,
  COALESCE(can_create_campaigns, false) as can_create_campaigns,
  COALESCE(can_create_copy, false) as can_create_copy,
  COALESCE(can_design_creatives, false) as can_design_creatives,
  COALESCE(can_manage_traffic, false) as can_manage_traffic,
  COALESCE(can_see_reports, false) as can_see_reports,
  created_at,
  updated_at
FROM profiles;

CREATE OR REPLACE VIEW core_settings AS
SELECT * FROM settings;

-- Dar permissões
GRANT SELECT ON core_profiles TO authenticated, anon;
GRANT SELECT ON core_settings TO authenticated, anon;

-- Confirmação
DO $$
BEGIN
  RAISE NOTICE '✅ Views temporárias criadas!';
  RAISE NOTICE '✅ Agora você pode fazer login no sistema!';
  RAISE NOTICE '';
  RAISE NOTICE 'Após fazer login e validar que funciona:';
  RAISE NOTICE '1. Acesse /core/installation';
  RAISE NOTICE '2. Instale os módulos Core';
  RAISE NOTICE '3. Execute SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql';
END $$;
```

**Depois de executar**:
1. Limpe cache: `localStorage.clear(); location.reload();`
2. Faça login com seu usuário atual
3. ✅ **Deve funcionar!**

---

**Continue seguindo o `GUIA_MIGRACAO_PASSO_A_PASSO.md` a partir da Fase 2!** 🚀


**Data**: 26/10/2025  
**Estratégia**: Manter ambas estruturas durante transição  
**Tempo Total**: 3-4 horas

---

## 🎯 ESTRATÉGIA

Você vai:

1. ✅ **Ajustar código temporariamente** para usar tabelas antigas (sem `core_`)
2. ✅ **Acessar o sistema** e validar que está funcionando
3. ✅ **Instalar novas tabelas** `core_*` em paralelo
4. ✅ **Copiar todos os dados** antigas → novas
5. ✅ **Ajustar código** para usar novas tabelas `core_*`
6. ✅ **Remover tabelas antigas** (após validação)

**Benefício**: Sistema funciona durante TODO o processo! ✨

---

## 📋 FASE 1: FAZER O SISTEMA FUNCIONAR COM TABELAS ANTIGAS (30 min)

### Passo 1.1: Criar Views de Compatibilidade Reversa

Execute no **Supabase SQL Editor**:

```sql
-- ════════════════════════════════════════════════════════════════════
-- VIEWS DE COMPATIBILIDADE REVERSA
-- Permite código "core_*" funcionar com tabelas antigas
-- ════════════════════════════════════════════════════════════════════

-- Se core_profiles não existe mas profiles existe, criar view
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_profiles')
     AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    
    CREATE VIEW core_profiles AS
    SELECT 
      user_id,
      first_name,
      last_name,
      email,
      avatar_url,
      status,
      is_active,
      approved_by,
      approved_at,
      rejection_reason,
      CASE 
        WHEN access_level = 'superadmin' THEN 'superadmin'
        WHEN access_level = 'admin' THEN 'admin'
        WHEN access_level = 'manager' THEN 'manager'
        ELSE 'user'
      END::TEXT as role, -- Simular ENUM como TEXT
      COALESCE(can_access_crm, false) as can_access_crm,
      COALESCE(can_import_leads, false) as can_import_leads,
      COALESCE(can_see_all_deals, false) as can_see_all_deals,
      COALESCE(can_access_proposals, false) as can_access_proposals,
      COALESCE(can_mass_whatsapp, false) as can_mass_whatsapp,
      COALESCE(can_mass_email, false) as can_mass_email,
      COALESCE(can_see_financial, false) as can_see_financial,
      COALESCE(can_create_campaigns, false) as can_create_campaigns,
      COALESCE(can_create_copy, false) as can_create_copy,
      COALESCE(can_design_creatives, false) as can_design_creatives,
      COALESCE(can_manage_traffic, false) as can_manage_traffic,
      COALESCE(can_see_reports, false) as can_see_reports,
      created_at,
      updated_at
    FROM profiles;
    
    GRANT SELECT ON core_profiles TO authenticated, anon;
    
    RAISE NOTICE '✅ View core_profiles criada apontando para profiles';
  END IF;
END $$;

-- Se core_settings não existe mas settings existe, criar view
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_settings')
     AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings') THEN
    
    CREATE VIEW core_settings AS
    SELECT * FROM settings;
    
    GRANT SELECT ON core_settings TO authenticated, anon;
    
    RAISE NOTICE '✅ View core_settings criada apontando para settings';
  END IF;
END $$;

-- Mensagem de confirmação
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  ✅ VIEWS DE COMPATIBILIDADE CRIADAS!';
  RAISE NOTICE '';
  RAISE NOTICE '  Agora você pode:';
  RAISE NOTICE '  1. Acessar o sistema normalmente';
  RAISE NOTICE '  2. Fazer login';
  RAISE NOTICE '  3. Usar todas as funcionalidades';
  RAISE NOTICE '';
  RAISE NOTICE '  O código usa core_profiles mas lê de profiles (via view)';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;
```

### Passo 1.2: Testar Login

1. Limpe o cache do navegador:
```javascript
localStorage.clear();
location.reload();
```

2. Faça login com SEU usuário atual (não Gabriel Cazula ainda)

3. **Deve funcionar!** ✅

---

## 📋 FASE 2: INSTALAR TABELAS CORE_* EM PARALELO (30 min)

Agora vamos criar as tabelas `core_*` **REAIS** (não views):

### Passo 2.1: Remover Views Temporárias

Execute no **Supabase SQL Editor**:

```sql
-- Remover views antes de criar tabelas reais
DROP VIEW IF EXISTS core_profiles CASCADE;
DROP VIEW IF EXISTS core_settings CASCADE;
DROP VIEW IF EXISTS core_module_access_rules CASCADE;
DROP VIEW IF EXISTS core_access_levels CASCADE;
DROP VIEW IF EXISTS core_user_roles CASCADE;
DROP VIEW IF EXISTS core_audit_logs CASCADE;
```

### Passo 2.2: Instalar Core Database via UI

1. Acesse: `http://localhost:5173/core/installation`
2. **Instale Sistema Base**:
   - Clique em "Sistema Base"
   - Clique em "Verificar Status"
   - Clique em "Iniciar Instalação Automática"
   - Aguarde: ✅ INSTALADO

3. **Instale Controle de Acesso**:
   - Clique em "Controle de Acesso"
   - Clique em "Verificar Status"
   - Clique em "Iniciar Instalação Automática"
   - Aguarde: ✅ INSTALADO

4. **Instale Multi-Tenancy** (se tiver empresas):
   - Clique em "Multi-Tenancy"
   - Clique em "Verificar Status"
   - Clique em "Iniciar Instalação Automática"
   - Aguarde: ✅ INSTALADO

### Passo 2.3: Verificar Criação

Execute no **Supabase SQL Editor**:

```sql
-- Listar TODAS as tabelas (antigas + novas)
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

**Resultado Esperado**:
```
profiles               ← ANTIGA (ainda existe)
core_profiles          ← NOVA (recém criada, vazia)
settings               ← ANTIGA
core_settings          ← NOVA (com seeds)
hub_companies          ← ANTIGA (se existir)
core_hub_companies     ← NOVA (vazia)
...
```

**Agora você tem AMBAS as estruturas!** 🎉

---

## 📋 FASE 3: MIGRAR DADOS (30 min)

### Passo 3.1: Executar Migração de Dados

Execute: **`SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql`**

**O que acontece**:
- ✅ Dados de `profiles` → `core_profiles`
- ✅ Dados de `settings` → `core_settings` (merge com seeds)
- ✅ Dados de `hub_*` → `core_hub_*`
- ✅ Dados de controle de acesso → `core_*`

**Tabelas antigas NÃO são removidas!**

### Passo 3.2: Validar Migração

Execute: **`SCRIPT_3_VALIDAR_MIGRACAO.sql`**

**Deve mostrar**:
```
✅ profiles: 50 registros migrados
✅ settings: 14 registros migrados
✅ Super Admin Gabriel Cazula criado
✅ MIGRAÇÃO VALIDADA COM SUCESSO!
```

---

## 📋 FASE 4: RECRIAR VIEWS TEMPORÁRIAS (5 min)

Agora vamos criar views INVERSAS (antigas apontam para novas):

```sql
-- ════════════════════════════════════════════════════════════════════
-- VIEWS INVERSAS: antigas → novas
-- Permite código antigo funcionar lendo das novas
-- ════════════════════════════════════════════════════════════════════

-- Renomear tabela antiga profiles → profiles_old
ALTER TABLE IF EXISTS profiles RENAME TO profiles_old;

-- Criar view profiles apontando para core_profiles
CREATE OR REPLACE VIEW profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  role::TEXT as access_level, -- Mapear ENUM → TEXT
  can_access_crm,
  can_import_leads,
  can_see_all_deals,
  can_access_proposals,
  can_mass_whatsapp,
  can_mass_email,
  can_see_financial,
  can_create_campaigns,
  can_create_copy,
  can_design_creatives,
  can_manage_traffic,
  can_see_reports,
  created_at,
  updated_at
FROM core_profiles;

GRANT SELECT ON profiles TO authenticated, anon;

-- Mesmo para settings
ALTER TABLE IF EXISTS settings RENAME TO settings_old;

CREATE OR REPLACE VIEW settings AS
SELECT * FROM core_settings;

GRANT SELECT ON settings TO authenticated, anon;

RAISE NOTICE '✅ Views inversas criadas - sistema usa core_* via views antigas';
```

**Agora**:
- Código antigo que usa `profiles` → lê de `core_profiles` (via view)
- Código novo que usa `core_profiles` → lê diretamente
- **Ambos funcionam!** ✨

---

## 📋 FASE 5: TESTES COMPLETOS (1-2 semanas)

### Checklist de Testes:

- [ ] Login com usuários existentes funciona
- [ ] Login com Gabriel Cazula funciona
- [ ] Perfis carregam corretamente
- [ ] Pode editar perfil
- [ ] Permissões funcionam
- [ ] Seletor de empresas funciona
- [ ] Pode criar novos registros
- [ ] Pode editar registros
- [ ] Pode deletar registros
- [ ] Relatórios funcionam
- [ ] Sem erros 404 no console

---

## 📋 FASE 6: LIMPEZA FINAL (10 min)

Após 1-2 semanas de testes bem-sucedidos:

### Passo 6.1: Remover Views

```sql
DROP VIEW IF EXISTS profiles CASCADE;
DROP VIEW IF EXISTS settings CASCADE;
```

### Passo 6.2: Remover Tabelas Antigas

Execute: **`SCRIPT_4_LIMPEZA_FINAL.sql`**

**Será removido**:
- ❌ `profiles_old`
- ❌ `settings_old`
- ❌ Todas as `hub_*` antigas
- ❌ Funções sem prefixo `core_`
- ❌ ENUMs sem prefixo `core_`

**Será mantido**:
- ✅ Todas as `core_*`
- ✅ Backups em `backup_*_20251026`

---

## 🎯 RESUMO DO PLANO

```
AGORA (Fase 1)
├─ Criar views: core_profiles → profiles (temporária)
├─ Fazer login no sistema
└─ Sistema funciona normalmente

HOJE (Fases 2-3)
├─ Remover views temporárias
├─ Instalar tabelas core_* reais via /core/installation
├─ Executar SCRIPT_2 (migração de dados)
├─ Executar SCRIPT_3 (validação)
├─ Criar views inversas: profiles → core_profiles
└─ Sistema continua funcionando

SEMANAS 1-2 (Fase 5)
├─ Usar normalmente
├─ Monitorar
├─ Testar tudo
└─ Ambas estruturas convivendo

APÓS 2 SEMANAS (Fase 6)
├─ Remover views
├─ Remover tabelas antigas
└─ 100% core_* apenas
```

---

## 🚀 COMECE AGORA

Execute este SQL no Supabase para fazer o sistema funcionar:

```sql
-- ════════════════════════════════════════════════════════════════════
-- PASSO 1: FAZER LOGIN FUNCIONAR AGORA
-- Execute isto AGORA para poder acessar o sistema
-- ════════════════════════════════════════════════════════════════════

-- Criar view temporária core_profiles → profiles
CREATE OR REPLACE VIEW core_profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  CASE 
    WHEN access_level = 'superadmin' THEN 'superadmin'
    WHEN access_level = 'admin' THEN 'admin'
    WHEN access_level = 'manager' THEN 'manager'
    ELSE 'user'
  END::TEXT as role,
  COALESCE(can_access_crm, false) as can_access_crm,
  COALESCE(can_import_leads, false) as can_import_leads,
  COALESCE(can_see_all_deals, false) as can_see_all_deals,
  COALESCE(can_access_proposals, false) as can_access_proposals,
  COALESCE(can_mass_whatsapp, false) as can_mass_whatsapp,
  COALESCE(can_mass_email, false) as can_mass_email,
  COALESCE(can_see_financial, false) as can_see_financial,
  COALESCE(can_create_campaigns, false) as can_create_campaigns,
  COALESCE(can_create_copy, false) as can_create_copy,
  COALESCE(can_design_creatives, false) as can_design_creatives,
  COALESCE(can_manage_traffic, false) as can_manage_traffic,
  COALESCE(can_see_reports, false) as can_see_reports,
  created_at,
  updated_at
FROM profiles;

CREATE OR REPLACE VIEW core_settings AS
SELECT * FROM settings;

-- Dar permissões
GRANT SELECT ON core_profiles TO authenticated, anon;
GRANT SELECT ON core_settings TO authenticated, anon;

-- Confirmação
DO $$
BEGIN
  RAISE NOTICE '✅ Views temporárias criadas!';
  RAISE NOTICE '✅ Agora você pode fazer login no sistema!';
  RAISE NOTICE '';
  RAISE NOTICE 'Após fazer login e validar que funciona:';
  RAISE NOTICE '1. Acesse /core/installation';
  RAISE NOTICE '2. Instale os módulos Core';
  RAISE NOTICE '3. Execute SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql';
END $$;
```

**Depois de executar**:
1. Limpe cache: `localStorage.clear(); location.reload();`
2. Faça login com seu usuário atual
3. ✅ **Deve funcionar!**

---

**Continue seguindo o `GUIA_MIGRACAO_PASSO_A_PASSO.md` a partir da Fase 2!** 🚀



































