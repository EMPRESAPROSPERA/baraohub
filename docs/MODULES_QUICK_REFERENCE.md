# 🚀 Referência Rápida - Consumo de Dados por Módulo

**Versão:** 1.0 | **Data:** 5 Março 2026

---

## 📋 Cheat Sheet por Módulo

### 🔴 COMERCIAL - CRM & Vendas

#### O que consome?
- ✅ Leads (`mod_crm_leads`)
- ✅ Clientes (`mod_crm_customers`)
- ✅ Orçamentos (`mod_sales_proposals`)
- ✅ Produtos (`mod_catalog_items`)
- ✅ Tags (`mod_crm_tags`)

#### Principais Hooks
```
useLeads()              → Carregar/gerenciar leads
useCustomers()          → Clientes cadastrados
useQuotationQueries()   → Orçamentos de madeira
useTags()               → Tags e categorização
useNegocios()           → Oportunidades de venda
useImportedLeads()      → Leads importados
```

#### Query Pattern
```typescript
// SEMPRE com filtro de empresa
const { data } = supabase
  .from('mod_crm_leads')
  .select('*')
  .eq('hub_company_id', userCompany)  // ← OBRIGATÓRIO
  .order('created_at', { ascending: false });
```

#### Operações Comuns
| Ação | Hook | Método |
|------|------|--------|
| Carregar leads | `useLeads()` | Query (5 min cache) |
| Criar cliente | `useCustomers()` | Mutation |
| Novo orçamento | `useQuotationMutations()` | Mutation |
| Aprovar orçamento | `useQuotationMutations()` | Mutation + update status |

---

### 🟡 OPERACIONAL - Catálogo & Estoque

#### O que consome?
- ✅ Produtos (`mod_catalog_items`)
- ✅ Categorias (`mod_catalog_categories`)
- ✅ Estoque (`mod_estoque_movimentacoes`)
- ✅ Espécies de madeira (`mod_timber_species`)
- ✅ Variações (`mod_product_variations`)

#### Principais Hooks
```
useCatalogItems()       → Produtos do catálogo
useCategories()         → Categorias disponíveis
useStockMovements()     → Histórico de movimentações
useStockBalance()       → Saldo atual de estoque
useVariations()         → Tamanhos, cores, etc
```

#### Fluxo de Estoque
```
Entrada (Compra):
  ├─ INSERT estoque_movimentacoes (type: 'entrada')
  └─ UPDATE catalog_items (stock_quantity += qty)

Saída (Venda):
  ├─ INSERT estoque_movimentacoes (type: 'saída')
  └─ UPDATE catalog_items (stock_quantity -= qty)

Consulta:
  └─ SELECT stock_quantity FROM catalog_items
```

#### Verificar Estoque
```typescript
// ❌ ERRADO: consultar só quantidade
const { stock } = product.stock_quantity;

// ✅ CORRETO: considerar movimentações
const movimentacoes = await useStockMovements(productId);
const saldoReal = movimentacoes.reduce((acc, mov) => {
  return mov.type === 'entrada' ? acc + mov.qty : acc - mov.qty;
}, product.stock_inicial);
```

---

### 🟠 GESTÃO - Relatórios & Métricas

#### O que consome?
- ✅ Propostas (agregação) - para total de vendas
- ✅ Clientes (count) - quantidade
- ✅ Leads (count) - funil
- ✅ Atas (`mod_atas`) - documentação
- ✅ Planos de ação (`mod_plano_acao`)

#### Principais Hooks
```
useSalesMetrics()       → KPIs e indicadores
useAtas()               → Atas de reunião
usePlanoAcao()          → Planos de ação
```

#### Métricas Padrão
```typescript
// Indicadores principais
const metrics = {
  totalVendas: 'SUM(mod_sales_proposals.total)',
  ticketMedio: 'AVG(mod_sales_proposals.total)',
  totalLeads: 'COUNT(mod_crm_leads)',
  taxaConversao: '(clientes_novos / leads) * 100',
  produtoMaisVendido: 'MAX(COUNT) GROUP BY product_id'
};

// Período
const periodo = {
  hoje: new Date().toISOString().split('T')[0],
  semana: new Date(Date.now() - 7*24*60*60*1000),
  mes: new Date(Date.now() - 30*24*60*60*1000),
  ano: new Date().getFullYear()
};
```

---

### 🔵 FINANCEIRO - Contas & Pagamentos

#### O que consome?
- ✅ Contas a Receber (`mod_financeiro_contas_receber`)
- ✅ Contas a Pagar (`mod_financeiro_contas_pagar`)
- ✅ Pagamentos (`mod_financeiro_pagamentos`)
- ✅ Orçamentos (origem da conta)

#### Principais Hooks
```
useContasReceber()      → Faturas/contas
usePagamentos()         → Registros de pagamento
useContasPagar()        → Despesas
```

#### Status de Conta
```
Conta a Receber:
  ├─ PENDENTE    → Aguardando pagamento
  ├─ PARCIAL     → Recebido parte
  ├─ PAGO        → Quitado
  └─ ATRASADO    → Vencido sem pagamento

Conta a Pagar:
  ├─ PENDENTE    → Não paga
  ├─ PAGO        → Quitada
  └─ VENCIDA     → Prazo passou
```

#### Link com Orçamento
```
mod_sales_proposals (orçamento)
  ↓ (aprovado)
mod_financeiro_contas_receber (fatura)
  ↓ (parcelas)
mod_financeiro_pagamentos (recebimentos)
```

---

### 🟣 MARKETING - Campanhas & Conteúdo IA

#### O que consome?
- ✅ Campanhas (`mod_marketing_campaigns`)
- ✅ Posts (`mod_marketing_posts`)
- ✅ Materiais (`mod_marketing_support_materials`)
- ✅ Calendário (`mod_marketing_calendar`)

#### Principais Hooks
```
useMarketingCampaigns()     → Campanhas ativas
useMarketingPosts()         → Posts publicados
useSupportMaterials()       → Materiais criados
usePostCalendar()           → Calendário
```

#### Fluxo IA (n8n Integration)
```
User Request (UI)
  ↓
POST /api/marketing/copywriter
  ↓
n8n Webhook Trigger
  ↓
IA Processing (OpenAI/Claude)
  ↓
Salvar em mod_marketing_posts
  ↓
Agendar em mod_marketing_calendar
  ↓
Publicar em redes (automático)
```

#### Serviços Disponíveis
| Serviço | Endpoint | Input | Output |
|---------|----------|-------|--------|
| Copywriter | `/marketing/copywriter` | Tema | Textos |
| Content Mining | `/marketing/content-mining` | Hashtags | Análise |
| Creative Generator | `/marketing/creative-generator` | Descrição | Imagens |
| Strategy | `/marketing/strategy` | Objetivos | Plano |

---

### 🟢 PLATAFORMA - Core & Autenticação

#### O que consome?
- ✅ Usuários (`auth.users` + `core_profiles`)
- ✅ Empresas (`core_hub_companies`)
- ✅ Conversas (`mod_atendimento_conversations`)
- ✅ Mensagens (`mod_atendimento_messages`)
- ✅ Configurações (`core_settings`)

#### Principais Hooks
```
useAuth()               → Usuário autenticado
useCompanyScope()       → Empresa selecionada
useConversations()      → Chats/conversas
useMessages()           → Mensagens
useSettings()           → Preferências
```

#### Auth Flow
```
1. Login (Supabase Auth)
   └─ auth.users

2. Carrega Perfil
   └─ core_profiles (role, preferences)

3. Carrega Empresas
   └─ core_user_companies + core_hub_companies

4. Define Escopo
   └─ useCompanyScope() set companyId

5. Todas queries filtram por hub_company_id
```

#### Multi-Tenancy Garantido
```typescript
// ✅ TODOS os selects DEVEM ter isso:
.eq('hub_company_id', userCompany)

// RLS automático na DB:
CREATE POLICY "isolamento_empresa" ON mod_tabela
  USING (hub_company_id = current_user_company);

// Hook garante:
const { companyId } = useCompanyScope();
// companyId vem do JWT do usuário
```

---

## 🔗 Integração Entre Módulos

### Fluxo de Dados Cruzado

```
┌─────────────────────────────────────────┐
│         COMERCIAL (Vendas)              │
│  Lead → Customer → Quotation → Invoice  │
└──────────┬──────────────┬───────────────┘
           │              │
           ↓              ↓
    ┌──────────────┐  ┌─────────────┐
    │ OPERACIONAL  │  │ FINANCEIRO  │
    │ (Estoque)    │  │ (Contas)    │
    └──────────────┘  └─────────────┘
           ↑              ↑
           │              │
    ┌──────┴──────────────┴──────┐
    │   PLATAFORMA (Core)         │
    │ Auth, Users, Companies      │
    │ RLS Policy (hub_company_id) │
    └─────────────────────────────┘
           ↑
           │
    ┌──────┴──────────────────┐
    │  AUTOMAÇÕES (n8n)        │
    │  Webhooks, Triggers      │
    └──────────────────────────┘
```

### Exemplo: Criar Orçamento

```
1. COMERCIAL seleciona cliente
   └─ SELECT * FROM mod_crm_customers WHERE id = ?

2. OPERACIONAL busca produtos
   └─ SELECT * FROM mod_catalog_items
   └─ WHERE hub_company_id = userCompany

3. Usuário adiciona itens
   └─ SELECT stock_quantity FROM mod_catalog_items
   └─ Verifica disponibilidade (OPERACIONAL)

4. Cria orçamento
   └─ INSERT mod_sales_proposals (COMERCIAL)
   └─ INSERT mod_sales_proposal_items (COMERCIAL)

5. Aprova (dispara automação)
   └─ UPDATE mod_sales_proposals (status = 'approved')
   └─ WEBHOOK n8n (AUTOMAÇÕES)
   └─ Deduct inventory (OPERACIONAL)
   └─ Insert conta_receber (FINANCEIRO)

6. Cliente vê no atendimento (PLATAFORMA)
   └─ INSERT mod_atendimento_messages
   └─ Notificação automática
```

---

## 🔐 Segurança - Checklist

### Antes de fazer query:
- [ ] Usar `useCompanyScope()` para pegar companyId
- [ ] Adicionar `.eq('hub_company_id', companyId)` em ALL selects
- [ ] Validar permissões de usuário (isAdmin, role)
- [ ] Usar JWT token (automático em Supabase)
- [ ] Não expor dados entre empresas

### Exemplo SEGURO:
```typescript
// ✅ CORRETO - Isolado por empresa
const { data: quotes } = await supabase
  .from('mod_sales_proposals')
  .select('*')
  .eq('hub_company_id', userCompany)  // ← FILTRO OBRIGATÓRIO
  .eq('quote_type', 'wood');          // ← Filtro adicional

// ❌ ERRADO - Sem isolamento
const { data: allQuotes } = await supabase
  .from('mod_sales_proposals')
  .select('*');  // Vê orçamentos de TODAS empresas!
```

---

## 📊 Tabelas de Referência Rápida

### Tabelas Principais (8)
| Tabela | Registros | Atualização | Crítica? |
|--------|-----------|-------------|---------|
| `mod_crm_leads` | ~100k | Frequente | SIM |
| `mod_crm_customers` | ~10k | Ocasional | SIM |
| `mod_sales_proposals` | ~50k | Frequente | SIM |
| `mod_catalog_items` | ~1k | Ocasional | SIM |
| `mod_estoque_movimentacoes` | ~100k | Frequente | NÃO |
| `core_profiles` | ~100 | Raro | SIM |
| `mod_atendimento_messages` | ~1M | Frequente | NÃO |
| `core_hub_companies` | ~10 | Raro | SIM |

### Operações Típicas
| Operação | Latência | Cache | Crítica |
|----------|----------|-------|---------|
| Load leads | 500ms | 5 min | SIM |
| Create quotation | 1s | - | SIM |
| Update stock | 200ms | - | SIM |
| Send message | 300ms | - | NÃO |
| Load metrics | 1s | 10 min | NÃO |

---

## 🚨 Erros Comuns

### ❌ Erro 1: Sem filtro de empresa
```typescript
// Problema: Vê dados de outras empresas
const { data } = await supabase
  .from('mod_crm_leads')
  .select('*');

// Solução:
const { data } = await supabase
  .from('mod_crm_leads')
  .select('*')
  .eq('hub_company_id', userCompany);
```

### ❌ Erro 2: Esquecer RLS bypass
```typescript
// Problema: Query direta sem validação
const data = await supabase
  .from('mod_crm_customers')
  .select('*');

// Solução: Sempre usar hooks que já incluem filtros
const { data } = useCustomers();
```

### ❌ Erro 3: Cache desatualizado
```typescript
// Problema: Dados velhos aparecendo
const { data } = useQuotationQueries(userCompany);

// Solução: Invalidar cache após mutation
queryClient.invalidateQueries({
  queryKey: ['quotes', userCompany]
});
```

### ❌ Erro 4: Sem tratamento de erro
```typescript
// Problema: App quebra se query falhar
const quotes = data.map(q => ..);

// Solução: Verificar loading/error
if (isLoading) return <Spinner />;
if (error) return <Error message={error.message} />;
if (!data) return <Empty />;
return <List data={data} />;
```

---

## 💡 Dicas de Performance

### 1. Use Índices
```sql
-- Criar índices nas queries frequentes
CREATE INDEX idx_leads_company_status ON mod_crm_leads(hub_company_id, status);
CREATE INDEX idx_proposals_company_date ON mod_sales_proposals(hub_company_id, created_at);
```

### 2. Pagine Grandes Datasets
```typescript
// Ruim: Carregar 100k registros
const { data: allLeads } = useLeads();

// Bom: Paginar
const { data: pageLeads } = useLeads({
  page: currentPage,
  pageSize: 50
});
```

### 3. Use React Query Corretamente
```typescript
// Ruim: Sem cache
useEffect(() => {
  fetch('/api/leads').then(setData);
}, []); // Sempre refetch!

// Bom: Com cache automático
const { data } = useQuery({
  queryKey: ['leads', companyId],
  queryFn: () => fetchLeads(companyId),
  staleTime: 5 * 60 * 1000, // 5 min
  cacheTime: 10 * 60 * 1000 // 10 min
});
```

### 4. Lazy Load Relacionados
```typescript
// Ruim: Load tudo de uma vez
const { data: quotes } = supabase
  .from('mod_sales_proposals')
  .select('*, items:mod_sales_proposal_items(*)');

// Bom: Load sob demanda
const { data: quote } = useQuotationQueries();
// Depois, se expandir:
const { data: items } = useQuotationItems(quoteId);
```

---

## 🔍 Debugging

### Ver todas as queries ativas:
```typescript
// No Chrome DevTools:
// → Application → IndexedDB → TanStack Query → QueryCache
// Mostra todas queries e seu estado
```

### Verificar RLS policies:
```sql
-- Listar policies de uma tabela
SELECT * FROM pg_policies
WHERE tablename = 'mod_crm_leads';

-- Testar se policy funciona
SELECT * FROM mod_crm_leads
WHERE hub_company_id = 'company-123'; -- Usa política automática
```

### Logs de Supabase:
```
https://supabase.com/[project]/logs/postgres-logs
- Mostra erros de query
- Mostra RLS violations
- Mostra performance issues
```

---

## 📚 Links Rápidos

- **Documentação Completa:** `/docs/MODULES_DATABASE_CONSUMPTION.md`
- **Supabase Tables:** `/src/core/utils/supabase-tables.ts`
- **Hooks Base:** `/src/core/hooks/useCompanyScope.ts`
- **API Backend:** `/backend/src/**`
- **n8n Webhooks:** Platform settings

---

**Última Atualização:** 5 Março 2026
**Mantido por:** Equipe de Desenvolvimento
