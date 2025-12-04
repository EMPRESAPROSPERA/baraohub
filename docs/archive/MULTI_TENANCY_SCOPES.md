# 🌐 Multi-Tenancy com Scopes Flexíveis

## 📋 Visão Geral

Sistema de multi-tenancy que permite recursos serem:
- **Globais** → Visíveis para todas as empresas
- **Por Empresa** → Visíveis apenas para empresa específica
- **Por Grupo** → Visíveis para grupo de empresas (ex: A + C)
- **Por Unidade** → Visíveis para unidade de negócio específica
- **Híbrido** → Combinação customizada

---

## 🏗️ Arquitetura

### **Tabelas Core Hub**

```
core_hub_org_groups              → Grupos organizacionais
core_hub_companies               → Empresas do grupo
core_hub_business_units          → Unidades de negócio
core_hub_scope_sets              → Conjuntos de escopo customizados
core_hub_scope_set_members       → Quais empresas/grupos estão no scope
core_hub_module_resource_scopes  → Controle de escopo por recurso
```

### **Hierarquia**

```
Grupo Organizacional (Barão Hub)
  └─ Empresa A (Barão Madeiras)
      ├─ Unidade 1 (Filial SP)
      └─ Unidade 2 (Filial RJ)
  └─ Empresa B (Barão Móveis)
  └─ Empresa C (Barão Consórcios)

Scope Set "Madeiras + Consórcios"
  └─ Empresa A
  └─ Empresa C
```

---

## 📊 Campos Obrigatórios

Toda tabela **principal** de módulo DEVE ter:

```sql
-- Campos de escopo
scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
is_global BOOLEAN DEFAULT true,
effective_scope hub_tenant_scope DEFAULT 'global'

-- Índices
CREATE INDEX idx_[tabela]_scope ON [tabela](scope_set_id) 
  WHERE scope_set_id IS NOT NULL;
```

### **Tipos de Escopo (Enum)**

```sql
hub_tenant_scope: 'global' | 'per_company' | 'per_unit' | 'hybrid'
```

---

## 💻 Implementação no Código

### **1. Hook useScopes**

```typescript
import { useScopes, useScopeOptions } from '@/hooks/useScopes';

function MyComponent() {
  const { scopeSets, isLoading } = useScopes();
  const { options } = useScopeOptions();
  
  // scopeSets = array completo com members
  // options = [{ value: 'global', label: '🌐 Global' }, ...]
}
```

### **2. Componente ScopeSelector**

```typescript
import { ScopeSelector } from '@/components/common/ScopeSelector';

function FunnelForm() {
  const [scopeId, setScopeId] = useState<string | null>(null);
  const [isGlobal, setIsGlobal] = useState(true);

  const handleScopeChange = (newScopeId: string | null, newIsGlobal: boolean) => {
    setScopeId(newScopeId);
    setIsGlobal(newIsGlobal);
  };

  return (
    <form>
      {/* Outros campos */}
      
      <ScopeSelector
        value={scopeId}
        onChange={handleScopeChange}
        label="Visibilidade do Funil"
        description="Define quais empresas podem usar este funil"
        required
      />
      
      <button onClick={() => createFunnel({
        name,
        description,
        scope_set_id: scopeId,
        is_global: isGlobal,
        effective_scope: isGlobal ? 'global' : 'per_company'
      })}>
        Criar Funil
      </button>
    </form>
  );
}
```

### **3. Atualizar Mutations**

```typescript
// Antes
const createFunnel = useMutation({
  mutationFn: async (data: { name: string }) => {
    return await supabase
      .from('mod_comercial_crm_funnels')
      .insert({ name: data.name });
  }
});

// Depois (com escopo)
const createFunnel = useMutation({
  mutationFn: async (data: { 
    name: string;
    scope_set_id: string | null;
    is_global: boolean;
    effective_scope: string;
  }) => {
    return await supabase
      .from('mod_comercial_crm_funnels')
      .insert({
        name: data.name,
        scope_set_id: data.scope_set_id,
        is_global: data.is_global,
        effective_scope: data.effective_scope
      });
  }
});
```

---

## 🎯 Casos de Uso

### **Caso 1: Funil Global** (padrão)

**Cenário:** Funil de vendas usado por todas as empresas do grupo

```typescript
createFunnel({
  name: 'Consórcio Corporativo',
  scope_set_id: null,
  is_global: true,
  effective_scope: 'global'
});
```

**Resultado:**
- ✅ Visível para Barão Madeiras
- ✅ Visível para Barão Móveis
- ✅ Visível para Barão Consórcios
- ✅ Todos usuários podem usar

### **Caso 2: Instância WhatsApp por Empresa**

**Cenário:** Cada empresa tem sua própria instância WhatsApp

```typescript
// Criar scope set para Empresa A
const scopeSetA = await createScopeSet({
  name: 'Apenas Barão Madeiras',
  scope_kind: 'company',
  org_group_id: groupId,
  members: [{ company_id: empresaAId }]
});

// Criar instância
createInstance({
  name: 'WhatsApp Madeiras',
  scope_set_id: scopeSetA.id,
  is_global: false,
  effective_scope: 'per_company'
});
```

**Resultado:**
- ✅ Visível para usuários da Empresa A
- ❌ NÃO visível para Empresa B ou C

### **Caso 3: Grupo de Empresas (A + C)**

**Cenário:** Madeiras e Consórcios compartilham recursos, mas Móveis não

```typescript
// Criar scope set misto
const scopeSetMisto = await createScopeSet({
  name: 'Madeiras + Consórcios',
  scope_kind: 'mixed',
  org_group_id: groupId,
  members: [
    { company_id: empresaAId },  // Madeiras
    { company_id: empresaCId }   // Consórcios
  ]
});

// Criar campanha de disparo
createCampaign({
  title: 'Black Friday Madeiras/Consórcios',
  scope_set_id: scopeSetMisto.id,
  is_global: false,
  effective_scope: 'hybrid'
});
```

**Resultado:**
- ✅ Visível para usuários da Empresa A (Madeiras)
- ❌ NÃO visível para Empresa B (Móveis)
- ✅ Visível para usuários da Empresa C (Consórcios)

---

## 🔒 Segurança (RLS)

### **Validação Automática**

Todas as queries são automaticamente filtradas por RLS:

```typescript
// Frontend: buscar funnels
const funnels = await supabase
  .from('mod_comercial_crm_funnels')
  .select('*');

// Backend (RLS Policy):
// Só retorna funnels onde:
//   - is_global = true
//   - OU scope_set_id inclui a empresa do usuário
//   - OU usuário é superadmin
```

### **Function Helper**

```sql
check_user_has_scope_access(scope_set_id, is_global)
```

Retorna `true` se:
1. Recurso é global (`is_global = true`)
2. Usuário é superadmin
3. Empresa do usuário está no `scope_set_id`

---

## 🔄 Migração de Dados Existentes

Todos recursos existentes foram migrados para **GLOBAL** (padrão seguro):

```sql
-- Migration 010
UPDATE mod_comercial_crm_funnels 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL;
```

**Motivo:** Não quebra funcionalidade atual. Admins podem restringir depois.

---

## 📝 Como Criar Scope Sets

### **Via SQL**

```sql
-- 1. Criar scope set
INSERT INTO core_hub_scope_sets (
  name,
  code,
  description,
  scope_kind,
  org_group_id
) VALUES (
  'Madeiras + Consórcios',
  'madeiras-consorcios',
  'Recursos compartilhados entre Madeiras e Consórcios',
  'mixed',
  'grupo-barao-id'
) RETURNING id;

-- 2. Adicionar membros
INSERT INTO core_hub_scope_set_members (
  scope_set_id,
  company_id
) VALUES
  ('scope-id', 'empresa-a-id'),
  ('scope-id', 'empresa-c-id');
```

### **Via Frontend** (futuro)

```typescript
const { createScopeSet } = useScopes();

await createScopeSet({
  name: 'Madeiras + Consórcios',
  scope_kind: 'mixed',
  org_group_id: currentGroupId,
  members: [
    { company_id: empresaAId },
    { company_id: empresaCId }
  ]
});
```

---

## 🎨 Interface do Usuário

### **Selector no Form**

![ScopeSelector UI](https://via.placeholder.com/800x200?text=ScopeSelector)

```
┌────────────────────────────────────────────┐
│ Escopo de Visibilidade              [Badge]│
├────────────────────────────────────────────┤
│ Define quais empresas podem visualizar    │
│                                             │
│ ┌─────────────────────────────────────────┐│
│ │ 🌐 Global (Todas as Empresas)      ▼   ││
│ ├─────────────────────────────────────────┤│
│ │ 🏢 Apenas Barão Madeiras                ││
│ │ 🏢 Apenas Barão Móveis                  ││
│ │ 🏢 Madeiras + Consórcios                ││
│ └─────────────────────────────────────────┘│
└────────────────────────────────────────────┘
```

### **Badge de Status**

```tsx
<ScopeBadge 
  isGlobal={funnel.is_global} 
  scopeName={funnel.scope_set?.name} 
/>

// Renderiza: 🌐 Global   ou   🏢 Madeiras + Consórcios
```

---

## ✅ Checklist de Implementação

Para adicionar scopes em um módulo:

- [ ] Adicionar campos nas tabelas (scope_set_id, is_global, effective_scope)
- [ ] Criar índices em scope_set_id
- [ ] Atualizar RLS policies com `check_user_has_scope_access()`
- [ ] Adicionar ScopeSelector nos forms de criação
- [ ] Atualizar hooks de criação para incluir campos de escopo
- [ ] Testar com diferentes scopes
- [ ] Validar RLS (users só veem recursos do seu escopo)
- [ ] Documentar no módulo

---

## 🚀 Exemplo Completo: CRM Funnel

### **1. Migration (já criada)**

```sql
-- 008_add_scopes_to_modules.sql
ALTER TABLE mod_comercial_crm_funnels 
  ADD COLUMN scope_set_id UUID REFERENCES core_hub_scope_sets(id),
  ADD COLUMN is_global BOOLEAN DEFAULT true,
  ADD COLUMN effective_scope hub_tenant_scope DEFAULT 'global';
```

### **2. RLS Policy (já criada)**

```sql
-- 006_crm_rls_with_scopes.sql
CREATE POLICY "Users view accessible funnels" 
ON mod_comercial_crm_funnels
FOR SELECT
USING (
  check_user_has_scope_access(scope_set_id, is_global)
  OR auth.uid() = user_id
  OR is_admin()
);
```

### **3. Hook de Criação (atualizar)**

```typescript
// src/modules/comercial/crm/hooks/useFunnels.ts

export const useCreateFunnel = () => {
  return useMutation({
    mutationFn: async (funnel: {
      name: string;
      description?: string;
      type: string;
      color: string;
      scope_set_id: string | null;  // ✅ Novo
      is_global: boolean;            // ✅ Novo
      effective_scope: string;       // ✅ Novo
    }) => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')  // ✅ Nome atualizado
        .insert({
          name: funnel.name,
          description: funnel.description,
          type: funnel.type,
          color: funnel.color,
          scope_set_id: funnel.scope_set_id,      // ✅ Novo
          is_global: funnel.is_global,            // ✅ Novo
          effective_scope: funnel.effective_scope, // ✅ Novo
          user_id: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  });
};
```

### **4. Componente/Dialog (exemplo)**

```typescript
// Exemplo de uso em um Dialog/Modal

import { useState } from 'react';
import { ScopeSelector } from '@/components/common/ScopeSelector';
import { useCreateFunnel } from '@/modules/comercial/crm/hooks/useFunnels';

function CreateFunnelDialog() {
  const [name, setName] = useState('');
  const [scopeId, setScopeId] = useState<string | null>(null);
  const [isGlobal, setIsGlobal] = useState(true);
  
  const { mutate: createFunnel } = useCreateFunnel();

  const handleSubmit = () => {
    createFunnel({
      name,
      type: 'corporate',
      color: '#A48CF0',
      scope_set_id: scopeId,
      is_global: isGlobal,
      effective_scope: isGlobal ? 'global' : 'per_company'
    });
  };

  return (
    <Dialog>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Criar Novo Funil</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label>Nome do Funil</Label>
            <Input 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
          </div>
          
          {/* ✅ Selector de Escopo */}
          <ScopeSelector
            value={scopeId}
            onChange={(newScopeId, newIsGlobal) => {
              setScopeId(newScopeId);
              setIsGlobal(newIsGlobal);
            }}
            label="Quem pode usar este funil?"
            description="Defina se será global ou restrito a empresas específicas"
            required
          />
        </div>
        
        <DialogFooter>
          <Button onClick={handleSubmit}>Criar Funil</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 🔐 RLS Policies - Padrão

### **SELECT Policy** (visualização)

```sql
CREATE POLICY "Users view accessible [recurso]" 
ON mod_[area]_[modulo]_[tabela]
FOR SELECT
USING (
  check_user_has_scope_access(scope_set_id, is_global)
  OR auth.uid() = user_id  -- Criador sempre vê
  OR is_admin()             -- Admin vê tudo
);
```

### **INSERT Policy** (criação)

```sql
CREATE POLICY "Users create [recurso] with scope" 
ON mod_[area]_[modulo]_[tabela]
FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  AND validate_scope_creation(scope_set_id, is_global)
);
```

### **UPDATE/DELETE Policy**

```sql
CREATE POLICY "Users update accessible [recurso]" 
ON mod_[area]_[modulo]_[tabela]
FOR UPDATE
USING (
  check_user_has_scope_access(scope_set_id, is_global)
  AND (auth.uid() = user_id OR is_admin())
);
```

---

## 📦 Módulos Implementados

### ✅ CRM (12 tabelas)
- `mod_comercial_crm_funnels` → Funis globais ou por empresa
- `mod_comercial_crm_companies` → Empresas clientes por scope
- `mod_comercial_crm_negocios` → Negócios seguem scope do funil
- Demais tabelas herdam escopo do pai

### ✅ Vendas (3 tabelas)
- `mod_comercial_vendas_imported_leads` → Leads por escopo
- `mod_comercial_vendas_tags` → Tags compartilhadas ou privadas
- `mod_comercial_vendas_sales_goals` → Metas por empresa/grupo

### ✅ Atendimento (14 tabelas)
- `mod_comercial_atendimento_whatsapp_instances` → Instâncias por empresa
- `mod_comercial_atendimento_chat_conversations` → Conversas herdam da instance
- Demais tabelas seguem hierarquia

### ✅ Disparo (2 tabelas)
- `mod_comercial_disparo_mass_campaigns` → Campanhas por escopo
- `mod_comercial_disparo_campaign_dispatches_history` → Herda da campaign

---

## 🎓 Melhores Práticas

### **1. Default = Global**

Sempre criar recursos como global inicialmente:
```typescript
const defaultScope = {
  scope_set_id: null,
  is_global: true,
  effective_scope: 'global'
};
```

### **2. Herança de Escopo**

Recursos filhos herdam escopo do pai automaticamente:
```sql
-- Trigger que copia scope do funnel para stages
CREATE TRIGGER sync_funnel_stage_scope
  BEFORE INSERT ON mod_comercial_crm_funnel_stages
  FOR EACH ROW
  EXECUTE FUNCTION sync_scope_from_parent();
```

### **3. Validação no Frontend**

Sempre validar antes de salvar:
```typescript
if (!isGlobal && !scopeId) {
  toast({
    title: 'Erro de Validação',
    description: 'Escopo restrito requer seleção de empresa/grupo',
    variant: 'destructive'
  });
  return;
}
```

### **4. Badge de Escopo**

Sempre mostrar badge visual do escopo:
```tsx
<div className="flex items-center space-x-2">
  <h3>{funnel.name}</h3>
  <ScopeBadge 
    isGlobal={funnel.is_global} 
    scopeName={funnel.scope_set?.name} 
  />
</div>
```

---

## 🛠️ Ferramentas de Administração

### **Visualizar Scopes de um Recurso**

```sql
SELECT 
  f.name as funnel_name,
  f.is_global,
  f.effective_scope,
  ss.name as scope_name,
  jsonb_agg(c.legal_name) as empresas
FROM mod_comercial_crm_funnels f
LEFT JOIN core_hub_scope_sets ss ON ss.id = f.scope_set_id
LEFT JOIN core_hub_scope_set_members ssm ON ssm.scope_set_id = ss.id
LEFT JOIN core_hub_companies c ON c.id = ssm.company_id
GROUP BY f.id, f.name, f.is_global, f.effective_scope, ss.name;
```

### **Listar Recursos Globais**

```sql
SELECT * FROM mod_comercial_crm_funnels 
WHERE is_global = true;
```

### **Listar Recursos Restritos**

```sql
SELECT 
  f.*,
  ss.name as scope_name,
  COUNT(ssm.company_id) as empresas_count
FROM mod_comercial_crm_funnels f
JOIN core_hub_scope_sets ss ON ss.id = f.scope_set_id
LEFT JOIN core_hub_scope_set_members ssm ON ssm.scope_set_id = ss.id
WHERE f.is_global = false
GROUP BY f.id, ss.name;
```

---

## 📚 Referências

- **Helper SQL:** `src/core/systems/database/migrations/009_scope_check_functions.sql`
- **Hook React:** `src/hooks/useScopes.ts`
- **Componente:** `src/components/common/ScopeSelector.tsx`
- **Migrations:** `src/core/systems/database/migrations/008-010_*.sql`
- **Infraestrutura:** `src/core/systems/database/migrations/007_hub_multi_tenancy.sql`

---

**Data:** 2025-10-28  
**Versão:** 2.0.0  
**Status:** ✅ Implementado em 31 tabelas (4 módulos)























