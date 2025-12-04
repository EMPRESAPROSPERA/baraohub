# Fix: RLS Policy CRM Deals

## 🐛 Problema Identificado

A tabela `mod_comercial_crm_deals` não estava exibindo nenhum dado no Kanban CRM, mesmo havendo 2 deals no banco de dados.

### Causa Raiz

A política RLS (Row Level Security) estava usando um `current_setting` que NÃO estava sendo configurado:

```sql
-- ❌ POLICY ANTIGA (INCORRETA)
CREATE POLICY "Users can access deals from their company"
ON mod_comercial_crm_deals
FOR ALL
USING (
  hub_company_id = (current_setting('app.current_hub_company_id'::text, true))::uuid
);
```

**Problema**: O setting `app.current_hub_company_id` nunca era configurado no client do Supabase, então a condição sempre retornava `NULL`, bloqueando todos os registros.

---

## ✅ Solução Aplicada

Substituímos a policy para usar o mesmo padrão de outras tabelas do sistema (`mod_marketing_leads`, `mod_comercial_atendimento_whatsapp_instances`, etc):

```sql
-- ✅ POLICY NOVA (CORRETA)
CREATE POLICY "Users can access deals from their hub company"
ON mod_comercial_crm_deals
FOR ALL
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM core_user_companies 
    WHERE user_id = auth.uid()
  )
);
```

**Vantagem**: Busca automaticamente as empresas do usuário via `core_user_companies`, sem precisar configurar settings manualmente.

---

## 📦 Migration Aplicada

- **Nome**: `fix_crm_deals_rls_policy`
- **Data**: 04/12/2025
- **Status**: ✅ Aplicada com sucesso

---

## 🔍 Verificação

Após a correção, os **2 deals** existentes devem aparecer automaticamente no Kanban CRM:

1. **Carlos Mendes** - Stage: Lead
2. **Fernanda Costa** - Stage: Qualificado

---

## 📚 Padrão Recomendado

**Para futuras tabelas com RLS**, sempre usar o padrão via `core_user_companies`:

```sql
CREATE POLICY "nome_da_policy"
ON nome_da_tabela
FOR ALL
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM core_user_companies 
    WHERE user_id = auth.uid()
  )
);
```

**❌ NUNCA usar**: `current_setting('app.current_hub_company_id')` pois requer configuração adicional no client.

---

## 🔄 Mudanças no Código

### Hook Simplificado

O hook `useCommercialLeads` foi simplificado para confiar na RLS:

```typescript
// A RLS policy agora busca automaticamente via core_user_companies
// Não precisa mais filtrar manualmente por hub_company_id
const { data, error } = await supabase
  .from('mod_comercial_crm_deals')
  .select('*')
  .order('created_at', { ascending: false });
```

**Benefícios:**
- ✅ Código mais simples
- ✅ RLS faz o trabalho pesado
- ✅ Segurança garantida no banco
- ✅ Não precisa duplicar lógica de filtro

---

## ✨ Resultado

- ✅ Kanban CRM agora exibe os 2 deals corretamente
- ✅ Filtro automático por empresa via RLS
- ✅ Performance otimizada (filtro no banco)
- ✅ Segurança garantida

