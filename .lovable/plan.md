# Auditoria diagnóstica — Comercial / Barão das Madeiras

## Escopo executado

- Somente diagnóstico read-only.
- Nenhum arquivo foi alterado.
- Nenhuma migration, RLS, regra de banco ou schema foi alterado.
- Nada do Barão dos Móveis foi modificado.

## Conclusão curta

Os orçamentos existem no banco e a camada Supabase está acessível. A causa mais forte para “não aparecer no frontend” é um erro de contrato no render da tabela de Madeiras: o componente envia a função `renderCell` com os parâmetros invertidos em relação ao que `ModuleDataTable` chama. Resultado: a tabela pode receber os registros, mas as células renderizam `null`, ficando visualmente vazias.

## Evidências do banco

### Dados existem

Consulta read-only confirmou:

```text
public.vw_mod_crm_proposals
hub_company_id = ca5a72d0-55af-4367-bb99-255b2c43c580
quote_type = wood
TOTAL = 60 orçamentos
```

Distribuição encontrada para Madeiras:

```text
wood / draft     = 44
wood / sent      = 7
wood / won       = 6
wood / approved  = 2
wood / cancelled = 1
TOTAL wood       = 60
```

Também existem clientes vinculados:

```text
60 orçamentos com customer_id
7 clientes distintos
7 clientes encontrados na view de clientes
```

### Permissões não parecem ser a causa

Verificações read-only confirmaram:

```text
vw_mod_crm_proposals      anon/authenticated SELECT = true
vw_mod_crm_quote_items    anon/authenticated SELECT = true
vw_mod_crm_customers      anon/authenticated SELECT = true
vw_mod_stock_catalog_items anon/authenticated SELECT = true
```

Schemas base também têm uso liberado:

```text
public        usage = true
mod_crm       usage = true
mod_comercial usage = true
```

Tabelas/views base usadas pela view também têm leitura para `anon` e `authenticated`, incluindo:

```text
mod_crm.mod_crm_quotes
mod_crm.mod_crm_quote_items
mod_crm.customers
mod_comercial.orcamentos_propostas
mod_comercial.orcamentos_itens
```

Logs Postgres recentes filtrados por `vw_mod_crm_proposals`, `vw_mod_crm_quote_items` e `permission denied` não retornaram erro relevante.

## Fluxo frontend auditado

### 1. Rota comercial

`/comercial/orcamentos/lista` entra pelo módulo comercial e carrega o layout unificado:

- `src/modules/comercial/CommercialModuleFacade.tsx`
- `src/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx`

Os logs da preview confirmam:

```text
[CommercialFacade] Roteando para nicho: MADEIRAS usando Layout Unificado
[Comercial] Módulo de Orçamentos Ativo: companyCode MADEIRAS
```

### 2. SalesModule Madeiras

Arquivo:

```text
src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx
```

Pontos importantes:

- Detecta Madeiras com `isMadeirasCompany(...)`.
- Resolve `resolvedCompanyId` pela lista de empresas.
- Chama `useWoodQuotes(isWood, resolvedCompanyId)`.
- Passa `quotes`, `companyId`, `searchTerm` e `isLoading` para `WoodQuotationModule`.

### 3. Hook de orçamentos Madeiras

Arquivo:

```text
src/modules/comercial/vendas/nicho/madereira/hooks/useWoodQuotes.ts
```

Ele chama:

```text
SalesRepository.list({
  page: 1,
  pageSize: 100,
  companyId: userCompany,
  type: 'wood'
})
```

Ou seja: o filtro esperado é correto para Madeiras.

### 4. Repositório

Arquivo:

```text
src/modules/comercial/vendas/shared/repositories/SalesRepository.ts
```

Para `type: 'wood'`, o código força fallback direto Supabase:

```text
if (!HAS_BACKEND || params.type === 'wood') {
  return SupabaseSalesFallback.list(params);
}
```

A query usa:

```text
vw_mod_crm_proposals
.eq('hub_company_id', companyId)
.eq('quote_type', 'wood')
```

Esse filtro bate com os 60 registros existentes no banco.

## Causa provável principal no frontend

### Erro de assinatura entre `WoodQuotationTable` e `ModuleDataTable`

Arquivo consumidor:

```text
src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/components/WoodQuotationTable.tsx
```

A função foi definida assim:

```text
(item, colId) => { ... }
```

Mas o componente base chama assim:

```text
renderCell(col.id, item)
```

Arquivo base:

```text
src/core/ui/Layout/module-ui/ModuleDataTable.tsx
```

Trecho auditado:

```text
renderCell(col.id, item)
```

Impacto prático:

- `WoodQuotationTable` acha que o primeiro argumento é o orçamento.
- Na verdade, recebe o ID da coluna, como `number`, `customer`, `total`, etc.
- `colId` recebe o objeto do orçamento.
- O `switch` das colunas não encontra coluna válida.
- O render retorna `null`.
- Visualmente, a tabela parece vazia mesmo quando há dados.

Este é o melhor candidato para explicar “os orçamentos não aparecem” sem envolver banco, RLS ou falta de registros.

## Problema visual secundário

### Rodapé da tabela mostra contagem errada

Arquivo:

```text
src/core/ui/Layout/module-ui/ModuleDataTable.tsx
```

`totalCount` tem default `0`.

Em Madeiras, `WoodQuotationTable` passa `data={quotes}`, mas não passa `totalCount`.

Impacto:

```text
Mostrando 1 a 0 de 0 itens
```

Isso não necessariamente significa que o array está vazio. Significa que a tabela recebeu dados, mas o contador total ficou com o default `0`.

Esse problema reforça a percepção de lista vazia.

## Problema estrutural secundário

### Seleção duplicada

`WoodQuotationTable` adiciona uma coluna manual `select` e também passa a prop `selection` para `ModuleDataTable`.

O `ModuleDataTable` já cria sua própria coluna de seleção quando recebe `selection`.

Impacto provável:

- Coluna de seleção duplicada ou inconsistente.
- Não é a causa principal dos orçamentos sumirem, mas agrava renderização/UX da tabela.

## Pontos descartados como causa primária

### Banco vazio

Descartado. Existem 60 orçamentos `wood` da empresa Madeiras.

### `quote_type` errado nos registros principais

Descartado para a lista principal. Os registros Madeiras estão com `quote_type = wood`.

### `hub_company_id` errado nos registros principais

Descartado para a empresa correta. Os 60 registros estão em:

```text
ca5a72d0-55af-4367-bb99-255b2c43c580
```

que corresponde a:

```text
Barão das Madeiras / code MADEIRAS
```

### Falta de GRANT/Data API

Descartado pelos checks de privilégio.

### Erro recente no Postgres logs

Não apareceu erro relevante de permission denied ou view no filtro auditado.

## Observação sobre rede/browser

O snapshot de rede disponível não retornou chamada filtrável por `proposals`, mas o console da preview mostrou:

```text
[SalesRepository] Usando fallback Supabase direto
```

Isso indica que o caminho de fallback foi acionado. A ausência no snapshot de rede não muda a conclusão principal, porque a incompatibilidade de renderização foi encontrada estaticamente no código e explica a tela vazia mesmo com dados.

## Correção cirúrgica recomendada, caso você aprove depois

Sem tocar em banco, Móveis, RLS, schema ou layout global:

1. Ajustar apenas `WoodQuotationTable.tsx` para a função receber os argumentos na ordem correta:

```text
(columnId, item)
```

em vez de:

```text
(item, columnId)
```

2. Passar `totalCount={quotes.length}` para `ModuleDataTable`, para o rodapé parar de mostrar `0 itens` quando há dados.

3. Remover a duplicidade da seleção somente dentro da tabela de Madeiras, se necessário, mantendo o comportamento de seleção existente.

## Escopo de uma futura correção

A correção deve ficar restrita a:

```text
src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/components/WoodQuotationTable.tsx
```

Não há necessidade de alterar:

- banco de dados;
- Supabase policies;
- views;
- hooks globais;
- módulo Móveis;
- `ModuleDataTable` global;
- módulo Atendimento;
- arquitetura compartilhada.
