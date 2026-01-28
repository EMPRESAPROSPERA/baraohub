# 📊 Auditoria Técnica Completa - Módulo Comercial Barão dos Móveis

**Data**: 28/01/2026  
**Sistema**: Baron Uni Nexus  
**Módulo**: Comercial > Vendas (Nicho Móveis)  
**Tipo**: Documentação Técnica e Explicativa  
**Status**: ✅ AUDITORIA CONCLUÍDA

---

## 🎯 RESUMO EXECUTIVO

O módulo comercial do **Barão dos Móveis** é um sistema completo de gestão de orçamentos e vendas, que inclui:

- ✅ Gerenciamento de orçamentos (criação, edição, aprovação)
- ✅ Cadastro de clientes (PF/PJ) com atributos dinâmicos
- ✅ Catálogo de produtos de estoque
- ✅ Integração financeira automática
- ✅ Geração de ordens de produção
- ✅ Geração de PDF
- ✅ Sincronização em tempo real

---

## 1. 🏗️ ARQUITETURA DO SISTEMA

### 1.1 Estrutura de Diretórios

```
src/modules/comercial/
├── _base/                    # Componentes e tipos compartilhados
│   ├── components/
│   │   ├── DynamicAttributeManager.tsx   # Gerenciador de atributos dinâmicos
│   │   └── EntityRelationSelector.tsx    # Seletor de vínculo corporativo
│   ├── hooks/
│   └── types/
│       └── Contact.ts                     # Tipos de contato unificado
├── crm/                      # Módulo CRM (Leads, Funis, Negócios)
│   └── nicho/madereira/
├── vendas/                   # Módulo de Vendas
│   └── nicho/madereira/      # Nicho Madereira/Móveis (compartilhado)
│       ├── components/       # Componentes visuais
│       ├── hooks/            # Lógica de negócio
│       ├── types/            # Tipagens TypeScript
│       └── SalesModule.tsx   # Módulo principal
├── dashboard/
├── financeiro/
└── CommercialModuleFacade.tsx
```

### 1.2 Componentes Principais

| Componente | Arquivo | Função |
|------------|---------|--------|
| **SalesModule** | `SalesModule.tsx` | Módulo raiz que roteia entre Móveis/Madeiras |
| **QuotationModule** | `QuotationModule.tsx` | Lista e gerencia orçamentos de MÓVEIS |
| **WoodQuotationModule** | `WoodQuotationModule.tsx` | Lista e gerencia orçamentos de MADEIRAS |
| **SalesQuotationDialog** | `SalesQuotationDialog.tsx` | Wizard de criação/edição de orçamento |
| **WoodQuotationCustomerStep** | `WoodQuotationCustomerStep.tsx` | Step de seleção/cadastro de cliente |

---

## 2. 🔄 FLUXO DE FUNCIONAMENTO

### 2.1 Detecção de Nicho (Empresa)

O sistema detecta automaticamente qual nicho usar baseado no `companyCode`:

```typescript
// SalesModule.tsx - Linhas 56-64
const companyCode = companyScopeData?.companyCode?.toUpperCase();
const isFurniture = companyCode === "MOVEIS";      // Barão dos Móveis
const isWood = companyCode === "MADEIRAS";         // Barão das Madeiras

// Define qual módulo renderizar
const quotes = isFurniture ? furnitureQuotes : (isWood ? woodQuotes : []);
```

**Resultado:**
- Se `companyCode = "MOVEIS"` → Renderiza `QuotationModule` (móveis)
- Se `companyCode = "MADEIRAS"` → Renderiza `WoodQuotationModule` (madeiras)

### 2.2 Fluxo de Criação de Orçamento

```mermaid
graph TD
    A[Usuário clica Novo Orçamento] --> B[SalesQuotationDialog abre]
    B --> C{Step 1: Cliente}
    C --> D[Selecionar cliente existente]
    C --> E[Cadastrar novo cliente]
    D --> F{Step 2: Produtos}
    E --> F
    F --> G[Buscar do catálogo]
    F --> H[Adicionar produto manual]
    G --> I{Step 3: Revisão}
    H --> I
    I --> J[Definir condições de pagamento]
    J --> K[Definir validade e entrega]
    K --> L{Step 4: Confirmação}
    L --> M[Salvar orçamento]
    M --> N[Reservar número sequencial]
    N --> O[Inserir em mod_crm.quotes]
    O --> P[Inserir itens em mod_crm.quote_items]
    P --> Q[Invalidar cache React Query]
    Q --> R[Atualizar lista em tempo real]
```

### 2.3 Fluxo de Status do Orçamento

```mermaid
stateDiagram-v2
    [*] --> draft: Criação
    draft --> sent: Enviar ao cliente
    draft --> approved: Aprovar diretamente
    sent --> approved: Cliente aceita
    sent --> rejected: Cliente recusa
    approved --> won: Marcar como ganho
    approved --> lost: Marcar como perdido
    won --> [*]: Finalizado
    lost --> [*]: Finalizado
    rejected --> [*]: Finalizado
```

---

## 3. 💾 ESTRUTURA DE DADOS

### 3.1 Tabelas do Banco de Dados

| Tabela Física | View Pública | Função |
|---------------|--------------|--------|
| `mod_crm.quotes` | `vw_mod_crm_proposals` | Orçamentos/Propostas |
| `mod_crm.quote_items` | `vw_mod_crm_quote_items` | Itens do orçamento |
| `mod_crm.customers` | `vw_mod_crm_customers` | Clientes |
| `mod_crm.contact_attributes` | - | Atributos dinâmicos |
| `mod_production_orders` | `vw_mod_production_orders` | Ordens de produção |
| `mod_stock_movements` | `vw_mod_stock_movements` | Movimentações de estoque |

### 3.2 Mapeamento TABLES (supabase-tables.ts)

```typescript
export const TABLES = {
  // Orçamentos
  PROPOSALS: 'vw_mod_crm_proposals',
  PROPOSALS_TABLE: 'vw_mod_crm_proposals',
  PROPOSAL_ITEMS: 'vw_mod_crm_quote_items',
  
  // Clientes
  CLIENTES: 'vw_mod_crm_customers',
  CRM_CUSTOMERS: 'vw_mod_crm_customers',
  
  // Produção
  PRODUCTION_ORDERS: 'vw_mod_production_orders',
  
  // Estoque
  STOCK_MOVEMENTS: 'vw_mod_stock_movements',
  CATALOG_ITEMS: 'vw_mod_stock_catalog_items',
}
```

### 3.3 Estrutura do Orçamento (Quote)

```typescript
interface Quotation {
  id: string;
  number: string;                    // Ex: "ORC-2026-A1B2"
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  customer_document?: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'won' | 'lost';
  items: FurnitureItem[];
  quote_items?: QuoteItem[];
  subtotal: number;
  discount: number;
  total: number;
  observations: string;
  payment_terms: string;
  valid_until: string;
  created_at: string;
  pdf_url?: string;
  created_by: string;
  quote_type: 'furniture' | 'wood';  // Diferencia móveis de madeiras
  hub_company_id: string;
}
```

### 3.4 Estrutura do Item (FurnitureItem)

```typescript
interface FurnitureItem {
  id: string;
  furniture_type: string;       // Tipo do móvel (Mesa, Cadeira, etc.)
  dimensions: string;           // Dimensões
  essence: string;              // Essência da madeira
  height?: string;
  width?: string;
  length?: string;
  finish: string;               // Acabamento
  doors: number;                // Número de portas
  accessories: string;
  unit_price: number;
  quantity: number;
  total: number;
  unit: string;                 // "un", "m³", "kg", etc.
  product_id?: string;
  is_custom?: boolean;          // Flag para produtos a fabricar
  calc_snapshot?: PricingSnapshot;
}
```

---

## 4. 🔌 HOOKS E LÓGICA DE NEGÓCIO

### 4.1 useFurnitureQuotes

**Arquivo:** `hooks/useFurnitureQuotes.ts`

**Função:** Busca orçamentos do tipo "furniture" (móveis)

```typescript
// Filtro principal
const query = supabase
  .from(TABLES.PROPOSALS)
  .select('*')
  .eq('quote_type', 'furniture')
  .eq('hub_company_id', userCompany);
```

**Features:**
- ✅ Subscrição Realtime automática
- ✅ Invalida cache ao detectar mudanças
- ✅ Busca itens separadamente e agrupa
- ✅ Busca dados do cliente para complementar

### 4.2 useQuotationLogic

**Arquivo:** `hooks/useQuotationLogic.ts`

**Função:** Hook compartilhado para operações CRUD

```typescript
// Operações disponíveis
{
  // Queries
  quotations,            // Lista de orçamentos
  customers,             // Lista de clientes
  
  // Mutations
  createQuotation,       // Criar orçamento
  updateStatus,          // Atualizar status
  deleteQuotation,       // Excluir orçamento
  createCustomer,        // Criar cliente
}
```

### 4.3 useFinancialIntegration

**Função:** Integração automática com módulo financeiro ao aprovar orçamento

```typescript
// Quando status muda para 'won':
await approveQuoteWithFinancialIntegration.mutateAsync({
  quoteId,
  amount: quote.total,
  customerName: quote.customer_name,
  companyId: companyData.companyId,
  customerId: quote.customer_id,
  quoteItems: quote.quote_items
});
```

---

## 5. 📱 COMPONENTES VISUAIS

### 5.1 QuotationModule (Móveis)

**Arquivo:** `components/QuotationModule.tsx` (~1700 linhas)

**Responsabilidades:**
1. Listar orçamentos em tabela ou cards
2. Filtrar por termo de busca
3. Seleção em massa para ações
4. Ações por orçamento:
   - 👁️ Visualizar
   - ✏️ Editar
   - ✅ Aprovar
   - ❌ Rejeitar
   - 🔧 Enviar para Produção
   - 📦 Dar baixa no Estoque
   - 🗑️ Excluir

### 5.2 SalesQuotationDialog (Wizard)

**Arquivo:** `components/SalesQuotationDialog.tsx` (~2956 linhas)

**Steps do Wizard:**
1. **Cliente** - Selecionar ou cadastrar cliente
2. **Produtos** - Adicionar itens do catálogo ou manuais
3. **Condições** - Pagamento, validade, entrega
4. **Confirmação** - Revisar e salvar

**Lógica de Reserva de Número:**
```typescript
// Ao abrir o dialog, reserva número sequencial
const { data: documentNumber } = await supabase.rpc('get_next_sequence_value', {
  p_company_id: userCompany,
  p_entity_type: 'QUOTATION'
});

// Cria draft imediatamente para garantir número único
const { data: quote } = await supabase
  .from(TABLES.PROPOSALS)
  .insert([{
    document_number: documentNumber,
    status: 'draft',
    quote_type: quoteType,  // 'furniture' ou 'wood'
    ...
  }]);
```

### 5.3 WoodQuotationCustomerStep

**Arquivo:** `components/WoodQuotationCustomerStep.tsx`

**Responsabilidades:**
1. Busca de clientes existentes (combobox)
2. Cadastro de novo cliente (modal)
3. Formulário completo com:
   - Dados básicos (nome, documento, telefone, email)
   - Tipo de pessoa (PF/PJ)
   - Endereço completo
   - Vínculo corporativo (PF → PJ)
   - Atributos dinâmicos

---

## 6. 🔗 INTEGRAÇÕES

### 6.1 Integração Financeira

Quando orçamento é marcado como **won** (ganho):

```typescript
// QuotationModule.tsx - updateQuotationStatusMutation
if (status === 'won' && companyData?.companyId) {
  await approveQuoteWithFinancialIntegration.mutateAsync({
    quoteId,
    amount: quote.total,
    customerName: quote.customer_name,
    companyId: companyData.companyId,
    customerId: quote.customer_id,
    quoteItems: quote.quote_items
  });
}
```

**Resultado:**
- Cria lançamento em `mod_financeiro_lancamentos_caixa`
- Define status como "pendente" ou "concluída" baseado na condição de pagamento

### 6.2 Integração Produção

Quando usuário clica em **Enviar para Produção** (🔧):

```typescript
// createProductionOrderMutation
const productionItems = quote.quote_items.map(item => ({
  company_id: companyData.companyId,
  hub_company_id: companyData.companyId,
  mod_quote_id: quoteId,
  mod_customer_id: quote.customer_id,
  product_name: item.product_name,
  quantity: item.quantity,
  status: 'aguardando',
  payment_terms: quote.payment_terms,
}));

await supabase.from(TABLES.PRODUCTION_ORDERS).insert(productionItems);
```

### 6.3 Integração Estoque

Quando usuário clica em **Baixar Estoque** (📦):

```typescript
// createStockMovementMutation
const movements = quote.quote_items.map(item => ({
  hub_company_id: companyData.companyId,
  product_id: item.product_id,
  movement_type: 'saida',
  quantity: item.quantity * -1,
  order_reference: quoteId,
  reason: `Saída por orçamento ganho #${quoteId}`,
}));

await supabase.from(TABLES.STOCK_MOVEMENTS).insert(movements);
```

---

## 7. ⚡ REALTIME

### 7.1 Subscrição Automática

```typescript
// useFurnitureQuotes.ts
useEffect(() => {
  const channel = supabase
    .channel('public:mod_crm_proposals_furniture')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: TABLES.PROPOSALS,
      filter: `quote_type=eq.furniture`
    }, () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
    })
    .subscribe();

  return () => supabase.removeChannel(channel);
}, [userCompany]);
```

**Eventos monitorados:**
- `INSERT` - Novo orçamento criado
- `UPDATE` - Orçamento atualizado
- `DELETE` - Orçamento excluído

---

## 8. 🛡️ SEGURANÇA (RLS)

### 8.1 Políticas de Acesso

Todas as views utilizam `security_invoker = true`, delegando a verificação de RLS para as tabelas base.

**Regras principais:**
- Usuário só vê dados da sua `hub_company_id`
- Superadmin pode ver todas as empresas
- Vendedor vê apenas seus próprios orçamentos (se configurado)

### 8.2 Escopo de Empresa

```typescript
// useCompanyScope.ts
const { data: companyData } = useCompanyScope();
// Retorna:
// - companyId: UUID da empresa atual
// - companyCode: "MOVEIS" ou "MADEIRAS"
// - role: "superadmin", "admin", "user", etc.
```

---

## 9. 📊 MÉTRICAS E ESTATÍSTICAS

### 9.1 SalesMetrics

O componente calcula métricas em tempo real:

```typescript
const metrics = useMemo(() => ({
  totalQuotes: quotes.length,
  activeQuotes: quotes.filter(q => q.status === 'pending').length,
  conversionRate: (approved / total) * 100,
  monthlyVolume: quotes.reduce((acc, q) => acc + q.total_price, 0)
}), [quotes]);
```

---

## 10. 📄 GERAÇÃO DE PDF

### 10.1 Templates Disponíveis

- **Template Padrão** - Layout corporativo
- **Template Móveis** - Específico para móveis planejados
- **Templates Customizados** - Gerenciados via `PDFTemplatesManager`

### 10.2 Geração via N8N

```typescript
// WoodQuotationN8NService.ts
export async function generatePreviewQuotePDF(quoteId: string, settings: QuoteSettings) {
  // Envia para webhook N8N
  // Retorna URL do PDF gerado
}
```

---

## 11. ✅ CHECKLIST DE FUNCIONALIDADES

| Funcionalidade | Status | Observação |
|----------------|--------|------------|
| Listar orçamentos | ✅ | Filtro por empresa e tipo |
| Criar orçamento | ✅ | Wizard de 4 steps |
| Editar orçamento | ✅ | Apenas rascunhos editáveis |
| Excluir orçamento | ✅ | Soft delete |
| Aprovar orçamento | ✅ | Integração financeira |
| Rejeitar orçamento | ✅ | Atualiza status |
| Enviar para produção | ✅ | Cria ordem de produção |
| Baixar estoque | ✅ | Cria movimentação |
| Gerar PDF | ✅ | Via template ou N8N |
| Cadastrar cliente | ✅ | PF/PJ com atributos |
| Buscar do catálogo | ✅ | Paginação infinita |
| Produto manual | ✅ | Itens customizados |
| Realtime | ✅ | Atualização automática |

---

## 12. 📝 OBSERVAÇÕES TÉCNICAS

### 12.1 Padrões Utilizados

1. **React Query** - Gerenciamento de estado server-side
2. **Zustand** - Estado global (quando necessário)
3. **Views Updatable** - INSERT/UPDATE via views públicas
4. **RLS** - Row Level Security no Supabase
5. **TypeScript Strict** - Tipagem forte

### 12.2 Pontos de Atenção

1. **QuotationModule.tsx** tem ~1700 linhas - candidato a refatoração
2. **SalesQuotationDialog.tsx** tem ~2956 linhas - candidato a refatoração
3. Lógica de nicho (MOVEIS/MADEIRAS) duplicada em vários arquivos
4. Alguns campos de cliente ainda não sincronizados com tabela unificada

### 12.3 Dependências Críticas

```json
{
  "@tanstack/react-query": "^5.x",
  "@supabase/supabase-js": "^2.x",
  "@react-pdf/renderer": "^4.x",
  "date-fns": "^4.x"
}
```

---

## 13. 🎯 CONCLUSÃO

O módulo comercial do Barão dos Móveis é um sistema **robusto e funcional** que:

1. **Detecta automaticamente** o nicho (Móveis/Madeiras) pela empresa
2. **Gerencia orçamentos** com workflow completo de status
3. **Integra-se** com Financeiro, Produção e Estoque
4. **Atualiza em tempo real** via Supabase Realtime
5. **Gera PDFs** personalizados
6. **Cadastra clientes** completos (PF/PJ)

**Status Geral:** ✅ OPERACIONAL E FUNCIONAL

---

**Auditoria realizada em:** 28/01/2026  
**Método:** Análise de código-fonte e estrutura de banco  
**Próxima revisão:** Conforme necessidade

