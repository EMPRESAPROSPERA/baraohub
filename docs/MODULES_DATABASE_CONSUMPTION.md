# 📊 Documentação de Consumo de Dados por Módulo

**Data:** Março 5, 2026
**Versão:** 1.0
**Status:** Completo

---

## 📑 Índice de Módulos

1. [COMERCIAL](#módulo-comercial) - Gestão de vendas, orçamentos, CRM
2. [OPERACIONAL](#módulo-operacional) - Catálogo, estoque
3. [GESTÃO](#módulo-gestão) - Relatórios, indicadores, gestão interna
4. [FINANCEIRO](#módulo-financeiro) - Contas a receber/pagar, faturas
5. [MARKETING](#módulo-marketing) - Campanhas, copywriting, criação de conteúdo
6. [AUTOMAÇÕES](#módulo-automações) - Workflows, integrações externas
7. [PLATAFORMA](#módulo-plataforma) - Atendimento, configurações, usuários

---

## 🔴 MÓDULO: COMERCIAL

**Responsabilidade:** Gerenciar vendas, orçamentos, leads, CRM

### 📋 Estrutura de Pastas
```
comercial/
├── crm/                    # Gestão de relacionamento com clientes
├── vendas/                 # Quotações, pedidos, vendas
├── marketing/              # Campanhas, copywriting
├── indicacoes/            # Leads/referências
├── pos-venda/             # Pós-venda
└── _base/                 # Componentes compartilhados
```

### 🗄️ Tabelas Consumidas

#### **1. Leads & Clientes (CRM)**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_crm_leads` | SELECT, INSERT, UPDATE | `useLeads()`, `useImportedLeads()` | Leads importados/criados |
| `mod_crm_customers` | SELECT, INSERT, UPDATE, DELETE | `useCustomers()` | Dados de clientes |
| `core_hub_companies` | SELECT | `useCompanyScope()` | Empresas (filtro multi-tenant) |

**Localização:**
- Hook: `src/modules/comercial/crm/nicho/madereira/hooks/useLeads.ts`
- Hook: `src/modules/comercial/_base/hooks/useImportedLeads.ts`

**Exemplo de Query:**
```typescript
const { data: leads } = useLeads({
  companyId: 'uuid-123',
  filters: { status: 'active' }
});
```

---

#### **2. Orçamentos (Wood Quotations)**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_sales_proposals` | SELECT, INSERT, UPDATE, DELETE | `useQuotationQueries()` | Propostas/orçamentos |
| `mod_sales_proposal_items` | SELECT, INSERT, UPDATE, DELETE | `useQuotationQueries()` | Itens de orçamentos |
| `mod_catalog_items` | SELECT | `useQuotationQueries()` | Produtos/madeira no catálogo |
| `mod_sales_quotations` | SELECT | `useWoodQuotes()` | Quotações específicas de madeira |
| `core_companies` | SELECT | Filtro RLS | Dados de empresas |

**Localização:**
- Hook Principal: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/hooks/useQuotationQueries.ts`
- Estado: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/hooks/useQuotationState.ts`
- Mutações: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/hooks/useQuotationMutations.ts`

**Fluxo de Dados:**
```
1. Carregamento:
   ├─ Fetch quotations: mod_sales_proposals (where quote_type = 'wood')
   ├─ Fetch items: mod_sales_proposal_items (para cada quotation)
   ├─ Fetch products: mod_catalog_items (todas disponíveis)
   └─ Fetch templates: templates view

2. Operações:
   ├─ CREATE: INSERT mod_sales_proposals + mod_sales_proposal_items
   ├─ UPDATE: UPDATE mod_sales_proposals (status, values)
   ├─ DELETE: DELETE mod_sales_proposals + items (cascata)
   └─ APPROVE: UPDATE status + CREATE production order
```

**Exemplo de Uso:**
```typescript
const { quotes, allWoodProducts } = useQuotationQueries({
  userCompany: 'company-uuid',
  isAdmin: true,
  companyData: { companyId: 'uuid' }
});
```

---

#### **3. Produtos & Catálogo**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_catalog_items` | SELECT | `useCatalogItems()`, `useWoodQuotes()` | Produtos do catálogo |
| `mod_catalog_categories` | SELECT | `useCategories()` | Categorias de produtos |
| `mod_catalog_product_variations` | SELECT | `useVariations()` | Variações de produtos |
| `mod_timber_species` | SELECT | `useWoodSpecies()` | Espécies de madeira |
| `mod_wood_calibers` | SELECT | Constants | Bitolas/calibres |

**Localização:**
- Hook: `src/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems.ts`

---

#### **4. Tags & Categorização**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_crm_tags` | SELECT, INSERT, UPDATE | `useTags()` | Tags para leads/clientes |
| `mod_crm_lead_tags` | SELECT, INSERT, DELETE | `useTags()` | Associação lead-tag |

**Localização:**
- Hook: `src/modules/comercial/indicacoes/_base/hooks/useTags.ts`

---

#### **5. Negócios & Oportunidades**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_crm_negocios` | SELECT, INSERT, UPDATE | `useNegocios()` | Oportunidades/negócios |
| `mod_crm_negocio_stages` | SELECT | Pipeline de vendas |

**Localização:**
- Hook: `src/modules/comercial/vendas/nicho/madereira/hooks/useNegocios.ts`

---

### 🔄 Fluxo Principal de Dados (Comercial)

```mermaid
graph TD
    A["Lead Import"] --> B["mod_crm_leads"]
    B --> C["Lead Qualification"]
    C --> D["Create Customer"]
    D --> E["mod_crm_customers"]
    E --> F["Create Quotation"]
    F --> G["mod_sales_proposals"]
    G --> H["Add Items"]
    H --> I["mod_sales_proposal_items"]
    I --> J["Approve"]
    J --> K["Create Production Order"]
    K --> L["mod_production_orders"]
```

---

## 🟡 MÓDULO: OPERACIONAL

**Responsabilidade:** Catálogo de produtos, gestão de estoque

### 📋 Estrutura
```
operacional/
├── catalogo/           # Catálogo de produtos
└── estoque/           # Gestão de estoque/inventário
```

### 🗄️ Tabelas Consumidas

#### **1. Catálogo & Produtos**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_catalog_items` | SELECT, INSERT, UPDATE, DELETE | `useCatalogItems()` | Produtos catalagados |
| `mod_catalog_categories` | SELECT, INSERT, UPDATE, DELETE | `useCategories()` | Categorias/nichos |
| `mod_product_variations` | SELECT, INSERT, UPDATE | `useVariations()` | Tamanhos, cores, etc |
| `mod_timber_species` | SELECT | `useWoodSpecies()` | Espécies de madeira |
| `mod_wood_calibers` | SELECT | Constants | Bitolas e dimensões |
| `mod_catalog_drafts` | SELECT, INSERT, UPDATE | `useCatalogDrafts()` | Rascunhos de produtos |

**Localização:**
- Hook: `src/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems.ts`
- Component: `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`

---

#### **2. Estoque & Inventário**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_estoque_movimentacoes` | SELECT, INSERT | `useStockMovements()` | Movimentações de estoque |
| `mod_estoque_saldos` | SELECT | `useStockBalance()` | Saldos por produto |
| `mod_estoque_lotes` | SELECT, INSERT, UPDATE | `useStockLots()` | Controle de lotes |
| `mod_catalog_items` | SELECT (stock_quantity) | | Quantidade em estoque |

**Localização:**
- Component: `src/modules/operacional/estoque/nicho/madereira/pages/Estoque.legacy.tsx`
- Hook: `src/modules/comercial/vendas/nicho/madereira/components/hooks/useDofBalance.ts`

**Fluxo de Estoque:**
```
1. Entrada:
   ├─ Compra de matéria-prima
   ├─ UPDATE mod_catalog_items (stock_quantity)
   └─ INSERT mod_estoque_movimentacoes

2. Saída:
   ├─ Ordem de produção aprovada
   ├─ DEDUCT mod_catalog_items (stock_quantity)
   └─ INSERT mod_estoque_movimentacoes

3. Consulta:
   ├─ SELECT stock_quantity FROM mod_catalog_items
   ├─ SELECT SUM FROM mod_estoque_movimentacoes
   └─ Saldo = inicial + entradas - saídas
```

---

## 🟠 MÓDULO: GESTÃO

**Responsabilidade:** Relatórios, indicadores, gestão interna

### 📋 Estrutura
```
gestao/
├── gestao/            # Gestão interna (atas, planos)
└── indicadores/       # Métricas e KPIs
```

### 🗄️ Tabelas Consumidas

#### **1. Indicadores & Métricas**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_sales_proposals` | SELECT | Agregação | Base para métricas de vendas |
| `mod_crm_customers` | SELECT, COUNT | Agregação | Contagem de clientes |
| `mod_crm_leads` | SELECT, COUNT | Agregação | Contagem de leads |
| `mod_production_orders` | SELECT | Agregação | Acompanhamento de produção |

**Localização:**
- Hook: `src/modules/plataforma/home/_base/hooks/useSalesMetrics.ts`
- Component: `src/modules/gestao/indicadores/nicho/madereira/components/CommercialIndicators.tsx`

**Exemplos de Métricas:**
```typescript
- Total de Vendas (MÊS/ANO)
- Ticket Médio
- Taxa de Conversão
- Quantidade de Leads
- Clientes Ativos
- Produção em Andamento
```

---

#### **2. Gestão Interna**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_atas` | SELECT, INSERT, UPDATE | `useAtas()` | Atas de reuniões |
| `mod_plano_acao` | SELECT, INSERT, UPDATE | `usePlanoAcao()` | Planos de ação |
| `mod_gestao_tarefas` | SELECT, INSERT, UPDATE | `useTarefas()` | Tarefas do dia-a-dia |

**Localização:**
- Component: `src/modules/gestao/gestao/nicho/madereira/gestao-interna/components/AtasTab.tsx`
- Component: `src/modules/gestao/gestao/nicho/madereira/gestao-interna/components/PlanoAcaoTab.tsx`

---

## 🔵 MÓDULO: FINANCEIRO

**Responsabilidade:** Contas a receber/pagar, faturas, pagamentos

### 🗄️ Tabelas Consumidas

#### **1. Contas a Receber**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_financeiro_contas_receber` | SELECT, INSERT, UPDATE | `useContasReceber()` | Contas a receber |
| `mod_financeiro_pagamentos` | SELECT, INSERT, UPDATE | `usePagamentos()` | Registros de pagamento |
| `mod_sales_proposals` | SELECT (total) | Link de origem | Origem das contas |

**Localização:**
- Component: `src/modules/financeiro/**`

---

#### **2. Contas a Pagar**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_financeiro_contas_pagar` | SELECT, INSERT, UPDATE | `useContasPagar()` | Despesas/contas |
| `mod_financeiro_despesas` | SELECT, INSERT | Categorização | Categorias de despesas |

---

#### **3. Condições de Pagamento**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `orcamentos_condicoes_pagamento` | SELECT | Referência | Termos de pagamento |

**Localização:**
- Component: `src/modules/financeiro/_base/components/PaymentTermsSelect.tsx`

---

## 🟣 MÓDULO: MARKETING

**Responsabilidade:** Campanhas, copywriting, análise de conteúdo

### 🗄️ Tabelas Consumidas

#### **1. Campanhas & Conteúdo**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_marketing_campaigns` | SELECT, INSERT, UPDATE | `useMarketingCampaigns()` | Campanhas ativas |
| `mod_marketing_posts` | SELECT, INSERT, UPDATE | `useMarketingPosts()` | Posts/conteúdo |
| `mod_marketing_support_materials` | SELECT, INSERT | `useSupportMaterials()` | Materiais de apoio |

**Localização:**
- Hook: `src/modules/comercial/marketing/nicho/madereira/hooks/useMarketingCampaigns.ts`

---

#### **2. AI Services (Integração n8n)**
| Serviço | Método | Descrição |
|---------|--------|-----------|
| Content Mining | POST | Análise de trends/conteúdo |
| Copywriter | POST | Geração de textos/copy |
| Creative Generator | POST | Geração de imagens/criativos |
| Strategy Generator | POST | Planejamento estratégico |

**Localização:**
- Service: `backend/src/marketing/services/`
- Backend Endpoint: `/api/marketing/content-mining`
- Backend Endpoint: `/api/marketing/copywriter`

**Fluxo AI:**
```
1. Usuário solicita (UI)
   └─ POST /api/marketing/{service}

2. Backend envia para n8n
   └─ n8n webhook trigger

3. n8n processa com IA
   └─ OpenAI / Claude API

4. Resultado salvo
   └─ INSERT mod_marketing_posts
   └─ INSERT mod_marketing_support_materials
```

---

#### **3. Calendário de Posts**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_marketing_calendar` | SELECT, INSERT, UPDATE | `usePostCalendar()` | Agenda de publicações |
| `mod_marketing_posts` | SELECT | Link | Posts agendados |

**Localização:**
- Component: `src/modules/comercial/marketing/nicho/madereira/components/PostCalendar.tsx`

---

## 🟢 MÓDULO: AUTOMAÇÕES

**Responsabilidade:** Workflows, integrações externas (Zapier, n8n)

### 🗄️ Tabelas Consumidas

#### **1. Integrações n8n**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_n8n_integrations` | SELECT, INSERT, UPDATE | `useN8nIntegrations()` | Configurações n8n |
| `mod_n8n_webhooks` | SELECT, INSERT | | Webhooks ativos |
| `core_integration_logs` | INSERT | | Histórico de execuções |

**Localização:**
- Service: `src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts`
- Hook: `src/core/helpers/getCompanyN8nIntegration.ts`

**Fluxos de Automação:**
```
1. Novo Lead:
   └─ Webhook n8n triggered
   └─ INSERT mod_crm_leads

2. Orçamento Aprovado:
   └─ n8n notification
   └─ Email ao cliente
   └─ UPDATE mod_sales_proposals

3. Produção Concluída:
   └─ Update inventory
   └─ Trigger notification
```

---

#### **2. Integrações Zapier**
| Componente | Descrição |
|-----------|-----------|
| Leads Import | Importar leads de formulários |
| Notification | Notificações de eventos |
| Sync | Sincronização bidirectional |

---

## 🔴 MÓDULO: PLATAFORMA

**Responsabilidade:** Núcleo da plataforma (autenticação, usuários, atendimento)

### 📋 Estrutura
```
plataforma/
├── atendimento/        # Chat, conversas, CRM integrado
├── configuracoes/      # Configurações de conta/empresa
├── home/              # Dashboard principal
└── [outros]/          # Módulos auxiliares
```

### 🗄️ Tabelas Consumidas

#### **1. Autenticação & Usuários**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `auth.users` | SELECT | `useAuth()` | Usuários do Supabase Auth |
| `core_profiles` | SELECT, INSERT, UPDATE | `useCompanyScope()` | Perfis de usuário |
| `core_hub_companies` | SELECT | RLS | Empresas do usuário |
| `core_user_companies` | SELECT | Mapping | Relação usuário-empresa |
| `core_roles` | SELECT | Enum | Papéis/roles disponíveis |

**Localização:**
- Hook: `src/core/hooks/useCompanyScope.ts`
- Hook: `src/core/systems/auth/hooks/useAuth.ts`

---

#### **2. Atendimento & Conversas**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_atendimento_conversations` | SELECT, INSERT, UPDATE | `useConversations()` | Conversas/chats |
| `mod_atendimento_messages` | SELECT, INSERT | `useMessages()` | Mensagens |
| `mod_atendimento_status` | SELECT, UPDATE | Estado | Status da conversa |
| `mod_communication_channels` | SELECT | Filtro | Canais (WhatsApp, email) |

**Localização:**
- Hook: `src/modules/plataforma/atendimento/_base/hooks/useConversations.ts`
- Service: `src/modules/plataforma/atendimento/_base/services/CommunicationProviderManager.ts`

**Fluxo de Atendimento:**
```
1. Mensagem Recebida:
   ├─ Via n8n webhook
   ├─ INSERT mod_atendimento_conversations
   └─ INSERT mod_atendimento_messages

2. Processamento:
   ├─ Detectar sender (cliente/empresa)
   ├─ Link com mod_crm_customers
   └─ UPDATE mod_atendimento_status

3. Resposta:
   ├─ Agente responde
   ├─ INSERT mod_atendimento_messages
   └─ POST para provider (WhatsApp/email)
```

---

#### **3. Configurações & Admin**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `core_hub_companies` | SELECT, UPDATE | `useCompanyScope()` | Dados da empresa |
| `core_settings` | SELECT, INSERT, UPDATE | `useSettings()` | Configurações globais |
| `mod_user_preferences` | SELECT, INSERT, UPDATE | `usePreferences()` | Preferências do usuário |

**Localização:**
- Component: `src/modules/plataforma/configuracoes/_base/pages/Configuracoes.tsx`

---

#### **4. Dashboard & Home**
| Tabela | Operações | Hooks/Services | Descrição |
|--------|-----------|------------------|-----------|
| `mod_sales_proposals` | SELECT (COUNT, SUM) | Agregação | Métricas de vendas |
| `mod_crm_leads` | SELECT (COUNT) | Agregação | Leads do período |
| `mod_production_orders` | SELECT | Agregação | Status produção |

**Localização:**
- Hook: `src/modules/plataforma/home/_base/hooks/useSalesMetrics.ts`
- Component: Dashboard principal

---

### 🔐 Segurança & Multi-Tenancy

#### **RLS (Row-Level Security)**
Todas as queries aplicam filtro automático:
```sql
WHERE hub_company_id = current_user_company_id
```

**Implementação:**
- Hook: `useCompanyScope()` extrai `companyId`
- Service: Todas as queries adicionam `.eq('hub_company_id', companyId)`
- Banco: RLS policies garantem isolamento

#### **Impersonation**
- Hook: `useImpersonation()` controla modo simulação
- Uso: Admin pode ver dados como outro usuário
- Isolamento: Ainda respeita hub_company_id

---

## 📊 Resumo de Tabelas Principais

| Tabela | Módulos | Operações | Registros |
|--------|---------|-----------|-----------|
| `mod_crm_leads` | Comercial | CRUD | ~10k-100k |
| `mod_crm_customers` | Comercial | CRUD | ~1k-10k |
| `mod_sales_proposals` | Comercial/Financeiro | CRUD | ~5k-50k |
| `mod_catalog_items` | Operacional/Comercial | CRUD | ~100-1k |
| `mod_estoque_movimentacoes` | Operacional | INSERT | ~10k-100k |
| `core_profiles` | Plataforma | CRUD | ~10-100 |
| `mod_atendimento_messages` | Plataforma | INSERT | ~100k-1M |

---

## 🔄 Fluxos de Dados Principais

### **Fluxo 1: Lead → Cliente → Orçamento → Venda**
```
1. Import Lead (Zapier/Form)
   └─ INSERT mod_crm_leads

2. Qualify Lead
   └─ UPDATE mod_crm_leads (status = 'qualified')

3. Create Customer
   └─ INSERT mod_crm_customers (from lead)

4. Create Quotation
   └─ INSERT mod_sales_proposals
   └─ INSERT mod_sales_proposal_items

5. Approve Quotation
   └─ UPDATE mod_sales_proposals (status = 'approved')
   └─ INSERT mod_production_orders
   └─ DEDUCT mod_catalog_items (stock)

6. Invoice & Payment
   └─ INSERT mod_financeiro_contas_receber
   └─ INSERT mod_financeiro_pagamentos
```

### **Fluxo 2: Atendimento & Suporte**
```
1. Mensagem Recebida (n8n)
   └─ INSERT mod_atendimento_conversations
   └─ INSERT mod_atendimento_messages

2. Buscar Contexto
   └─ SELECT mod_crm_customers (email match)
   └─ SELECT mod_sales_proposals (recent)

3. Resolver
   └─ Agent responde
   └─ UPDATE mod_atendimento_status

4. Feedback
   └─ INSERT satisfaction score
   └─ UPDATE customer profile
```

### **Fluxo 3: Marketing & Conteúdo**
```
1. User Solicita Conteúdo
   └─ POST /api/marketing/copywriter (to n8n)

2. n8n + IA
   └─ Call OpenAI/Claude

3. Salvar Resultado
   └─ INSERT mod_marketing_posts
   └─ INSERT mod_marketing_support_materials

4. Agendar Publicação
   └─ INSERT mod_marketing_calendar
   └─ n8n trigger em horário

5. Publicar
   └─ POST para Social Media (via n8n)
   └─ UPDATE status
```

---

## 🛠️ Ferramentas & Integrações

### **Supabase (Database)**
- Postgres com RLS policies
- Realtime para atualizações
- Edge Functions para serverless

### **n8n (Workflow Automation)**
- Webhooks para eventos
- Integrações com IA (OpenAI, Claude)
- Notificações (email, WhatsApp)

### **Zapier**
- Import de leads
- Formulários externos
- Sincronização com CRM

### **React Query (Frontend)**
- Cache de dados
- Sincronização automática
- Refetch em intervalo

---

## 📈 Performance & Otimizações

### **Índices Críticos**
```sql
-- Leads por empresa
CREATE INDEX idx_crm_leads_company ON mod_crm_leads(hub_company_id, created_at);

-- Propostas por empresa
CREATE INDEX idx_sales_proposals_company ON mod_sales_proposals(hub_company_id, status);

-- Estoque por produto
CREATE INDEX idx_catalog_stock ON mod_catalog_items(hub_company_id, stock_quantity);

-- Mensagens por conversa
CREATE INDEX idx_atendimento_messages_conversation ON mod_atendimento_messages(conversation_id);
```

### **Queries Otimizadas**
- Usar views para agregações complexas
- Paginar grandes datasets (1000+ registros)
- Cache com React Query (5-10 min stale time)
- Lazy load de tabelas relacionadas

---

## 🔍 Troubleshooting

### **Problema: Dados não carregam**
```
1. Verificar useCompanyScope() - companyId é válido?
2. Verificar hook parameters - todas as props passadas?
3. Verificar RLS - usuário tem acesso à empresa?
4. Verificar network - request está chegando?
```

### **Problema: Dados antigos aparecem**
```
1. Força invalidar cache:
   queryClient.invalidateQueries({ queryKey: ['leads'] })
2. Verifica React Query timing (staleTime)
3. Verifica hook dependencies no useEffect
```

### **Problema: Erro de Permissão**
```
1. Verifica role do usuário (admin, user, guest)
2. Verifica RLS policy na tabela
3. Verifica hub_company_id match
4. Verifica JWT token válido
```

---

## 📚 Referências

- **Supabase Docs:** https://supabase.com/docs
- **React Query:** https://tanstack.com/query
- **n8n Docs:** https://docs.n8n.io/
- **Project README:** `/docs/README.md`

---

**Documento Gerado:** 5 Março 2026
**Versão:** 1.0 - Completo
**Próxima Atualização:** Quando houver mudanças nos fluxos de dados
