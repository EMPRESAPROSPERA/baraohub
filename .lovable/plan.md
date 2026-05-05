## Causa raiz (auditada)

Consultei a view `vw_core_hub_companies` no banco e ela **não tem coluna `name`** — possui apenas `legal_name` e `trade_name`:

```
id, org_group_id, legal_name, trade_name, cnpj, code, company_type,
tax_regime, timezone, status, metadata, created_at, updated_at
```

No `QuotationModule.tsx` (linha 828-832), `handleGeneratePDF` faz:

```ts
.select('cnpj, name, trade_name, legal_name, metadata')
```

O `name` inexistente faz o PostgREST devolver erro 400, `dbCompany` vem `null` e o código lança `"Não foi possível carregar as informações da empresa."` — exatamente a mensagem do toast de erro reportado pela usuária.

Esse bug afeta os 3 pontinhos de **ambos os nichos**, mas só ficou visível agora em Móveis porque em Madeiras o template customizado às vezes consegue renderizar antes de bater nesse trecho (não — na real, o trecho roda antes; pode ter passado despercebido).

## Correção pontual

Arquivo único: `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

1. Remover `name` do `.select(...)` — manter apenas colunas que existem: `cnpj, trade_name, legal_name, metadata`.
2. Ajustar o fallback de `currentCompanyName` para usar apenas `trade_name → legal_name → label do nicho` (Móveis ou Madeiras).

## Riscos

- **Madeiras**: ZERO. A query passa a funcionar (antes falhava silenciosamente também). O fallback de nome respeita o nicho.
- **Móveis**: corrige exatamente o erro reportado.
- Sem migração, sem mudança de schema, sem alteração em outros arquivos.

## Validação esperada

Clicar nos 3 pontinhos → ícone PDF em Móveis: gera o PDF com items normalizados (correção anterior já aplicada) e nome de empresa carregado corretamente, sem o erro "Não foi possível carregar as informações da empresa."
