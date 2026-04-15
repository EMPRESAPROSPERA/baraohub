

# Auditoria Completa: Fluxo Madeira → Estoque → Comercial → Produção

## Diagnóstico do Fluxo Atual

```text
FLUXO ESPERADO:
  1. Madeira Chega → 2. Cadastro Produto → 3a. DOF (com DOF) → 3b. Entrada direta (sem DOF)
       → 4. Estoque disponível → 5. Comercial cria Orçamento → 6. Aprova → Converte em Pedido
       → 7. Gera Ordem de Serviço (Produção) automaticamente

STATUS POR ETAPA:
  [1] Cadastro Produto ............ ✅ FUNCIONAL (11 produtos, vw_mod_stock_catalog_items)
  [2] DOF / Lotes ................. ✅ FUNCIONAL (UI completa, 0 lotes ativos agora)
  [3] Entrada Estoque sem DOF ..... ✅ FUNCIONAL (StockEntryPage + CreateStockEntryDialog)
  [4] Saída Estoque ............... ✅ FUNCIONAL (StockExitPage + CreateStockExitDialog)
  [5] Comercial - Orçamento ....... ⚠️ PARCIAL (4 drafts existem, mas usa QuotationModule legado)
  [6] Aprovação + Dedução ......... ⚠️ PARCIAL (lógica existe em QuotationModule.tsx mas depende de fluxo completo)
  [7] Conversão Pedido ............ ❌ NÃO IMPLEMENTADO
  [8] Geração OS Produção ......... ❌ NÃO IMPLEMENTADO (tabela mod_production.orders existe, 0 registros, UI placeholder)
```

## Detalhamento dos Problemas

### ETAPA 5 - Comercial (Orçamentos) — PARCIAL
- **QuotationModule.tsx** (893 linhas, legado) funciona com Supabase direto para `vw_mod_crm_proposals`
- **WoodQuotationModule.tsx** (refatorado, 168 linhas) é a versão nova mas está parcialmente conectada
- Existem **2 módulos paralelos** fazendo a mesma coisa — ambiguidade de qual está ativo na rota
- Os 4 orçamentos existentes estão todos em status `draft`
- O PDF generator foi reescrito recentemente (template idêntico ao modelo)

### ETAPA 6 - Aprovação — PARCIAL
- `handleApproveWithStockDeduction` existe no `QuotationModule.tsx` legado
- Faz: checkStock → executeDeduction → updateStatus('approved')
- **Falta**: Após aprovação, não há conversão para "Pedido" — o status muda mas nada mais acontece

### ETAPA 7 - Conversão Orçamento → Pedido — NÃO EXISTE
- Não existe campo `order_number` na view de proposals (apenas `quote_number`)
- Não existe lógica de converter `status: 'approved'` para `status: 'order'` ou similar
- Não existe trigger ou função que crie automaticamente algo na `mod_production.orders`

### ETAPA 8 - Produção (OS) — ESTRUTURA EXISTE, SEM INTEGRAÇÃO
- **Banco**: `mod_production.orders` tem campos `quote_id`, `mod_quote_id`, `customer_id`, `dof_lote_id`, `dof_number` — pronta para receber dados do orçamento
- **Frontend**: `ProducaoAlt.tsx` e `Producao.tsx` existem com CRUD completo (criar, pausar, retomar, finalizar, QC)
- **Problema**: Zero registros. Nenhum trigger/automação conecta aprovação do orçamento à criação da OS
- A view `vw_mod_production_orders` existe e o frontend consome dela

## O que Precisa Ser Construído

### 1. Fluxo "Aprovar Orçamento → Gerar Pedido" (PRIORIDADE ALTA)
- Adicionar status intermediário `approved` → `order` (ou `pedido`) na proposta
- Ao aprovar: deduzir estoque (já existe) + mudar status + gerar número de pedido
- Botão "Converter em Pedido" após aprovação

### 2. Fluxo "Pedido → Ordem de Serviço" (PRIORIDADE ALTA)
- Criar função/trigger que ao converter em pedido:
  - Insere registros em `mod_production.orders` com `mod_quote_id`, `customer_id`, `product_name`, `quantity`, `dof_lote_id`, `dof_number`
  - Um registro por item do orçamento
  - Status inicial: `pendente`
- Alternativa: botão manual na UI do comercial "Enviar para Produção"

### 3. Unificar Módulo de Orçamentos (PRIORIDADE MÉDIA)
- Decidir: usar `QuotationModule.tsx` (legado, 893 linhas, funcional) ou `WoodQuotationModule.tsx` (refatorado, 168 linhas, incompleto)
- Recomendo manter o legado como base e migrar gradualmente

### 4. Rota de Produção Madeiras (PRIORIDADE MÉDIA)
- `ProducaoModule.tsx` é placeholder ("em desenvolvimento")
- Precisa renderizar `ProducaoAlt.tsx` ou `Producao.tsx` (ambos funcionais)
- Verificar se rota `/producao` está ativa no AppShell

## Plano de Implementação

### Fase 1: Conversão Orçamento → Pedido
1. Adicionar coluna `order_number` na tabela base de propostas (se não existir)
2. Criar mutation `convertToOrder` que: gera número sequencial, muda status para `won`/`order`, registra data
3. Adicionar botão "Converter em Pedido" no `QuotationModule.tsx` (aparece quando status = `approved`)

### Fase 2: Pedido → Ordem de Serviço
1. Criar função `generate_production_orders_from_quote(quote_id)` — pode ser edge function ou lógica no frontend
2. Para cada item do orçamento: inserir em `mod_production.orders` com dados do cliente e produto
3. Incluir dados DOF (dof_lote_id, dof_number) quando disponíveis
4. Feedback visual: toast "X ordens de serviço criadas"

### Fase 3: Ativar Módulo Produção
1. Conectar `ProducaoModule.tsx` ao `ProducaoAlt.tsx` (que já funciona)
2. Verificar rota no AppShell
3. Garantir que as OS criadas aparecem filtradas por `hub_company_id`

### Fase 4: Testes E2E
1. Cadastrar produto → Entrada estoque → Criar orçamento → Aprovar → Converter pedido → Verificar OS na produção

## Secao Tecnica

```text
BANCO DE DADOS:

vw_mod_crm_proposals (Orçamentos)
  ├── id, quote_number, status, customer_id, amount_total
  ├── quote_type = 'wood' (Madeiras) | 'furniture' (Móveis)
  └── Falta: order_number, converted_at

vw_mod_crm_quote_items (Itens)
  ├── quote_id, product_id, product_name, quantity, unit_price, total_price
  └── dof_lote_id (já existe!)

mod_production.orders (Ordens de Serviço)
  ├── mod_quote_id, mod_customer_id, product_name, quantity
  ├── dof_lote_id, dof_number, dof_color_tag
  └── status: pendente → produzindo → quality_check → finalizado

FLUXO CORRIGIDO:
  Orçamento(draft) → Enviado(sent) → Aprovado(approved) + deduz estoque
    → Convertido em Pedido(won) + gera order_number
    → Cria N registros em mod_production.orders (1 por item)
    → Produção trabalha as OS → Quality Check → Finalizado
```

## Garantias
- NENHUM arquivo do Barão dos Móveis será alterado
- O `QuotationModule.tsx` legado será a base (já funcional em produção)
- Mudanças no banco usam migrations (não alteram dados existentes)
- Zero impacto nos 4 drafts existentes

