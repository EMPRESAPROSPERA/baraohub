

# Plano: Barão das Madeiras - Produção sem CRM Interno

## Contexto

O CRM Kanban/Funis **ja esta oculto** na interface (tabs comentadas em `Comercial.tsx`). Porem, existem dependencias residuais que podem causar erros em producao. O CRM externo sera usado, mas o cadastro de clientes (`useCustomers`) continua necessario para o modulo de Orcamentos.

## O que sera feito

### 1. Remover referencia visual ao CRM no subtitulo
**Arquivo**: `src/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx`
- Linha 208/242: Alterar "Gestao de Vendas e CRM" para "Gestao de Vendas"
- Remover import do `CRMKanban` (linha 18) ja que esta comentado no JSX

### 2. Remover botao "Enviar para CRM" dos Orcamentos
**Arquivo**: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/components/WoodQuotationActions.tsx`
- Remover/ocultar a opcao "Enviar para CRM" no dropdown de acoes do orcamento (linhas 106-112), ja que o CRM e externo

### 3. Garantir views criticas existam no banco
Criar migration para as views que o modulo de Vendas/Orcamentos e Financeiro usam ativamente:
- `vw_mod_crm_customers` - usada por `useCustomers.ts` para selecao de clientes nos orcamentos (verificar se ja existe no banco)
- `vw_mod_crm_proposals` / `vw_mod_crm_quote_items` - usadas pelo WoodQuotationModule
- `vw_mod_finance_payment_terms` - usada para condicoes de pagamento

Executar query de verificacao antes de criar qualquer view.

### 4. Limpar hooks CRM nao utilizados
Remover imports e codigo morto de hooks que dependem de views CRM nao essenciais:
- `useNegocios` (deals/negocios) - nao usado com CRM oculto  
- `useUpdateLeadStage` - referencia `vw_mod_comercial_crm_deals` que pode nao existir
- `useImportedLeadsToNegocios` (multiplas copias) - usa `.schema('mod_crm')` incorretamente

### 5. Publicar o build
Apos as correcoes, o usuario precisa clicar em **Publish → Update** para atualizar o build em producao.

## O que NAO sera alterado
- Nenhum arquivo em `src/modules/comercial/crm/nicho/corretora/` (Barao dos Moveis)
- Nenhuma tabela/view do schema `mod_crm` sera deletada
- O `useCustomers.ts` continua ativo (necessario para orcamentos)
- Nenhum componente do Barao dos Moveis sera tocado

## Secao Tecnica

```text
Comercial.tsx (Madeiras)
├── Indicadores ✅ (ativo)
├── Orcamentos ✅ (ativo) → depende de useCustomers (vw_mod_crm_customers)
├── CRM Kanban ❌ (ja comentado - sera limpo)
├── Atendimento ❌ (ja comentado)
├── Contatos ❌ (ja comentado)
└── Templates ❌ (ja comentado)
```

Views necessarias para operacao:
- `vw_mod_crm_customers` → cadastro de clientes (orcamentos)
- `vw_mod_crm_proposals` → propostas/orcamentos
- `vw_mod_crm_quote_items` → itens dos orcamentos
- `vw_mod_finance_payment_terms` → condicoes de pagamento

