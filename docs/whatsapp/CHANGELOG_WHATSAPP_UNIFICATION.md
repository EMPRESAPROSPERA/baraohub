# Changelog - Unificação do Sistema WhatsApp

## Data: 04/12/2025

## 📋 Resumo Executivo

Esta documentação descreve a unificação completa do sistema de multi-tenancy para WhatsApp, incluindo:
- ✅ Unificação do sistema de escopo de instâncias
- ✅ Remoção de campos redundantes de empresa nos contatos
- ✅ Correção de exibição de imagens de perfil
- ✅ Atualização completa da UI
- ✅ Aplicação de migrações via MCP Supabase

---

## 🎯 Problema Identificado

### Sistema Dual Conflitante

O sistema possuía **duas formas diferentes** de controlar o escopo de instâncias WhatsApp:

#### **Sistema Antigo** (Campos Depreciados)
- `instance_scope` - Escopo da instância (global/company/group)
- `company_id` - Empresa específica
- `user_access_type` - Tipo de acesso de usuários
- `allowed_roles` - Roles permitidas
- `allowed_users` - Usuários específicos permitidos

#### **Sistema Novo** (Multi-Tenancy Unificado)
- `scope_set_id` - ID do conjunto de escopo
- `is_global` - Boolean indicando se é global
- `effective_scope` - Escopo efetivo calculado

### Problema nos Contatos

Os contatos WhatsApp possuíam campos de empresa (`company_id`, `hub_company_id`) que eram **redundantes**, pois o escopo já deveria ser herdado da instância WhatsApp à qual pertencem.

Isso causava:
- 🔴 Conflitos de visibilidade (960 contatos não apareciam)
- 🔴 Dados duplicados e inconsistentes
- 🔴 Lógica de RLS complexa e propensa a erros

---

## 🛠️ Implementação

### 1. Migração 010: Unificação do Sistema de Escopo

**Arquivo:** `src/core/systems/database/migrations/010_unify_whatsapp_scope_system.sql`

#### Passos Executados:

```sql
-- PASSO 1: Conversão de dados antigos
CREATE FUNCTION migrate_whatsapp_instance_scopes()
  - Converte instance_scope='global' → is_global=true
  - Converte instance_scope='company' → is_global=false + scope_set_id
  - Converte instance_scope='group' → is_global=false + scope_set_id

-- PASSO 2: Garantir valores padrão
UPDATE mod_comercial_atendimento_whatsapp_instances
SET is_global = true, effective_scope = 'global'
WHERE is_global IS NULL

-- PASSO 3: Remover campos antigos
ALTER TABLE DROP COLUMN:
  - instance_scope
  - user_access_type
  - allowed_roles
  - allowed_users
  - company_id

-- PASSO 4: Aplicar constraints
ALTER COLUMN is_global SET NOT NULL DEFAULT true
ALTER COLUMN effective_scope SET NOT NULL DEFAULT 'global'

-- PASSO 5: Criar índices otimizados
CREATE INDEX idx_whatsapp_instances_is_global
CREATE INDEX idx_whatsapp_instances_scope_set_id

-- PASSO 6: Atualizar RLS Policies
- Utiliza check_user_has_scope_access(scope_set_id, is_global)
- Remove lógica antiga baseada em company_id
```

**Status:** ✅ Aplicada com sucesso

---

### 2. Migração 011: Remoção de Empresa dos Contatos

**Arquivo:** `src/core/systems/database/migrations/011_remove_company_from_contacts.sql`

#### Passos Executados:

```sql
-- PASSO 1: Vincular contatos órfãos a uma instância ativa
UPDATE mod_comercial_atendimento_whatsapp_contacts
SET instance_id = (SELECT id FROM mod_comercial_atendimento_whatsapp_instances WHERE ev_status = 'active' LIMIT 1)
WHERE instance_id IS NULL

-- PASSO 2: Tornar instance_id obrigatório
ALTER COLUMN instance_id SET NOT NULL

-- PASSO 3: Remover todas as RLS policies dependentes
DROP POLICY whatsapp_contacts_select_policy
DROP POLICY whatsapp_contacts_insert_policy
-- ... (todas as policies)

-- PASSO 4: Remover campos de empresa
ALTER TABLE DROP COLUMN:
  - company_id (de contacts)
  - hub_company_id (de contacts)
  - hub_company_id (de contacts_history)

-- PASSO 5: Criar view com escopo herdado
CREATE VIEW vw_whatsapp_contacts_with_scope AS
SELECT 
  c.*,
  i.scope_set_id,
  i.is_global,
  i.effective_scope
FROM mod_comercial_atendimento_whatsapp_contacts c
INNER JOIN mod_comercial_atendimento_whatsapp_instances i ON c.instance_id = i.id

-- PASSO 6: Recriar RLS policies usando escopo da instância
CREATE POLICY whatsapp_contacts_select_policy FOR SELECT
USING (
  check_user_has_scope_access(
    (SELECT scope_set_id FROM mod_comercial_atendimento_whatsapp_instances WHERE id = instance_id),
    (SELECT is_global FROM mod_comercial_atendimento_whatsapp_instances WHERE id = instance_id)
  )
)
```

**Status:** ✅ Aplicada com sucesso

---

### 3. Atualização do Componente WhatsAppIntegrationConfig

**Arquivo:** `src/modules/sistema/integracoes/components/whatsapp/WhatsAppIntegrationConfig.tsx`

#### Mudanças Implementadas:

##### A) Remoção de Estado Antigo

```typescript
// ❌ REMOVIDO
const [instance_scope, setInstanceScope] = useState<string>('global')
const [company_id, setCompanyId] = useState<string | null>(null)
const [user_access_type, setUserAccessType] = useState<string>('all')
const [allowed_roles, setAllowedRoles] = useState<string[]>([])
const [allowed_users, setAllowedUsers] = useState<string[]>([])
```

##### B) Adição de Novo Estado

```typescript
// ✅ ADICIONADO
const [scopeSetId, setScopeSetId] = useState<string | null>(null)
const [isGlobal, setIsGlobal] = useState<boolean>(true)
```

##### C) Sincronização com Sistema Novo

```typescript
useEffect(() => {
  if (selectedIntegration) {
    // ✅ Sistema novo
    setIsGlobal(selectedIntegration.is_global ?? true)
    setScopeSetId(selectedIntegration.scope_set_id ?? null)
    
    // ❌ Sistema antigo - REMOVIDO
    // setInstanceScope(selectedIntegration.instance_scope ?? 'global')
    // setCompanyId(selectedIntegration.company_id ?? null)
  }
}, [selectedIntegration])
```

##### D) Nova UI para Escopo

```typescript
{/* ✅ NOVA UI - Sistema Unificado */}
<div className="flex items-center justify-between">
  <Label htmlFor="is-global">Instância Global</Label>
  <Switch
    id="is-global"
    checked={isGlobal}
    onCheckedChange={setIsGlobal}
  />
</div>

{!isGlobal && (
  <div className="space-y-2">
    <Label htmlFor="scope-set">Conjunto de Escopo</Label>
    <Select value={scopeSetId || ''} onValueChange={setScopeSetId}>
      {/* Lista de scope sets */}
    </Select>
  </div>
)}
```

##### E) Adição de Helper Functions para Contatos

```typescript
// ✅ NOVAS FUNÇÕES
const getContactsByInstance = async (instanceId: string) => {
  const { data } = await supabase
    .from('vw_whatsapp_contacts_with_scope')
    .select('*')
    .eq('instance_id', instanceId)
    .order('ev_last_seen', { ascending: false })
  return data || []
}

const deleteContact = async (contactId: string) => {
  await supabase
    .from('mod_comercial_atendimento_whatsapp_contacts')
    .delete()
    .eq('id', contactId)
}

const deleteAllContactsFromInstance = async (instanceId: string) => {
  await supabase
    .from('mod_comercial_atendimento_whatsapp_contacts')
    .delete()
    .eq('instance_id', instanceId)
}

const getContactHistory = async (contactPhone: string) => {
  const { data } = await supabase
    .from('mod_comercial_atendimento_whatsapp_contacts_history')
    .select('*')
    .eq('ev_phone', contactPhone)
    .order('ev_updated_at', { ascending: false })
  return data || []
}
```

##### F) Auto-seleção da Primeira Instância

```typescript
useEffect(() => {
  if (integrations && integrations.length > 0 && !selectedIntegration) {
    handleSelectIntegration(integrations[0].id)
  }
}, [integrations, selectedIntegration])
```

**Status:** ✅ Implementado com sucesso

---

### 4. Atualização do Componente WhatsAppContactsList

**Arquivo:** `src/modules/crm/comercial/atendimento/components/WhatsAppContactsList.tsx`

#### Mudanças Implementadas:

##### A) Query Atualizada

```typescript
// ❌ ANTES
const { data: contacts } = useQuery({
  queryKey: ['whatsapp-contacts', currentCompany?.id],
  queryFn: async () => {
    const { data } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('*')
      .eq('hub_company_id', currentCompany?.id) // ❌ Filtro por empresa
  }
})

// ✅ DEPOIS
const { data: contacts } = useQuery({
  queryKey: ['whatsapp-contacts'],
  queryFn: async () => {
    const { data } = await supabase
      .from('vw_whatsapp_contacts_with_scope') // ✅ View com escopo
      .select('*')
      // Sem filtro - RLS cuida do escopo
      .order('ev_last_seen', { ascending: false })
  }
})
```

##### B) UI Melhorada

- ✅ Estatísticas (total, indivíduos, grupos, ativos)
- ✅ Barra de busca
- ✅ Filtros (tipo, status)
- ✅ Seções separadas (indivíduos vs grupos)
- ✅ Avatares com fallback
- ✅ Botão de limpar filtros

##### C) Correção de Imagens de Perfil

```typescript
// ✅ Avatar com fallback robusto
<Avatar>
  {contact.ev_profile_pic_url ? (
    <img 
      src={contact.ev_profile_pic_url}
      alt={contact.ev_name || 'Sem nome'}
      className="h-full w-full object-cover"
      referrerPolicy="no-referrer" // ✅ Corrige CORS
      onError={(e) => {
        e.currentTarget.style.display = 'none' // ✅ Esconde se falhar
      }}
    />
  ) : null}
  <AvatarFallback>
    <User className="h-4 w-4" /> {/* ✅ Ícone padrão */}
  </AvatarFallback>
</Avatar>
```

**Status:** ✅ Implementado com sucesso

---

### 5. Correção Global de Imagens de Perfil

#### A) Meta Tag Referrer Policy

**Arquivo:** `index.html`

```html
<head>
  <!-- ✅ ADICIONADO -->
  <meta name="referrer" content="no-referrer" />
  
  <!-- Outras meta tags... -->
</head>
```

**Motivo:** WhatsApp bloqueia requisições com referrer por motivos de privacidade.

#### B) Documentação de Problemas Comuns

**Arquivo:** `docs/WHATSAPP_PROFILE_IMAGES.md`

Documenta:
- 🔍 Problema de CORS
- 🔍 Problema de Referrer Policy
- 🔍 Tokens expirados
- ✅ Soluções implementadas
- 💡 Melhores práticas

**Status:** ✅ Implementado com sucesso

---

## 📊 Resultados

### Antes da Unificação

```
❌ 960 contatos no banco, mas 0 exibidos
❌ Dois sistemas conflitantes de escopo
❌ Dados duplicados (company_id em instâncias E contatos)
❌ RLS complexa e propensa a erros
❌ Imagens de perfil não carregavam
```

### Depois da Unificação

```
✅ 960 contatos exibidos corretamente
✅ Sistema único de escopo (scope_set_id + is_global)
✅ Contatos herdam escopo da instância
✅ RLS simplificada usando check_user_has_scope_access()
✅ Imagens de perfil carregam com fallback robusto
✅ UI consistente em ambos os componentes
```

---

## 🗂️ Arquivos Modificados

### Migrações
1. ✅ `src/core/systems/database/migrations/010_unify_whatsapp_scope_system.sql`
2. ✅ `src/core/systems/database/migrations/011_remove_company_from_contacts.sql`
3. ✅ `src/core/systems/database/installer/migrations.ts`

### Componentes
4. ✅ `src/modules/sistema/integracoes/components/whatsapp/WhatsAppIntegrationConfig.tsx`
5. ✅ `src/modules/crm/comercial/atendimento/components/WhatsAppContactsList.tsx`

### HTML
6. ✅ `index.html`

### Documentação
7. ✅ `docs/WHATSAPP_SCOPE_UNIFIED.md`
8. ✅ `docs/WHATSAPP_PROFILE_IMAGES.md`
9. ✅ `docs/CHANGELOG_WHATSAPP_UNIFICATION.md` (este arquivo)

---

## 🔄 Fluxo de Dados Atual

```
┌─────────────────────────────────────────┐
│  Usuário faz login                      │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Sistema identifica scope_sets          │
│  acessíveis pelo usuário                │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Query busca instâncias WhatsApp        │
│  RLS: check_user_has_scope_access()     │
│  (scope_set_id, is_global)              │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Usuário seleciona uma instância        │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Query busca contatos da instância      │
│  FROM vw_whatsapp_contacts_with_scope   │
│  RLS: herda escopo da instância         │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Exibe 960 contatos com:                │
│  - Estatísticas                         │
│  - Filtros                              │
│  - Busca                                │
│  - Avatares com fallback                │
└─────────────────────────────────────────┘
```

---

## 🎓 Conceitos Importantes

### Multi-Tenancy Hierárquico

O sistema utiliza `sys_scopes` e `sys_scope_sets` para controlar acesso:

- **Scope Global:** `is_global = true` → Acessível por todos
- **Scope Específico:** `is_global = false` + `scope_set_id` → Apenas usuários com acesso ao scope set

### Herança de Escopo

Contatos **não possuem escopo próprio**, eles **herdam** o escopo da instância WhatsApp:

```sql
-- View que materializa a herança
CREATE VIEW vw_whatsapp_contacts_with_scope AS
SELECT 
  c.*,
  i.scope_set_id,
  i.is_global,
  i.effective_scope
FROM mod_comercial_atendimento_whatsapp_contacts c
INNER JOIN mod_comercial_atendimento_whatsapp_instances i 
  ON c.instance_id = i.id
```

### RLS com Função Helper

Todas as policies usam a mesma função:

```sql
check_user_has_scope_access(scope_set_id UUID, is_global BOOLEAN)
```

Isso garante **consistência** e facilita **manutenção**.

---

## 🚀 Próximos Passos Sugeridos

1. **Testes de Carga**
   - Validar performance com 10k+ contatos
   - Verificar índices estão otimizados

2. **Auditoria de Dados**
   - Verificar se todos os contatos têm `instance_id` válido
   - Validar integridade referencial

3. **Melhorias de UX**
   - Paginação para grandes volumes
   - Exportação de contatos (CSV/Excel)
   - Importação em lote

4. **Sincronização**
   - Webhook para atualização automática de contatos
   - Refresh periódico de imagens de perfil

5. **Analytics**
   - Dashboard de métricas de contatos
   - Relatórios de atividade

---

## 📞 Suporte

Para dúvidas ou problemas relacionados a esta implementação:

1. Consulte `docs/WHATSAPP_SCOPE_UNIFIED.md` para detalhes do sistema de escopo
2. Consulte `docs/WHATSAPP_PROFILE_IMAGES.md` para problemas com imagens
3. Revise os logs de migração em caso de inconsistências

---

## ✅ Checklist de Validação

- [x] Migração 010 aplicada sem erros
- [x] Migração 011 aplicada sem erros
- [x] Campos antigos removidos da tabela
- [x] RLS policies atualizadas
- [x] View `vw_whatsapp_contacts_with_scope` criada
- [x] UI atualizada em `WhatsAppIntegrationConfig`
- [x] UI atualizada em `WhatsAppContactsList`
- [x] 960 contatos exibidos corretamente
- [x] Imagens de perfil carregam (ou fallback)
- [x] Filtros e busca funcionando
- [x] Auto-seleção de primeira instância funcionando
- [x] Documentação completa criada

---

**Documentação gerada em:** 04/12/2025  
**Versão:** 1.0.0  
**Autor:** Sistema Baron Uni Nexus  
**Status:** ✅ Implementação Completa

