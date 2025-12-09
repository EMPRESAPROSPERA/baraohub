# 🔍 Auditoria Completa: Webhook N8N não encontrado após configuração

**Data:** 2025-01-XX  
**Problema:** Após configurar o webhook N8N, ao voltar para criar nova instância, ainda aparece erro "Webhook N8N não configurado"

## 📋 Resumo Executivo

O usuário configura o webhook N8N em `N8nIntegration.tsx`, mas ao tentar criar uma nova instância em `EvolutionN8nSetup.tsx`, o sistema não encontra a configuração.

## 🔍 Análise Detalhada

### 1. Como está sendo salvo (N8nIntegration.tsx)

**Localização:** `src/modules/plataforma/configuracoes/_base/components/N8nIntegration.tsx`

**Processo de salvamento:**
```typescript
const payload = {
  company_id: companyId,  // ✅ Vem de useCompanyScope().companyId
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

**Verificação após salvar:**
```typescript
const { data: savedConfig } = await supabase
  .from('integration_configs')
  .select('*')
  .eq('id', data.id)
  .single();
```

### 2. Como está sendo buscado (EvolutionN8nSetup.tsx)

**Localização:** `src/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup.tsx`

**Processo de busca:**
```typescript
const { data: n8nConfig, error: configError } = await supabase
  .from('integration_configs')
  .select('id, config_data, is_active')
  .eq('company_id', companyId)  // ✅ Usa companyId do useCompanyScope
  .eq('integration_type', 'n8n')
  .eq('is_active', true)  // ⚠️ Filtra por is_active=true
  .maybeSingle();
```

### 3. Possíveis Problemas

#### Problema 1: Cache/Revalidação
- O `EvolutionN8nSetup` pode estar usando dados em cache
- A busca pode estar acontecendo antes da configuração ser salva
- Pode haver um problema de sincronização entre componentes

#### Problema 2: Diferença em company_id
- `N8nIntegration` usa `useCompanyScope().companyId`
- `EvolutionN8nSetup` usa `useCompanyScope().companyId`
- Mas pode haver diferença entre `companyId` do hook e `company_id` na tabela

#### Problema 3: RLS Policies
- As políticas RLS podem estar bloqueando a leitura
- Pode haver diferença entre o contexto de salvamento e leitura

#### Problema 4: Estrutura do config_data
- O `config_data` pode estar sendo salvo em formato diferente
- Pode haver problema com serialização/deserialização JSON

#### Problema 5: Timing
- O `useEffect` em `EvolutionN8nSetup` pode estar executando antes da configuração ser salva
- Pode haver problema com a ordem de execução

## 🔧 Soluções a Implementar

### 1. Adicionar Refresh/Revalidação
- Forçar revalidação da configuração ao voltar para a página
- Adicionar botão "Verificar Configuração" para debug

### 2. Melhorar Logs
- Adicionar logs mais detalhados em ambos os componentes
- Logar o company_id usado em cada operação
- Logar a estrutura completa do config_data

### 3. Adicionar Verificação Manual
- Adicionar botão para verificar configuração manualmente
- Mostrar o que foi encontrado no banco de dados

### 4. Verificar RLS Policies
- Verificar se as políticas RLS estão corretas
- Testar se o usuário consegue ler a configuração que ele mesmo salvou

### 5. Adicionar Fallback
- Se não encontrar com `is_active=true`, tentar sem filtro
- Se não encontrar, mostrar mensagem mais específica

## 📊 Próximos Passos

1. ✅ Adicionar logs detalhados (FEITO)
2. ⏳ Adicionar refresh manual
3. ⏳ Verificar RLS policies
4. ⏳ Adicionar verificação de estrutura do config_data
5. ⏳ Testar com dados reais


