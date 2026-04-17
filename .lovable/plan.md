

## Recomendação: Edge Function + external_ref único

A **melhor solução** é a combinação completa já desenhada — não há escolha a fazer entre alternativas, pois cada correção resolve um problema independente. Sem qualquer uma delas, a importação continua quebrada.

### Por que é a melhor

| Problema | Sem correção | Com correção |
|---|---|---|
| View não-atualizável | 100% das inserções falham | Edge function insere direto na base table |
| `external_ref` colidente | Tarifas/PIX repetidos viram "duplicados" | Counter por (data,valor,desc) garante unicidade |
| Erros invisíveis | Toast só diz "319 falhas" | Dialog mostra mensagem real de cada erro |
| Plano de contas | Usuário acha que é obrigatório | Copy explícito "opcional, edite depois" |

### Trade-offs considerados e descartados

- **Criar INSTEAD OF rule na view** em vez de edge function: exigiria migration no schema + grants para `authenticated`. Mais arriscado (mexe em objeto compartilhado) e mais lento (1 round-trip por linha em vez de 1 por lote).
- **Expor schema `mod_finance` via PostgREST**: viola memória `mod-rh-schema-exposure` (schemas de módulo ficam protegidos; acesso via view ou edge function).
- **Manter `external_ref` atual e relaxar dedupe**: criaria duplicatas reais em reimportações legítimas. Counter é mais correto.

## Implementação (4 arquivos)

### 1. `supabase/functions/finance-import-batch/index.ts` — NOVA
- Recebe `{ payloads: ImportPayload[] }`
- Valida JWT via `getClaims()`, extrai `userId`
- Verifica que `userId` tem acesso ao `hub_company_id` (consulta `core.core_user_companies`)
- Insere em `mod_finance.transactions` usando `service_role`
- Retorna `{ inserted, failed, errors: [{ref, message}] }`

### 2. `src/modules/financeiro/contas/utils/bradescoParser.ts`
Trocar geração do `externalRef` para usar **counter por (data, valor, descricao)**:
```ts
const key = `${dataIso}-${valorAbs.toFixed(2)}-${descricao}`;
const seq = (counters.get(key) ?? 0) + 1;
counters.set(key, seq);
externalRef = `BRAD-${dataIso}-${valorAbs.toFixed(2)}-${seq}-${hashStr(descricao+documento)}`;
```
Reimportar o mesmo arquivo gera as mesmas chaves → dedupe contra banco continua funcionando.

### 3. `src/modules/financeiro/contas/hooks/useBatchImport.ts`
- Trocar `supabase.from('vw_mod_finance_transactions').insert()` por `supabase.functions.invoke('finance-import-batch', { body: { payloads: batch } })`
- Acumular `inserted/failed/errors` do retorno da função
- Manter dedupe local contra `existingRefs` carregados da view (somente leitura)

### 4. `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx`
- Botão "Ver detalhes" no toast/painel pós-import → abre Dialog com tabela `ref | mensagem` (primeiros 50)
- Texto na seção plano de contas: "Opcional — você poderá categorizar cada lançamento depois"

## Escopo NÃO alterado
Madeiras, auth, RLS, schema do banco, outras telas do Financeiro, parser PagBank.

## Verificação
1. Reimportar `extrato_19-2.xls` → 371 inseridos · 0 falhas
2. Reimportar de novo → 0 inseridos · 371 duplicados
3. Lançamentos visíveis em Lançamentos/Dashboard/DRE/Fluxo
4. Madeiras `/financeiro` sem regressão

