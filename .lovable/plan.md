

## Causa-raiz
1. **Parser por coordenadas Y** (`pagbankParser.ts`) é frágil para o layout do relatório: linhas têm timestamp `13:08`, NSU 11-12 dígitos e Código de Transação UUID. O regex `\b(\d{6,12})\b` confunde NSU com fragmentos do horário/UUID.
2. **Filtro de canceladas** existe (`SKIP_KEYWORDS`), mas linhas como "Cancelada R$ 55,00 R$ 0,00 R$ 0,00" às vezes escapam (taxa=0, líquido=0 deveria ser descarte por regra de negócio).
3. **Preview** (`UnifiedRow`) não exibe bruto / líquido / diferença / % desconto lado a lado para auditoria visual.
4. **Conciliação**: hoje grava só receita (líquido) ou receita+despesa (bruto+taxa). Falta marcar como "a receber" quando o status PagBank é Aprovada mas o crédito ainda não caiu (parcelado). Para conciliação real, todo lançamento precisa do `external_ref` único (NSU) que já é usado pelo `useBatchImport` para deduplicar.

## Correções (cirúrgicas, só PagBank)

### 1. Parser robusto (`pagbankParser.ts`)
- Trocar abordagem por linha-Y por **detecção de transação iniciada por timestamp** `dd/mm/yyyy HH:MM`.
- NSU = primeiro número de 11-12 dígitos após o UUID de transação (regex `[A-F0-9]{8}-[A-F0-9]{4}-...`).
- Status detectado explicitamente: "Aprovada" | "Cancelada" | "Negada".
- **Descartar** linhas com status ≠ Aprovada OU `valorLiquido <= 0`.
- Os **3 últimos valores monetários** da linha são, na ordem: bruto, taxa, líquido (validado por `|bruto - taxa - líquido| < 0.01`).
- Manter campo `tipo` (Crédito/Débito), `bandeira`, `parcelas` (extrair "Parcelado Nx").

### 2. Preview enriquecido (`ImportadorExtratoBancario.tsx`)
Na aba PagBank, adicionar 3 colunas na tabela de preview:
- **Bruto** (R$)
- **Líquido** (R$)
- **Desconto** (R$ diferença + % calculado: `taxa/bruto*100`)

Totalizadores no rodapé: Σ bruto, Σ líquido, Σ taxa, % médio ponderado.

### 3. Conciliação
Manter as 2 estratégias atuais (`liquido` | `bruto-taxa`) e **adicionar** flag automática:
- `external_ref` = `PAGB-{NSU}` (já existe) → permite o `useBatchImport` deduplicar contra `source_ref` em `vw_mod_finance_transactions`.
- `document_number` recebe o NSU (facilita busca manual).
- `description` passa a incluir parcelas: `"PagBank Mastercard 10x NSU 041051106948"`.

### 4. Validação visual (sem alteração de schema)
Banner no topo da aba mostrando: `X aprovadas | Y canceladas (descartadas) | Total bruto R$ ... | Total líquido R$ ... | Taxa total R$ ... (Z%)`.

## Arquivos tocados
- `src/modules/financeiro/contas/utils/pagbankParser.ts` — reescrita do parser (mantém assinatura `parsePagBankPdf` + interface `PagBankSale` adicionando `parcelas?: number`).
- `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx` — colunas extras na tabela PagBank, banner de totais, descrição enriquecida.

## Escopo NÃO alterado
- Modo Extrato Bancário (Bradesco): zero mudança.
- Madeiras, RLS, schema, edge function `finance-import-batch`, hook `useBatchImport`.
- Tema azul Móveis preservado.

## Validação
- Upload do PDF do exemplo (Barão dos Móveis, 01/03→14/04): deve listar **~33 vendas Aprovadas**, descartar 4 Canceladas. Total bruto ≈ R$ 78.625, líquido ≈ R$ 73.337, taxa ≈ R$ 5.288 (~6,7%).
- Importar com estratégia `bruto-taxa`: gera 1 receita + 1 despesa por venda; dashboard reflete imediatamente; reimportar mesmo PDF → 100% duplicados.
- Madeiras: zero impacto.

## Risco
Baixo. Parser tem fallback por contagem de valores; UI muda só na aba PagBank.

