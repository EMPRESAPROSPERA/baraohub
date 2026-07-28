## O que a verificação no banco mostrou

Antes de apagar qualquer coisa, investiguei os 101 "excedentes" de despesas. Eles **não são duplicatas de importação**:

- A trava de idempotência **já existe**: índice `ux_cash_entries_company_source_ref` em `mod_finance.cash_entries (hub_company_id, source_ref)`. Consultei duplicidade por essa chave: **0 grupos, 0 excedentes**. Reimportar o mesmo extrato não duplica nada hoje.
- A edge function `finance-import-batch` já faz checagem prévia + `upsert(onConflict, ignoreDuplicates)`, e `useBatchImport` ainda filtra localmente antes de enviar.
- Os 39 grupos "iguais" se dividem em:
  - **16 grupos na mesma empresa** com `source_ref` distintos (sufixo sequencial `-1`, `-2`, …): são linhas realmente repetidas no extrato. Ex.: 25/03 "FOLHA CHEQUE" R$ 1,00 × 50 (tarifa por folha de talão), 11/06 idem × 10, "CHEQUE DEVOLVIDO" R$ 30 × 3. Apagar isso **quebraria a conciliação bancária**.
  - **23 grupos em empresas diferentes** (Madeiras `ca5a72d0…` e Móveis `f7e8d9c0…`), cada uma na **sua própria conta Sicredi** (`3b3ae590…` vs `3a601ad3…`), importadas em datas diferentes. Só 24 `source_ref` coincidem entre as duas empresas, e são descrições genéricas ("ADIANT. DEPOSITANTE", "FOLHA CHEQUE", "EXCLUSAO CCF") que cada empresa paga separadamente.

**Conclusão:** não há 101 despesas a excluir. Uma limpeza em massa aqui apagaria lançamentos legítimos e desbalancearia o caixa das duas empresas.

## O que ainda é um risco real

A chave `BRAD-<data>-<valor>-<seq>-<hash(descricao+documento)>` (em `bradescoParser.ts`) **não inclui o saldo nem o número da linha do arquivo**. Consequência: se o cliente importar dois arquivos com períodos sobrepostos (ex.: extrato de março e depois um extrato março+abril), as linhas de março repetidas geram a mesma chave e são corretamente ignoradas — ok. Mas se o arquivo vier com ordem diferente ou com uma linha a mais no meio, o contador `seq` desloca e a mesma transação pode entrar de novo com `seq` diferente. Esse é o único cenário em que duplicata real pode aparecer.

## Plano proposto

### 1. Endurecer a chave de importação (previne o cenário de deslocamento)
Arquivo: `src/modules/financeiro/contas/utils/bradescoParser.ts`
- Incluir no hash o **saldo da linha** (quando presente no extrato) além de descrição + documento.
- Manter o contador `seq` apenas como desempate final, contado por `(data, valor, descricao, documento, saldo)` em vez de por `(data, valor)` — isso torna o `seq` estável mesmo com linhas novas no meio do arquivo.
- Chaves antigas continuam válidas (não altero registros existentes); apenas importações futuras usam a chave mais forte.

### 2. Tela de revisão pré-importação (decisão fica com o usuário, não automática)
Arquivo: `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx`
- Antes de gravar, exibir um bloco "Possíveis duplicatas" listando linhas do arquivo que batem com lançamentos já existentes por **data + valor + descrição** (não só por `source_ref`), com checkbox por linha (importar / ignorar).
- Mostrar contadores no resumo: importadas, ignoradas por chave idêntica, marcadas como suspeitas.

### 3. Painel de auditoria de duplicatas na aba Manutenção
Arquivo novo: `src/modules/financeiro/contas/components/DuplicateEntriesReview.tsx`, plugado em `Financeiro.tsx` (aba **Manutenção**, junto de `ClassificationReviewQueue`)
- Lista grupos de lançamentos com mesma data + valor + descrição **dentro da empresa ativa**, mostrando `source_ref`, conta bancária e origem.
- Permite excluir individualmente os que o usuário confirmar como duplicata — nada em massa, nada automático.
- Filtra pela empresa ativa via `effectiveCompanyId`, respeitando o isolamento multi-tenant.

### Escopo e limites
- **Nenhum DELETE em massa** será executado. Se depois de ver o painel você quiser remover um conjunto específico, faço com base na sua confirmação.
- Nenhuma mudança de schema é necessária (o índice único já existe).
- Nada é tocado em Barão dos Móveis além de leitura na tela compartilhada de Financeiro — o painel é somente-leitura + exclusão manual disparada pelo usuário, sem alterar fluxos do nicho congelado.
- Cores seguem o padrão da empresa ativa (verde Madeiras / azul Móveis) via tokens já existentes.

Se preferir, posso rodar antes um relatório exportável (CSV) com os 39 grupos para você validar com o extrato físico do banco, e só depois construir os itens 2 e 3.
