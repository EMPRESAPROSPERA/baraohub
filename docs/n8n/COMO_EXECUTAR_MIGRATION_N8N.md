# 🚀 Como Executar a Migration N8N Setup

## ❌ Erro Atual

```
Could not find the table 'public.mod_comercial_atendimento_whatsapp_n8n_setup' in the schema cache
```

**Motivo:** As tabelas N8N ainda não foram criadas no banco de dados.

---

## ✅ Solução: Executar Migration SQL

### **Passo 1: Acessar Supabase**

1. Acesse: https://supabase.com/dashboard
2. Selecione seu projeto
3. No menu lateral, clique em **SQL Editor**

---

### **Passo 2: Executar Migrations (em ordem)**

⚠️ **IMPORTANTE:** Execute as migrations na ordem correta:

#### **1. Migration 005: N8N Setup Tracking**

No seu projeto, abra o arquivo:
```
src/modules/comercial/atendimento/database/migrations/005_n8n_setup_tracking.sql
```

#### **2. Migration 009: N8N Setup RLS** ⭐

**OBRIGATÓRIA** - Depois de executar a 005, execute:
```
src/modules/comercial/atendimento/database/migrations/009_n8n_setup_rls.sql
```

Esta migration configura **Row Level Security** (segurança) para as tabelas N8N.

---

### **Passo 3: Copiar Todo o Conteúdo**

Copie **TODO** o conteúdo do arquivo (130 linhas).

Ou use este comando se estiver no terminal:

**Windows (PowerShell):**
```powershell
Get-Content "src/modules/comercial/atendimento/database/migrations/005_n8n_setup_tracking.sql" | Set-Clipboard
```

**Linux/Mac:**
```bash
cat src/modules/comercial/atendimento/database/migrations/005_n8n_setup_tracking.sql | pbcopy
```

---

### **Passo 4: Executar no Supabase SQL Editor**

#### **4.1. Executar Migration 005 (Tabelas)**
1. No **SQL Editor**, clique em **New Query**
2. Cole todo o conteúdo do arquivo `005_n8n_setup_tracking.sql`
3. Clique em **Run** (ou pressione `Ctrl+Enter`)

#### **4.2. Executar Migration 009 (RLS)** ⭐
1. Crie uma **nova query**
2. Cole todo o conteúdo do arquivo `009_n8n_setup_rls.sql`
3. Clique em **Run** (ou pressione `Ctrl+Enter`)

**✅ Ambas as migrations devem ser executadas para o sistema funcionar corretamente!**

---

### **Passo 5: Verificar Sucesso**

#### **Para Migration 005:**
Você deverá ver no output:
```
Success. No rows returned
```

Ou:
```
✓ CREATE TABLE (2 tabelas)
✓ CREATE INDEX (9 índices)
✓ CREATE FUNCTION
✓ CREATE TRIGGER
```

#### **Para Migration 009 (RLS):**
Você deverá ver no output:
```
NOTICE: ✅ N8N SETUP RLS POLICIES CONFIGURADAS!
NOTICE: Setup policies: 4
NOTICE: Logs policies: 4
```

Ou simplesmente:
```
Success. No rows returned
```

---

### **Passo 6: Confirmar Tabelas e RLS Criados**

#### **6.1. Verificar Tabelas:**
No Supabase, vá em **Table Editor** e procure:

- ✅ `mod_comercial_atendimento_whatsapp_n8n_setup`
- ✅ `mod_comercial_atendimento_whatsapp_n8n_logs`

#### **6.2. Verificar RLS Habilitado:**
```sql
-- Verificar se RLS está habilitado
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE table_schema = 'public' 
  AND tablename IN (
    'mod_comercial_atendimento_whatsapp_n8n_setup',
    'mod_comercial_atendimento_whatsapp_n8n_logs'
  );

-- Resultado esperado: rowsecurity = true para ambas
```

#### **6.3. Verificar Policies Criadas:**
```sql
-- Verificar policies criadas
SELECT tablename, policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename IN (
    'mod_comercial_atendimento_whatsapp_n8n_setup',
    'mod_comercial_atendimento_whatsapp_n8n_logs'
  )
ORDER BY tablename, cmd;

-- Resultado esperado: 8 policies no total (4 para cada tabela)
```

---

## 🔍 Verificação Rápida via SQL

Execute este SQL para confirmar:

```sql
-- Verificar se as tabelas existem
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE '%n8n%';
```

**Resultado esperado:**
```
mod_comercial_atendimento_whatsapp_n8n_setup
mod_comercial_atendimento_whatsapp_n8n_logs
```

---

## 📊 O que as Migrations Criadas

### **Migration 005: N8N Setup Tracking**

#### **1. Tabela Principal: `mod_comercial_atendimento_whatsapp_n8n_setup`**
- Rastreia as 6 etapas do setup
- 34 campos (status, data, erro de cada etapa)
- 4 índices

#### **2. Tabela de Logs: `mod_comercial_atendimento_whatsapp_n8n_logs`**
- Registra todas as chamadas ao N8N
- Request/Response completos
- Duração de cada chamada
- 5 índices

#### **3. Função + Trigger**
- Atualiza `updated_at` automaticamente

### **Migration 009: N8N Setup RLS** ⭐

#### **Row Level Security para ambas as tabelas:**

**Tabela: `mod_comercial_atendimento_whatsapp_n8n_setup`**
- ✅ RLS habilitado
- ✅ 4 policies criadas (SELECT, INSERT, UPDATE, DELETE)
- ✅ Acesso baseado em escopo da instância relacionada
- ✅ Admins têm controle total

**Tabela: `mod_comercial_atendimento_whatsapp_n8n_logs`**
- ✅ RLS habilitado
- ✅ 4 policies criadas (SELECT, INSERT, UPDATE, DELETE)
- ✅ Acesso baseado em acesso ao setup/instância
- ✅ Sistema pode criar logs (service role)

**Todas as policies seguem o padrão de prefixo:** `mod_comercial_atendimento_`

---

## ⚠️ Possíveis Erros

### **Erro: Foreign Key Constraint**

```
ERROR: relation "mod_comercial_atendimento_whatsapp_instances" does not exist
```

**Solução:** Execute primeiro as migrations anteriores:
- `001_atendimento_schema.sql`
- `002_xxx.sql` (se existir)
- `003_xxx.sql` (se existir)
- `004_xxx.sql` (se existir)

### **Erro: Permission Denied**

```
ERROR: permission denied for schema public
```

**Solução:** Use o usuário `postgres` ou um usuário com permissões de CREATE TABLE.

---

## ✅ Após Executar as Migrations

1. **Recarregue a página** do sistema
2. Acesse: **Integrações → WhatsApp Evolution API → Configurações → N8N**
3. Configure o webhook N8N
4. O botão **Setup** aparecerá no submenu
5. As tabelas agora estão **seguras com RLS** habilitado ✅
6. Comece a criar instâncias automatizadas! 🎉

### ⚠️ Segurança:
- ✅ Apenas usuários com acesso à instância podem ver setups
- Apenas quem criou o setup ou admins podem deletá-lo
- Logs são visíveis apenas para quem tem acesso ao setup relacionado
- Todas as policies seguem o padrão de escopo multi-tenant

---

## 📝 Script Completo (Copie e Cole)

Se preferir, aqui está o SQL completo pronto para copiar:

```sql
-- ==========================================
-- ATENDIMENTO - N8N SETUP TRACKING
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_n8n_setup (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  company_id UUID NOT NULL,
  
  -- Etapa 1: Criar Instância
  step_create_status TEXT DEFAULT 'pending' CHECK (step_create_status IN ('pending', 'processing', 'completed', 'failed')),
  step_create_data JSONB DEFAULT '{}'::jsonb,
  step_create_completed_at TIMESTAMPTZ,
  step_create_error TEXT,
  
  -- Etapa 2: Conectar Instância (QR Code)
  step_connect_status TEXT DEFAULT 'pending' CHECK (step_connect_status IN ('pending', 'processing', 'completed', 'failed')),
  step_connect_data JSONB DEFAULT '{}'::jsonb,
  step_connect_qr_code TEXT,
  step_connect_completed_at TIMESTAMPTZ,
  step_connect_error TEXT,
  
  -- Etapa 3: Configurar Settings
  step_settings_status TEXT DEFAULT 'pending' CHECK (step_settings_status IN ('pending', 'processing', 'completed', 'failed')),
  step_settings_data JSONB DEFAULT '{}'::jsonb,
  step_settings_completed_at TIMESTAMPTZ,
  step_settings_error TEXT,
  
  -- Etapa 4: Configurar Webhooks Evolution
  step_webhooks_status TEXT DEFAULT 'pending' CHECK (step_webhooks_status IN ('pending', 'processing', 'completed', 'failed')),
  step_webhooks_data JSONB DEFAULT '{}'::jsonb,
  step_webhooks_completed_at TIMESTAMPTZ,
  step_webhooks_error TEXT,
  
  -- Etapa 5: Importar Contatos
  step_contacts_status TEXT DEFAULT 'pending' CHECK (step_contacts_status IN ('pending', 'processing', 'completed', 'failed')),
  step_contacts_data JSONB DEFAULT '{}'::jsonb,
  step_contacts_total INTEGER DEFAULT 0,
  step_contacts_imported INTEGER DEFAULT 0,
  step_contacts_completed_at TIMESTAMPTZ,
  step_contacts_error TEXT,
  
  -- Etapa 6: Importar Mensagens
  step_messages_status TEXT DEFAULT 'pending' CHECK (step_messages_status IN ('pending', 'processing', 'completed', 'failed')),
  step_messages_data JSONB DEFAULT '{}'::jsonb,
  step_messages_total INTEGER DEFAULT 0,
  step_messages_imported INTEGER DEFAULT 0,
  step_messages_completed_at TIMESTAMPTZ,
  step_messages_error TEXT,
  
  -- Controle geral
  overall_status TEXT DEFAULT 'in_progress' CHECK (overall_status IN ('not_started', 'in_progress', 'completed', 'failed')),
  n8n_webhook_url TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  UNIQUE(instance_id)
);

CREATE INDEX IF NOT EXISTS idx_n8n_setup_instance_id ON mod_comercial_atendimento_whatsapp_n8n_setup(instance_id);
CREATE INDEX IF NOT EXISTS idx_n8n_setup_company_id ON mod_comercial_atendimento_whatsapp_n8n_setup(company_id);
CREATE INDEX IF NOT EXISTS idx_n8n_setup_overall_status ON mod_comercial_atendimento_whatsapp_n8n_setup(overall_status);
CREATE INDEX IF NOT EXISTS idx_n8n_setup_created_by ON mod_comercial_atendimento_whatsapp_n8n_setup(created_by);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_n8n_setup IS 'Rastreamento do processo de setup de instâncias Evolution via N8N';

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_n8n_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setup_id UUID REFERENCES mod_comercial_atendimento_whatsapp_n8n_setup(id) ON DELETE CASCADE,
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages')),
  request_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_payload JSONB DEFAULT '{}'::jsonb,
  status_code INTEGER,
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_n8n_logs_setup_id ON mod_comercial_atendimento_whatsapp_n8n_logs(setup_id);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_instance_id ON mod_comercial_atendimento_whatsapp_n8n_logs(instance_id);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_action_type ON mod_comercial_atendimento_whatsapp_n8n_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_created_at ON mod_comercial_atendimento_whatsapp_n8n_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_success ON mod_comercial_atendimento_whatsapp_n8n_logs(success);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_n8n_logs IS 'Logs detalhados de todas as chamadas ao webhook N8N';

CREATE OR REPLACE FUNCTION update_n8n_setup_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_n8n_setup_updated_at
BEFORE UPDATE ON mod_comercial_atendimento_whatsapp_n8n_setup
FOR EACH ROW
EXECUTE FUNCTION update_n8n_setup_updated_at();
```

---

## 🎯 Checklist Final

### **Migration 005 (Tabelas):**
- [ ] Acessei Supabase SQL Editor
- [ ] Copiei todo o conteúdo do arquivo `005_n8n_setup_tracking.sql`
- [ ] Executei o SQL
- [ ] Vi "Success" no output
- [ ] Confirmei que as 2 tabelas foram criadas

### **Migration 009 (RLS):** ⭐
- [ ] Copiei todo o conteúdo do arquivo `009_n8n_setup_rls.sql`
- [ ] Executei o SQL
- [ ] Vi "Success" ou mensagens de NOTICE no output
- [ ] Verifiquei que RLS está habilitado nas tabelas
- [ ] Confirmei que 8 policies foram criadas (4 para cada tabela)

### **Validação Final:**
- [ ] Recarreguei a página do sistema
- [ ] Testei acessar N8N Setup
- [ ] Verifiquei que os dados estão protegidos por RLS

---

**Pronto para usar!** 🚀



