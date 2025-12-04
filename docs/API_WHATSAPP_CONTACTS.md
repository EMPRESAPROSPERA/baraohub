# API de Contatos WhatsApp

## 📋 Visão Geral

Esta documentação descreve como trabalhar com contatos WhatsApp no Baron Uni Nexus após a unificação do sistema de multi-tenancy.

---

## 🗄️ Estrutura de Dados

### Tabela: `mod_comercial_atendimento_whatsapp_contacts`

```sql
CREATE TABLE mod_comercial_atendimento_whatsapp_contacts (
  -- Identificação
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  instance_id UUID NOT NULL REFERENCES mod_comercial_atendimento_whatsapp_instances(id),
  
  -- Dados do Contato
  ev_phone VARCHAR(50) NOT NULL UNIQUE,
  ev_name VARCHAR(255),
  ev_profile_pic_url TEXT,
  ev_is_group BOOLEAN DEFAULT false,
  ev_status VARCHAR(20) DEFAULT 'active',
  
  -- Timestamps
  ev_last_seen TIMESTAMP WITH TIME ZONE,
  ev_created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ev_updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  -- Metadados
  metadata JSONB DEFAULT '{}'::jsonb
)
```

**Campos Removidos na Unificação:**
- ❌ `company_id` - Removido (redundante)
- ❌ `hub_company_id` - Removido (redundante)

**Motivo:** O escopo é herdado da instância WhatsApp.

---

### View: `vw_whatsapp_contacts_with_scope`

```sql
CREATE VIEW vw_whatsapp_contacts_with_scope AS
SELECT 
  -- Dados do contato
  c.id,
  c.instance_id,
  c.ev_phone,
  c.ev_name,
  c.ev_profile_pic_url,
  c.ev_is_group,
  c.ev_status,
  c.ev_last_seen,
  c.ev_created_at,
  c.ev_updated_at,
  c.metadata,
  
  -- Dados de escopo herdados da instância
  i.scope_set_id,
  i.is_global,
  i.effective_scope,
  
  -- Dados da instância
  i.ev_name AS instance_name,
  i.ev_status AS instance_status
FROM mod_comercial_atendimento_whatsapp_contacts c
INNER JOIN mod_comercial_atendimento_whatsapp_instances i 
  ON c.instance_id = i.id
```

**⚠️ IMPORTANTE:** Use sempre esta view para queries de contatos. Ela já inclui a lógica de escopo e RLS.

---

## 🔒 Row Level Security (RLS)

### Políticas Aplicadas

#### SELECT Policy

```sql
CREATE POLICY "whatsapp_contacts_select_policy" 
ON mod_comercial_atendimento_whatsapp_contacts 
FOR SELECT 
USING (
  check_user_has_scope_access(
    (SELECT scope_set_id 
     FROM mod_comercial_atendimento_whatsapp_instances 
     WHERE id = instance_id),
    (SELECT is_global 
     FROM mod_comercial_atendimento_whatsapp_instances 
     WHERE id = instance_id)
  )
)
```

#### INSERT Policy

```sql
CREATE POLICY "whatsapp_contacts_insert_policy" 
ON mod_comercial_atendimento_whatsapp_contacts 
FOR INSERT 
WITH CHECK (
  check_user_has_scope_access(
    (SELECT scope_set_id 
     FROM mod_comercial_atendimento_whatsapp_instances 
     WHERE id = instance_id),
    (SELECT is_global 
     FROM mod_comercial_atendimento_whatsapp_instances 
     WHERE id = instance_id)
  )
)
```

#### UPDATE e DELETE Policies

Seguem a mesma lógica, verificando o escopo da instância.

---

## 📡 Queries Recomendadas

### 1. Buscar Todos os Contatos Acessíveis

```typescript
const { data: contacts, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')
  .order('ev_last_seen', { ascending: false })

// RLS automaticamente filtra por escopo
```

### 2. Buscar Contatos de uma Instância Específica

```typescript
const { data: contacts, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')
  .eq('instance_id', instanceId)
  .order('ev_last_seen', { ascending: false })
```

### 3. Buscar Apenas Indivíduos

```typescript
const { data: individuals, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')
  .eq('ev_is_group', false)
  .order('ev_name')
```

### 4. Buscar Apenas Grupos

```typescript
const { data: groups, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')
  .eq('ev_is_group', true)
  .order('ev_name')
```

### 5. Buscar com Filtro de Nome/Telefone

```typescript
const { data: contacts, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')
  .or(`ev_name.ilike.%${searchTerm}%,ev_phone.ilike.%${searchTerm}%`)
  .order('ev_last_seen', { ascending: false })
```

### 6. Buscar Contatos Ativos

```typescript
const { data: activeContacts, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')
  .eq('ev_status', 'active')
  .order('ev_last_seen', { ascending: false })
```

### 7. Estatísticas de Contatos

```typescript
const { count: totalContacts } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*', { count: 'exact', head: true })

const { count: totalIndividuals } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*', { count: 'exact', head: true })
  .eq('ev_is_group', false)

const { count: totalGroups } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*', { count: 'exact', head: true })
  .eq('ev_is_group', true)

const { count: totalActive } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*', { count: 'exact', head: true })
  .eq('ev_status', 'active')
```

---

## ✍️ Operações de Escrita

### Inserir Novo Contato

```typescript
const { data: newContact, error } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .insert({
    instance_id: instanceId,        // ✅ OBRIGATÓRIO
    ev_phone: '5511999999999',
    ev_name: 'João Silva',
    ev_profile_pic_url: 'https://...',
    ev_is_group: false,
    ev_status: 'active',
    ev_last_seen: new Date().toISOString(),
    metadata: {
      custom_field: 'value'
    }
  })
  .select()
  .single()
```

**⚠️ IMPORTANTE:**
- `instance_id` é **obrigatório**
- Não adicione `company_id` ou `hub_company_id` (foram removidos)
- O escopo será herdado da instância

### Atualizar Contato

```typescript
const { data: updatedContact, error } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .update({
    ev_name: 'João Silva Jr.',
    ev_profile_pic_url: 'https://new-url...',
    ev_last_seen: new Date().toISOString(),
    ev_updated_at: new Date().toISOString()
  })
  .eq('id', contactId)
  .select()
  .single()
```

### Deletar Contato

```typescript
const { error } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .delete()
  .eq('id', contactId)
```

### Deletar Todos os Contatos de uma Instância

```typescript
const { error } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .delete()
  .eq('instance_id', instanceId)
```

---

## 🔄 Real-Time Subscriptions

### Escutar Mudanças em Contatos

```typescript
const channel = supabase
  .channel('whatsapp-contacts-changes')
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'mod_comercial_atendimento_whatsapp_contacts'
    },
    (payload) => {
      console.log('Mudança detectada:', payload)
      // Atualizar UI
    }
  )
  .subscribe()

// Cleanup
return () => {
  supabase.removeChannel(channel)
}
```

### Escutar Contatos de uma Instância Específica

```typescript
const channel = supabase
  .channel(`whatsapp-contacts-${instanceId}`)
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'mod_comercial_atendimento_whatsapp_contacts',
      filter: `instance_id=eq.${instanceId}`
    },
    (payload) => {
      console.log('Mudança em contato da instância:', payload)
      // Atualizar UI
    }
  )
  .subscribe()
```

---

## 🖼️ Trabalhando com Imagens de Perfil

### Problema Comum: CORS e Referrer Policy

WhatsApp bloqueia requisições com referrer por motivos de privacidade.

### Solução Implementada

#### 1. Meta Tag Global (index.html)

```html
<meta name="referrer" content="no-referrer" />
```

#### 2. Atributo referrerPolicy em img tags

```tsx
<img 
  src={contact.ev_profile_pic_url}
  alt={contact.ev_name || 'Sem nome'}
  referrerPolicy="no-referrer"
  onError={(e) => {
    // Fallback se imagem falhar
    e.currentTarget.style.display = 'none'
  }}
/>
```

#### 3. Avatar com Fallback Robusto

```tsx
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { User } from 'lucide-react'

<Avatar>
  {contact.ev_profile_pic_url ? (
    <img 
      src={contact.ev_profile_pic_url}
      alt={contact.ev_name || 'Sem nome'}
      className="h-full w-full object-cover"
      referrerPolicy="no-referrer"
      onError={(e) => {
        e.currentTarget.style.display = 'none'
      }}
    />
  ) : null}
  <AvatarFallback>
    <User className="h-4 w-4" />
  </AvatarFallback>
</Avatar>
```

### Estratégia de Fallback

1. **Tenta carregar** a imagem com `referrerPolicy="no-referrer"`
2. **Se falhar** (CORS, 404, token expirado), esconde a imagem
3. **Exibe fallback** com ícone padrão (`AvatarFallback`)

---

## 📊 Exemplo Completo: Hook Customizado

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function useWhatsAppContacts(instanceId?: string) {
  const queryClient = useQueryClient()

  // Query para buscar contatos
  const {
    data: contacts,
    isLoading,
    error
  } = useQuery({
    queryKey: ['whatsapp-contacts', instanceId],
    queryFn: async () => {
      let query = supabase
        .from('vw_whatsapp_contacts_with_scope')
        .select('*')
        .order('ev_last_seen', { ascending: false })

      if (instanceId) {
        query = query.eq('instance_id', instanceId)
      }

      const { data, error } = await query
      if (error) throw error
      return data
    }
  })

  // Mutation para deletar contato
  const deleteContactMutation = useMutation({
    mutationFn: async (contactId: string) => {
      const { error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_contacts')
        .delete()
        .eq('id', contactId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-contacts'] })
    }
  })

  // Mutation para atualizar contato
  const updateContactMutation = useMutation({
    mutationFn: async ({ 
      contactId, 
      updates 
    }: { 
      contactId: string
      updates: Partial<WhatsAppContact> 
    }) => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_contacts')
        .update(updates)
        .eq('id', contactId)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-contacts'] })
    }
  })

  // Estatísticas
  const stats = {
    total: contacts?.length || 0,
    individuals: contacts?.filter(c => !c.ev_is_group).length || 0,
    groups: contacts?.filter(c => c.ev_is_group).length || 0,
    active: contacts?.filter(c => c.ev_status === 'active').length || 0
  }

  return {
    contacts,
    isLoading,
    error,
    stats,
    deleteContact: deleteContactMutation.mutate,
    updateContact: updateContactMutation.mutate
  }
}
```

### Uso do Hook

```tsx
function ContactsPage() {
  const { contacts, isLoading, stats, deleteContact } = useWhatsAppContacts()

  if (isLoading) return <div>Carregando...</div>

  return (
    <div>
      <div>Total: {stats.total}</div>
      <div>Indivíduos: {stats.individuals}</div>
      <div>Grupos: {stats.groups}</div>
      
      {contacts?.map(contact => (
        <div key={contact.id}>
          <span>{contact.ev_name || contact.ev_phone}</span>
          <button onClick={() => deleteContact(contact.id)}>
            Deletar
          </button>
        </div>
      ))}
    </div>
  )
}
```

---

## 🚨 Erros Comuns e Soluções

### Erro 1: "new row violates row-level security policy"

**Causa:** Tentando inserir contato em instância sem acesso.

**Solução:**
```typescript
// Verificar se tem acesso à instância antes de inserir
const { data: instance } = await supabase
  .from('mod_comercial_atendimento_whatsapp_instances')
  .select('id')
  .eq('id', instanceId)
  .single()

if (!instance) {
  throw new Error('Sem acesso a esta instância')
}

// Agora pode inserir
```

### Erro 2: "null value in column instance_id violates not-null constraint"

**Causa:** Tentando inserir contato sem `instance_id`.

**Solução:**
```typescript
// ✅ SEMPRE fornecer instance_id
const { data } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .insert({
    instance_id: instanceId, // ✅ OBRIGATÓRIO
    ev_phone: '5511999999999',
    // ... outros campos
  })
```

### Erro 3: Contatos não aparecem na query

**Causa:** RLS está filtrando por escopo.

**Solução:**
```typescript
// ✅ Use a view, não a tabela direta
const { data } = await supabase
  .from('vw_whatsapp_contacts_with_scope') // ✅ View
  .select('*')

// ❌ NÃO use direto
// .from('mod_comercial_atendimento_whatsapp_contacts')
```

### Erro 4: Imagens não carregam

**Causa:** CORS / Referrer Policy

**Solução:** Consulte `docs/WHATSAPP_PROFILE_IMAGES.md`

---

## 🔗 Relacionamentos

### Contato → Instância

```typescript
const { data: contactWithInstance } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select(`
    *,
    instance:mod_comercial_atendimento_whatsapp_instances(
      id,
      ev_name,
      ev_status,
      is_global,
      scope_set_id
    )
  `)
  .eq('id', contactId)
  .single()
```

### Contato → Histórico

```typescript
const { data: history } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts_history')
  .select('*')
  .eq('ev_phone', contact.ev_phone)
  .order('ev_updated_at', { ascending: false })
```

---

## 📚 Referências

- [Documentação de Escopo Unificado](./WHATSAPP_SCOPE_UNIFIED.md)
- [Problemas com Imagens](./WHATSAPP_PROFILE_IMAGES.md)
- [Changelog da Unificação](./CHANGELOG_WHATSAPP_UNIFICATION.md)
- [Supabase RLS](https://supabase.com/docs/guides/auth/row-level-security)

---

**Última atualização:** 04/12/2025  
**Versão:** 1.0.0

