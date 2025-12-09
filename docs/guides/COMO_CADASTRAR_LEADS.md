# 📋 Como Cadastrar Leads - Guia Completo

**Data:** 04 de Dezembro de 2025  
**Módulo:** Marketing / Comercial

---

## 📊 Tabela de Leads

### Tabela Principal: `mod_marketing_leads`

A tabela que armazena os leads comerciais é **`mod_marketing_leads`**.

**Localização no código:**
- Componente: `src/modules/plataforma/atendimento/_base/components/LeadsList.tsx`
- Query: Linha 53 - `.from('mod_marketing_leads')`

---

## 🗂️ Estrutura da Tabela

Com base no código e nas migrações, a tabela `mod_marketing_leads` possui os seguintes campos:

```typescript
interface Lead {
  id: string;                    // UUID (gerado automaticamente)
  name: string;                  // Nome do lead (OBRIGATÓRIO)
  email: string | null;          // Email do lead
  phone: string | null;          // Telefone do lead
  source: string | null;         // Origem do lead (ex: 'WhatsApp', 'Google Ads', 'Meta Ads', 'Landing Page')
  status: string;                // Status: 'new', 'contacted', 'qualified', 'converted', 'lost' (padrão: 'new')
  interest: string | null;      // Interesse do lead (ex: 'Móveis Planejados')
  budget_range: string | null;  // Faixa de orçamento (ex: 'R$ 10k - R$ 20k')
  assigned_to: string | null;    // ID do usuário responsável (UUID de auth.users)
  campaign_id: string | null;    // ID da campanha de marketing (opcional)
  company_id: string;            // ID da empresa (legado, mas ainda usado)
  hub_company_id: string;        // ID da empresa no sistema hub (OBRIGATÓRIO - multi-tenancy)
  hub_unit_id: string | null;   // ID da unidade de negócio (opcional)
  notes: string | null;          // Notas sobre o lead
  created_at: string;            // Data de criação (timestamp - automático)
  updated_at: string;            // Data de atualização (timestamp - automático)
}
```

**Histórico:**
- A tabela `mod_marketing_leads` foi criada renomeando a tabela antiga `leads` (migração `20251203140000_migrate_marketing_legacy.sql`)
- Foi adicionado suporte a multi-tenancy com `hub_company_id`

---

## ✅ Como Cadastrar um Lead

### Método 1: Via Interface (Recomendado)

Atualmente, o componente `LeadsList` apenas **exibe** os leads. Para cadastrar novos leads, você pode:

1. **Usar o Supabase Dashboard:**
   - Acesse o Supabase Dashboard
   - Vá em "Table Editor"
   - Selecione a tabela `mod_marketing_leads`
   - Clique em "Insert row"
   - Preencha os campos obrigatórios:
     - `name` (obrigatório)
     - `status` (padrão: 'new')
   - Clique em "Save"

2. **Via SQL direto no Supabase:**
```sql
-- Primeiro, obtenha o hub_company_id da empresa atual
SELECT id FROM core_hub_companies WHERE code = 'CODIGO_DA_EMPRESA';

-- Depois, insira o lead
INSERT INTO mod_marketing_leads (
  name,
  email,
  phone,
  source,
  status,
  interest,
  budget_range,
  hub_company_id,
  company_id  -- Pode ser o mesmo que hub_company_id ou mapear de outra forma
) VALUES (
  'Nome do Lead',
  'email@exemplo.com',
  '(11) 99999-9999',
  'WhatsApp',
  'new',
  'Móveis Planejados',
  'R$ 10k - R$ 20k',
  (SELECT id FROM core_hub_companies WHERE code = 'CODIGO_DA_EMPRESA' LIMIT 1),
  (SELECT id FROM companies WHERE code = 'CODIGO_DA_EMPRESA' LIMIT 1)
);
```

### Método 2: Via Código (Programaticamente)

```typescript
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

// Dentro de um componente ou hook
const { data: companyScope } = useCompanyScope();

// Dentro de um componente React ou hook
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';

// Exemplo 1: Dentro de um componente
const MyComponent = () => {
  const { data: companyScope } = useCompanyScope();
  
  const createLead = async (leadData: {
    name: string;
    email?: string;
    phone?: string;
    source?: string;
    interest?: string;
    budget_range?: string;
    assigned_to?: string;
  }) => {
    if (!companyScope?.companyId) {
      throw new Error('Empresa não identificada. Selecione uma empresa primeiro.');
    }

    const { data, error } = await supabase
      .from('mod_marketing_leads')
      .insert([{
        name: leadData.name, // OBRIGATÓRIO
        email: leadData.email || null,
        phone: leadData.phone || null,
        source: leadData.source || 'Manual',
        status: 'new', // Padrão
        interest: leadData.interest || null,
        budget_range: leadData.budget_range || null,
        hub_company_id: companyScope.companyId, // OBRIGATÓRIO - Multi-tenancy
        company_id: companyScope.companyId, // Pode ser o mesmo ou mapear diferente
        assigned_to: leadData.assigned_to || null,
        campaign_id: null, // Opcional
        notes: null // Opcional
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar lead:', error);
      throw error;
    }

    return data;
  };
  
  // Usar createLead...
};

// Exemplo 2: Hook customizado
import { useMutation } from '@tanstack/react-query';

export const useCreateLead = () => {
  const { data: companyScope } = useCompanyScope();
  
  return useMutation({
    mutationFn: async (leadData: {
      name: string;
      email?: string;
      phone?: string;
      source?: string;
      interest?: string;
      budget_range?: string;
    }) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const { data, error } = await supabase
        .from('mod_marketing_leads')
        .insert([{
          name: leadData.name,
          email: leadData.email || null,
          phone: leadData.phone || null,
          source: leadData.source || 'Manual',
          status: 'new',
          interest: leadData.interest || null,
          budget_range: leadData.budget_range || null,
          hub_company_id: companyScope.companyId,
          company_id: companyScope.companyId,
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
  });
};
```

---

## 📝 Status dos Leads

Os leads podem ter os seguintes status:

- **`new`** - Novo (padrão)
- **`contacted`** - Contatado
- **`qualified`** - Qualificado
- **`converted`** - Convertido
- **`lost`** - Perdido

---

## 🔄 Fluxo de Cadastro Automático

Os leads também podem ser criados automaticamente através de:

1. **Webhooks do WhatsApp:**
   - Quando uma mensagem chega via WhatsApp
   - Função: `supabase/functions/n8n-webhook/index.ts`
   - Cria lead na tabela `commercial_leads` (tabela diferente)

2. **Landing Pages:**
   - Quando um formulário é submetido
   - Função: `supabase/functions/marketing-tracker/index.ts`
   - Cria lead na tabela `marketing_leads`

3. **Importação em Massa:**
   - Via componente de importação
   - Tabela: `mod_comercial_vendas_imported_leads`

---

## ⚠️ Observações Importantes

1. **Multi-tenancy:**
   - Sempre inclua `hub_company_id` ao criar leads
   - Use `useCompanyScope()` para obter o ID da empresa atual

2. **RLS (Row Level Security):**
   - As políticas RLS garantem que usuários só vejam leads da sua empresa
   - Verifique se as políticas estão configuradas corretamente

3. **Tabelas Relacionadas:**
   - `marketing_leads` - Leads de marketing (campanhas)
   - `commercial_leads` - Leads comerciais (WhatsApp)
   - `mod_marketing_leads` - Leads do módulo marketing (atual)
   - `leads` - Tabela antiga (pode estar depreciada)

---

## 🛠️ Próximos Passos

Para melhorar o cadastro de leads, recomenda-se:

1. **Criar componente de formulário:**
   - `CreateLeadDialog.tsx` ou `LeadForm.tsx`
   - Adicionar botão "Novo Lead" no `LeadsList`

2. **Adicionar validação:**
   - Validar email e telefone
   - Garantir que `name` seja obrigatório

3. **Integrar com WhatsApp:**
   - Criar lead automaticamente quando receber mensagem
   - Sincronizar com tabela `mod_marketing_leads`

---

## 📚 Referências

- Componente: `src/modules/plataforma/atendimento/_base/components/LeadsList.tsx`
- Migração: `supabase/migrations/20250928122125_82e95ea2-b497-4404-8371-dae531273a39.sql`
- Hook: `useCompanyScope()` para multi-tenancy

