

# Plano: Barao dos Moveis - Auditoria e Producao (CRM Externo)

## Resumo

O Barao dos Moveis usara CRM externo (mesmo padrao do Madeiras). O foco e garantir que o modulo de Orcamentos funcione sem o backend NestJS, e que nenhum codigo do Madeiras seja alterado.

## Problemas Identificados

### P0 - Orcamentos nao funcionam
- `useFurnitureQuotes.ts` usa `SalesRepository` que depende de `VITE_API_URL`
- Sem o backend configurado, TODAS as chamadas sao bloqueadas pelo interceptor `BackendNotConfiguredError`
- `SalesQuotationDialog.tsx` tambem usa `SalesRepository.create` diretamente
- **Resultado**: Modulo comercial do Moveis completamente inoperante

### P1 - CRM ja esta oculto (OK)
- As tabs CRM/Kanban/Atendimento/Contatos ja estao comentadas no `Comercial.tsx` compartilhado
- Hooks CRM (`useUpdateLeadStage`, `useImportedLeadsToNegocios`) ja estao stubados
- **Nenhuma acao necessaria aqui**

## Plano de Execucao

### Etapa 1: Criar fallback Supabase em `useFurnitureQuotes.ts`
Adicionar logica condicional: quando `HAS_BACKEND` for false, buscar orcamentos diretamente via Supabase nas views `vw_mod_crm_proposals` + `vw_mod_crm_quote_items`, filtrando por `hub_company_id` e `quote_type = 'furniture'`. Manter o caminho atual do `SalesRepository` intacto para quando o backend estiver disponivel.

### Etapa 2: Criar fallback Supabase em `SalesQuotationDialog.tsx`
Substituir chamadas a `SalesRepository.create` por insercao direta no Supabase (via `vw_mod_crm_proposals`) quando `HAS_BACKEND` for false. Incluir tambem update e delete via Supabase.

### Etapa 3: Criar fallback no `QuotationModule.tsx` (Moveis)
Este componente tambem usa queries Supabase diretas em algumas partes (via `TABLES`). Verificar que todas as tabelas referenciadas existem e que as operacoes CRUD funcionam.

### Etapa 4: Verificar views criticas no banco
Confirmar existencia de:
- `vw_mod_crm_proposals` (ja existe)
- `vw_mod_crm_quote_items` (ja existe)
- `vw_mod_crm_customers` (criada na etapa anterior)
- `vw_mod_finance_payment_terms` (criada na etapa anterior)

Se faltar alguma view necessaria para o QuotationModule, criar via migration.

### Etapa 5: Validacao TypeScript + Build
Rodar `tsc --noEmit` para garantir zero erros apos as alteracoes.

## Garantias de Isolamento

- **NAO** alterar `useWoodQuotes.ts` (Madeiras em producao)
- **NAO** alterar `WoodQuotationModule` ou seus sub-componentes
- **NAO** alterar nada em `src/modules/comercial/crm/nicho/corretora/`
- **NAO** alterar `Comercial.tsx` (CRM ja oculto para ambas empresas)
- Apenas `useFurnitureQuotes.ts`, `SalesQuotationDialog.tsx` e `QuotationModule.tsx` serao modificados

## Secao Tecnica

```text
Fluxo atual (QUEBRADO):
  SalesModule → useFurnitureQuotes → SalesRepository → api.get('/sales') → BLOQUEADO

Fluxo corrigido:
  SalesModule → useFurnitureQuotes → if HAS_BACKEND ? SalesRepository : Supabase direto → OK
```

