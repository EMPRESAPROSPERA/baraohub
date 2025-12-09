# Unificação de Contatos, Leads e Clientes

## Data de Implementação
09 de Dezembro de 2025

## Objetivo
Unificar todas as tabelas relacionadas a contatos, leads e clientes em uma única estrutura `mod_comercial_contacts`, pois são essencialmente a mesma entidade com status diferentes. O módulo `mod_comercial/_base` é responsável por gerenciar essa tabela.

## Estrutura Implementada

### Tabela Unificada: `mod_comercial_contacts`

A tabela `mod_comercial_contacts` substitui as seguintes tabelas:
- `mod_marketing_leads` - Leads de marketing
- `commercial_leads` - Leads comerciais
- `mod_comercial_crm_deals` - Deals do CRM
- `mod_comercial_clientes` - Clientes cadastrados
- `customers` - Tabela genérica de clientes (legado)

### Status Unificados

O sistema agora usa um conjunto unificado de status:

- **prospect** - Contato inicial (ex: lead novo)
- **lead** - Lead qualificado
- **qualified** - Qualificado para proposta
- **opportunity** - Oportunidade em negociação
- **proposal** - Proposta enviada
- **negotiation** - Em negociação
- **customer** - Cliente (ganho/converted)
- **lost** - Perdido
- **inactive** - Inativo

### Mapeamento de Status Antigos

**mod_marketing_leads:**
- `new` → `prospect`
- `contacted` → `lead`
- `qualified` → `qualified`
- `converted` → `customer`
- `lost` → `lost`

**mod_comercial_crm_deals:**
- `lead` → `lead`
- `qualified` → `qualified`
- `proposal` → `proposal`
- `negotiation` → `negotiation`
- `won` → `customer`
- `lost` → `lost`

**mod_comercial_clientes:**
- Todos → `customer` (já são clientes)

## Módulo Responsável

O módulo `src/modules/comercial/_base` é responsável por gerenciar a tabela unificada.

### Hooks Disponíveis

- `useContacts(filters?)` - Buscar contatos com filtros
- `useContact(contactId)` - Buscar um contato específico
- `useCreateContact()` - Criar novo contato
- `useUpdateContact()` - Atualizar contato
- `useDeleteContact()` - Deletar contato (soft delete)
- `useUpdateContactStatus()` - Atualizar status de contato
- `useBulkUpdateContactStatus()` - Atualizar status em lote
- `useContactSearch(filters)` - Busca avançada
- `useContactStats()` - Estatísticas de contatos

### Tipos TypeScript

Todos os tipos estão disponíveis em `src/modules/comercial/_base/types/Contact.ts`:

- `Contact` - Tipo principal do contato
- `CreateContactData` - Dados para criar contato
- `UpdateContactData` - Dados para atualizar contato
- `ContactFilters` - Filtros para busca
- `ContactStatus` - Status possíveis
- `ContactStats` - Estatísticas

## Migrações Aplicadas

### 1. `create_mod_comercial_contacts`
Cria a tabela unificada com todos os campos necessários, índices, RLS policies e triggers.

### 2. `migrate_contacts_data`
Migra dados das tabelas antigas para a nova tabela unificada:
- `mod_marketing_leads` → `mod_comercial_contacts`
- `mod_comercial_clientes` → `mod_comercial_contacts`

### 3. `create_contact_views`
Cria views de compatibilidade para manter código antigo funcionando:
- `vw_marketing_leads` - Compatível com mod_marketing_leads
- `vw_clientes` - Compatível com mod_comercial_clientes

## Componentes Atualizados

### LeadsList.tsx
- Agora usa `useContacts()` e `useContactStats()` do módulo base
- Suporta todos os status unificados
- Filtros atualizados para usar a nova estrutura

### CRMKanban.tsx
- Usa `useContacts()` com filtro de status relevantes para CRM
- Usa `useUpdateContactStatus()` para atualizar status
- Mapeia status unificados para stages do Kanban

### CustomerManager.tsx
- Usa `useContacts()` filtrando apenas status `customer`
- Usa `useUpdateContact()` para atualizar clientes
- Mantém compatibilidade com tipos antigos

## Hooks Deprecados (Mantidos para Compatibilidade)

Os seguintes hooks foram atualizados para usar a nova estrutura, mas mantêm compatibilidade:

- `useCreateLead()` - Agora usa `useCreateContact()` internamente
- `useImportLeads()` - Agora usa `useCreateContact()` internamente
- `useCommercialLeads()` - Agora usa `useContacts()` internamente
- `useUpdateLeadStage()` - Agora usa `useUpdateContactStatus()` internamente

**⚠️ IMPORTANTE:** Novos códigos devem usar os hooks do módulo `comercial/_base` diretamente.

## Como Usar

### Criar um Contato

```typescript
import { useCreateContact } from '@/modules/comercial/_base/hooks';

const createContact = useCreateContact();

await createContact.mutateAsync({
  name: 'João Silva',
  email: 'joao@email.com',
  phone: '(11) 99999-9999',
  status: 'prospect',
  source: 'whatsapp',
});
```

### Buscar Contatos

```typescript
import { useContacts } from '@/modules/comercial/_base/hooks';

const { data: contacts } = useContacts({
  status: 'lead',
  search: 'João',
});
```

### Atualizar Status

```typescript
import { useUpdateContactStatus } from '@/modules/comercial/_base/hooks';

const updateStatus = useUpdateContactStatus();

await updateStatus.mutateAsync({
  contactId: 'uuid-do-contato',
  status: 'customer',
});
```

## Próximos Passos

1. **Deprecar Tabelas Antigas**: Após validação completa, marcar tabelas antigas como deprecated
2. **Atualizar Documentação**: Atualizar todos os guias e documentações
3. **Treinar Equipe**: Treinar equipe no novo sistema unificado
4. **Monitorar Performance**: Monitorar performance das queries e ajustar índices se necessário

## Notas Importantes

- A migração preserva todos os dados históricos no campo `metadata`
- Views de compatibilidade garantem que código antigo continue funcionando
- RLS policies garantem isolamento multi-tenant
- Todos os timestamps são preservados

## Referências

- Plano original: `c:\Users\Gabriel Cazula\.cursor\plans\unificação_de_contatos_leads_e_clientes_758314ca.plan.md`
- Módulo base: `src/modules/comercial/_base/`
- Migrações: `supabase/migrations/20251209*_*.sql`

