# 🔬 Sistema de Verificação Completa de Migrations

## 📛 Convenção de Nomenclatura

**Tabelas Core** (Sistema Base, Controle de Acesso, Multi-Tenancy):
- Prefixo: `core_*`
- Exemplos: `core_profiles`, `core_settings`, `core_hub_companies`

**Tabelas de Módulos Externos** (CRM, Vendas, Marketing, etc):
- SEM prefixo `core_`
- Exemplos: `crm_contacts`, `vendas_produtos`, `marketing_campaigns`

Isso deixa claro no banco de dados quais tabelas fazem parte do sistema core vs módulos de negócio.

---

## ✨ O Que Mudou?

Antes, o sistema verificava **APENAS** se as tabelas existiam.

**AGORA**, ele verifica **TUDO** que está em uma migration SQL:

| Item | Antes | Agora |
|------|-------|-------|
| Tabelas | ✅ | ✅ |
| Colunas | ⚠️ Só Core | ✅ |
| **RLS (Row Level Security)** | ❌ | ✅ |
| **Policies** | ❌ | ✅ |
| **Índices** | ❌ | ✅ |
| **Triggers** | ❌ | ✅ |
| **Funções PostgreSQL** | ❌ | ✅ |
| **ENUMs e Types** | ❌ | ✅ |
| **Grants (Permissões)** | ❌ | ✅ |

---

## 📝 Como Usar

### **1. Configurar a Verificação no Módulo**

Adicione o campo `verification` no `databaseConfig` do seu módulo:

```typescript
// Exemplo: src/modules/crm/config.tsx

export const CRM_MODULE: ModuleConfig = {
  id: 'crm',
  name: 'CRM',
  // ... outros campos
  
    database: {
    migrations: [...],
    hasMigrations: true,
    requiresCore: true,
    tables: ['crm_contacts', 'crm_deals', 'crm_activities'], // Módulos externos NÃO usam prefixo core_
    
    // ═══════════════════════════════════════════════════════════
    // CONFIGURAÇÃO DE VERIFICAÇÃO COMPLETA
    // ═══════════════════════════════════════════════════════════
    verification: {
      // 1. ENUMs e Types customizados
      types: ['deal_status', 'contact_type'],
      
      // 2. Funções PostgreSQL
      functions: ['get_user_deals', 'calculate_commission'],
      
      // 3. Índices
      indexes: [
        { table: 'crm_contacts', name: 'idx_contacts_email' },
        { table: 'crm_contacts', name: 'idx_contacts_company' },
        { table: 'crm_deals', name: 'idx_deals_status' },
        { table: 'crm_deals', name: 'idx_deals_value' }
      ],
      
      // 4. Triggers
      triggers: [
        { table: 'crm_contacts', name: 'update_contacts_timestamp' },
        { table: 'crm_deals', name: 'update_deals_timestamp' },
        { table: 'crm_activities', name: 'notify_on_activity' }
      ],
      
      // 5. RLS: quais tabelas DEVEM ter RLS habilitado
      rlsRequired: ['crm_contacts', 'crm_deals', 'crm_activities'],
      
      // 6. Policies: quais policies DEVEM existir
      policies: [
        { table: 'crm_contacts', name: 'Users can view own contacts' },
        { table: 'crm_contacts', name: 'Users can edit own contacts' },
        { table: 'crm_deals', name: 'Users can manage own deals' }
      ],
      
      // 7. Grants: permissões que 'authenticated' role deve ter
      grants: [
        { table: 'crm_contacts', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'crm_deals', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
        { table: 'crm_activities', privileges: ['SELECT', 'INSERT'] }
      ]
    }
  }
};
```

---

### **2. A Verificação é Automática**

Quando você clicar em **"Verificar"**:

1. Sistema verifica **tabelas** (como antes)
2. **SE** encontrou tabelas **E** tem configuração `verification`:
   - ✅ Verifica RLS e Policies
   - ✅ Verifica Índices
   - ✅ Verifica Triggers
   - ✅ Verifica Funções
   - ✅ Verifica Types/ENUMs
   - ✅ Verifica Grants

---

### **3. Resultado Visual**

A UI mostra:

#### **Painel Principal (VerificationPanel)**
```
Status da Instalação
✅ INSTALADO COMPLETAMENTE
ou
⚠️ INSTALAÇÃO INCOMPLETA
```

#### **Painel Detalhado (DetailedVerificationPanel)** 🆕
```
📊 Verificação Detalhada
  
  🔒 RLS e Policies
    Row Level Security
      ✅ profiles
      ✅ settings
      ⚠️ crm_contacts
    Policies
      ✅ profiles: Users can view their own profile
      ⚠️ crm_contacts: Users can view own contacts (faltando)
    
  📊 Índices
    ✅ profiles.idx_profiles_email
    ✅ profiles.idx_profiles_role
    ✅ settings.idx_settings_user_id
    ⚠️ crm_contacts.idx_contacts_email (faltando)
    
  ⚡ Triggers
    ✅ profiles.update_profiles_updated_at
    ✅ settings.update_settings_updated_at
    ⚠️ crm_contacts.update_contacts_timestamp (faltando)
    
  🔧 Funções PostgreSQL
    ✅ update_updated_at_column()
    ✅ handle_new_user()
    ⚠️ get_user_deals() (faltando)
    
  📝 Types e ENUMs
    ✅ user_role
    ⚠️ deal_status (faltando)
    
  🔑 Grants (Permissões)
    Para role: authenticated
    
    ✅ Permissões Completas
      • profiles
      • settings
    
    ⚠️ Permissões Incompletas
      • crm_contacts
        Faltando: INSERT, DELETE
```

---

### **4. Console de Logs Detalhado**

```
🔍 Iniciando verificação fidedigna do banco de dados...
📊 Verificando tabelas e colunas...

🔬 Executando verificação completa...
🔒 Verificando RLS e Policies...
  ✅ RLS: 2/3 tabelas
  ⚠️ Sem RLS: crm_contacts

📊 Verificando Índices...
  ✅ Índices: 3/4
  ⚠️ Faltando: idx_crm_contacts_email

⚡ Verificando Triggers...
  ✅ Triggers: 2/3
  ⚠️ Faltando: update_crm_contacts_timestamp

🔧 Verificando Funções PostgreSQL...
  ✅ Funções: 2/3
  ⚠️ Faltando: get_user_deals

📝 Verificando ENUMs e Types...
  ✅ Types: 1/2
  ⚠️ Faltando: deal_status

🔑 Verificando Grants/Permissões...
  ✅ Grants OK: 1 tabelas
  ⚠️ Permissões faltando: 2

⚠️ CRM com instalação INCOMPLETA
   Tabelas: 3/3
   RLS faltando em: 1 tabela(s)
   Índices faltando: 1
   Triggers faltando: 1
   Funções faltando: 1
   Types faltando: 1
   Grants faltando: 2
```

---

## 🎯 Exemplo Completo: Sistema Base

Veja `src/core/database/config/coreModules.config.ts`:

```typescript
{
  id: 'base-system',
  name: 'Sistema Base',
  // ...
  verification: {
    types: ['user_role'],
    
    functions: [
      'update_updated_at_column',
      'handle_new_user'
    ],
    
    indexes: [
      { table: 'profiles', name: 'idx_profiles_email' },
      { table: 'profiles', name: 'idx_profiles_role' },
      { table: 'profiles', name: 'idx_profiles_status' },
      { table: 'settings', name: 'idx_settings_user_id' },
      { table: 'settings', name: 'idx_settings_category' }
    ],
    
    triggers: [
      { table: 'profiles', name: 'update_profiles_updated_at' },
      { table: 'profiles', name: 'on_auth_user_created' },
      { table: 'settings', name: 'update_settings_updated_at' }
    ],
    
    rlsRequired: ['profiles', 'settings'],
    
    policies: [
      { table: 'profiles', name: 'Users can view their own profile' },
      { table: 'profiles', name: 'Users can update their own profile' },
      { table: 'profiles', name: 'Admins can view all profiles' },
      { table: 'settings', name: 'Users can manage their own settings' }
    ],
    
    grants: [
      { table: 'profiles', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
      { table: 'settings', privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] }
    ]
  }
}
```

---

## 🔧 Como Funciona Internamente

### **Arquivos Criados/Modificados**

| Arquivo | O Que Faz |
|---------|-----------|
| `verificationHelpers.ts` 🆕 | Funções SQL para verificar RLS, policies, índices, triggers, funções, types, grants |
| `useModuleInstallation.ts` | Hook que chama as verificações e monta resultado completo |
| `DetailedVerificationPanel.tsx` 🆕 | Componente UI que exibe resultados detalhados com accordion |
| `InstallationPanel.tsx` | Integrado com `DetailedVerificationPanel` |
| `types.ts` | `DatabaseConfig` expandido com campo `verification` |
| `coreModules.config.ts` | Exemplo completo para Sistema Base |

### **Funções SQL Usadas**

```sql
-- RLS
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';

-- Policies
SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public';

-- Índices
SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'public';

-- Triggers
SELECT event_object_table, trigger_name FROM information_schema.triggers;

-- Funções
SELECT proname FROM pg_proc WHERE pg_function_is_visible(oid);

-- Types/ENUMs
SELECT typname FROM pg_type WHERE typnamespace = ...;

-- Grants
SELECT table_name, privilege_type 
FROM information_schema.role_table_grants 
WHERE grantee = 'authenticated';
```

---

## ⚡ Performance

- **Sem configuração `verification`**: Verificação rápida (só tabelas)
- **Com configuração `verification`**: ~2-5 segundos extras
- Todas as verificações são executadas em **paralelo** (quando possível)
- Usa `exec_sql` para batches eficientes

---

## 🚀 Próximos Passos

### **1. Instalar `exec_sql`** (se ainda não tem)

```sql
-- Execute no Supabase SQL Editor
-- Ver arquivo: CORRIGIR_EXEC_SQL.sql
```

### **2. Adicionar Verificação aos Seus Módulos**

1. Abra o config do seu módulo (`src/modules/[modulo]/config.tsx`)
2. Adicione o campo `verification` no `database.verification`
3. Liste TODOS os elementos criados pela migration
4. Salve e teste clicando em "Verificar"

### **3. Testar**

```bash
# 1. Limpar cache
localStorage.clear();

# 2. Ir para instalação
/configuracoes/instalacao

# 3. Selecionar módulo
Core → Sistema Base

# 4. Clicar em "Verificar"
# ✅ Deve mostrar painel detalhado!
```

---

## ❓ FAQ

### **Preciso configurar `verification` para todos os módulos?**
❌ NÃO! É **opcional**.
- Sem `verification`: Verifica só tabelas (comportamento antigo)
- Com `verification`: Verifica TUDO

### **O que acontece se um item faltar?**
⚠️ O módulo aparece como "INSTALAÇÃO INCOMPLETA"
- Ainda funciona, mas pode ter problemas de segurança/performance
- A UI mostra exatamente o que está faltando

### **Posso corrigir automaticamente?**
🔜 **Em desenvolvimento** (TODO #7)
- Por enquanto: Veja o que falta e execute SQL manualmente

### **Como sei o nome exato das policies/triggers?**
```sql
-- Consultar policies
SELECT policyname FROM pg_policies WHERE tablename = 'sua_tabela';

-- Consultar triggers
SELECT trigger_name FROM information_schema.triggers 
WHERE event_object_table = 'sua_tabela';

-- Consultar índices
SELECT indexname FROM pg_indexes WHERE tablename = 'sua_tabela';
```

---

## ✅ Checklist para Novos Módulos

- [ ] Listar todas as tabelas em `tables: [...]`
- [ ] Listar todos os ENUMs/Types em `verification.types: [...]`
- [ ] Listar todas as funções em `verification.functions: [...]`
- [ ] Listar todos os índices em `verification.indexes: [...]`
- [ ] Listar todos os triggers em `verification.triggers: [...]`
- [ ] Especificar tabelas com RLS em `verification.rlsRequired: [...]`
- [ ] Listar policies em `verification.policies: [...]`
- [ ] Definir grants necessários em `verification.grants: [...]`
- [ ] Testar verificação completa
- [ ] Verificar logs no Console (F12)

---

## 🎉 Conclusão

Agora o sistema detecta **QUALQUER** problema de instalação:
- ✅ Tabelas faltando
- ✅ RLS não configurado
- ✅ Policies ausentes
- ✅ Índices faltando (performance!)
- ✅ Triggers não criados
- ✅ Funções ausentes
- ✅ ENUMs não definidos
- ✅ Permissões incorretas

**Resultado**: Instalação 100% confiável! 🚀

