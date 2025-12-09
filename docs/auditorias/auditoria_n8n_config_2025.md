# 🔍 Auditoria: Problema de Configuração N8N não encontrada

**Data:** 2025-01-XX  
**Problema:** Configuração do N8N está sendo salva, mas não é encontrada ao tentar criar nova instância WhatsApp

## 📋 Resumo Executivo

A configuração do N8N está sendo salva corretamente no componente `N8nIntegration.tsx`, mas o componente `EvolutionN8nSetup.tsx` não consegue encontrá-la ao tentar criar uma nova instância.

## 🔍 Análise Detalhada

### 1. Estrutura da Tabela `integration_configs`

```sql
CREATE TABLE public.integration_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  integration_type TEXT NOT NULL,
  config_data JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_company_integration UNIQUE(company_id, integration_type)
);
```

### 2. Como está sendo salvo (N8nIntegration.tsx)

**Localização:** `src/modules/plataforma/configuracoes/_base/components/N8nIntegration.tsx`

```typescript
const { data: companyData } = useCompanyScope();
const companyId = companyData?.companyId;

const payload = {
  company_id: companyId,  // ✅ Usa companyId do useCompanyScope
  integration_type: 'n8n',
  config_data: {
    url: formData.url,
    apiKey: formData.apiKey,
    workflowId: formData.workflowId,
    webhookUrl: formData.webhookUrl  // ✅ webhookUrl está sendo salvo
  },
  is_active: true  // ✅ is_active está sendo definido como true
};
```

**Query de busca ao carregar:**
```typescript
const { data, error } = await supabase
  .from('integration_configs')
  .select('*')
  .eq('company_id', companyId)
  .eq('integration_type', 'n8n')
  .maybeSingle();  // ⚠️ NÃO filtra por is_active ao carregar
```

### 3. Como está sendo buscado (EvolutionN8nSetup.tsx)

**Localização:** `src/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup.tsx`

```typescript
const { data: companyScope } = useCompanyScope();
const companyId = companyScope?.companyId;

const { data: n8nConfig, error: configError } = await supabase
  .from('integration_configs')
  .select('id, config_data, is_active')
  .eq('company_id', companyId)  // ✅ Usa companyId do useCompanyScope
  .eq('integration_type', 'n8n')
  .eq('is_active', true)  // ⚠️ Filtra por is_active=true
  .maybeSingle();
```

### 4. Políticas RLS (Row Level Security)

```sql
CREATE POLICY "Users can view their company integration configs" 
ON public.integration_configs 
FOR SELECT 
USING (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
));
```

**⚠️ PROBLEMA POTENCIAL:** A política RLS verifica `profiles.company_id`, mas:
- O `useCompanyScope` pode estar retornando `hub_company_id` em vez de `company_id`
- Pode haver diferença entre `company_id` em `profiles` e `company_id` em `integration_configs`

## 🐛 Problemas Identificados

### Problema 1: Inconsistência na busca
- **N8nIntegration.tsx**: Busca SEM filtrar por `is_active` ao carregar
- **EvolutionN8nSetup.tsx**: Busca FILTRANDO por `is_active=true`

**Impacto:** Se a configuração foi salva mas `is_active` não foi atualizado corretamente, a busca falhará.

### Problema 2: Possível diferença em company_id
- Ambos usam `useCompanyScope().companyId`
- Mas a política RLS verifica `profiles.company_id`
- Pode haver diferença entre `companyId` do hook e `company_id` da tabela `profiles`

### Problema 3: Falta de validação após salvar
- Após salvar, não há verificação se a configuração foi realmente salva
- Não há log do que foi salvo para debug

## ✅ Soluções Implementadas

### 1. Logs de Debug Detalhados
Adicionados logs completos em `EvolutionN8nSetup.tsx`:
- `companyId` usado na busca
- Se a configuração foi encontrada
- Chaves do `config_data`
- Valor completo do `config_data`
- Status de `is_active`
- Erros detalhados

### 2. Verificação Alternativa
Se não encontrar com `is_active=true`, tenta buscar sem esse filtro:
```typescript
if (!n8nConfig) {
  const { data: configWithoutActive } = await supabase
    .from('integration_configs')
    .select('id, config_data, is_active')
    .eq('company_id', companyId)
    .eq('integration_type', 'n8n')
    .maybeSingle();
  
  if (configWithoutActive && configWithoutActive.config_data?.webhookUrl) {
    n8nConfig = configWithoutActive;  // Usa mesmo que is_active seja false
  }
}
```

### 3. Verificação de Todas as Configurações
Se não encontrar, lista todas as configurações N8N para debug:
```typescript
const { data: allConfigs } = await supabase
  .from('integration_configs')
  .select('id, config_data, is_active, company_id, integration_type')
  .eq('company_id', companyId)
  .eq('integration_type', 'n8n');
```

## 🔧 Recomendações

### 1. Verificar company_id
Adicionar log para verificar se `companyId` do `useCompanyScope` corresponde ao `company_id` na tabela:
```typescript
console.log('[Debug] companyId do useCompanyScope:', companyId);
console.log('[Debug] Verificando profiles.company_id:', /* query profiles */);
```

### 2. Adicionar validação após salvar
No `N8nIntegration.tsx`, após salvar, verificar se foi realmente salvo:
```typescript
const { data: savedConfig } = await supabase
  .from('integration_configs')
  .select('*')
  .eq('id', data.id)
  .single();
  
console.log('[N8nIntegration] Configuração salva:', savedConfig);
```

### 3. Verificar RLS Policies
Verificar se as políticas RLS estão permitindo a leitura corretamente:
```sql
-- Verificar se o usuário consegue ver a configuração
SELECT * FROM integration_configs 
WHERE company_id = '...' 
AND integration_type = 'n8n';
```

### 4. Adicionar tratamento de erro mais específico
Mostrar mensagem de erro mais específica baseada no que foi encontrado:
- Se não encontrou nenhuma configuração: "Nenhuma configuração encontrada"
- Se encontrou mas `is_active=false`: "Configuração encontrada mas está inativa"
- Se encontrou mas sem `webhookUrl`: "Configuração encontrada mas webhookUrl está faltando"

## 📊 Próximos Passos

1. ✅ Adicionar logs detalhados (FEITO)
2. ✅ Adicionar verificação alternativa sem filtro is_active (FEITO)
3. ⏳ Verificar se company_id está correto
4. ⏳ Adicionar validação após salvar
5. ⏳ Verificar políticas RLS
6. ⏳ Testar com dados reais

## 📝 Notas

- O problema pode estar relacionado a RLS (Row Level Security)
- Pode haver diferença entre `companyId` do hook e `company_id` na tabela
- A verificação alternativa deve resolver se o problema for apenas `is_active=false`


