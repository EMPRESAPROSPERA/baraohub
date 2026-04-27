## Objetivo

Deixar o arquivo `extrato_20.xls` (Sicredi, Barão das Madeiras, conta 0723/81256-2, período 01/03/2026 a 18/04/2026) pré-carregado dentro da aba **Extrato Bancário** da tela `Financeiro → Importar Extrato` da Madeiras. O usuário só precisa abrir, escolher a conta bancária e clicar em **Importar**.

## Validações já feitas

- O arquivo é um `.xls` Excel binário válido (771 linhas, planilha "Extrato").
- Cabeçalho na linha 8: `Data | Descrição | Documento | Valor (R$) | Saldo (R$)`.
- O parser atual de `ImportadorExtratoBancario.tsx` já reconhece esse layout (testado com o `xlsx` do projeto).
- Detecção automática de PIX, TED, Boleto, IOF, Tarifa, Cheque etc. já funciona com os documentos `PIX_CRED`, `PIX_DEB`, `VE`, `CX`, `C32521344` desse extrato.
- A tabela de destino (`mod_finance.transactions` via view) e o RLS por `hub_company_id` já estão corretos.
- A conta bancária Sicredi já existe no sistema (confirmado por você).

## Riscos identificados (e mitigação)

1. **Linhas finais "Valores das operações…" e blocos sem data válida (linhas 766–769 do arquivo)**: hoje seriam descartadas porque não passam no `parseDate`/`!dataCell`, mas vou adicionar um filtro explícito que ignora qualquer linha cuja `Data` não case com `DD/MM/YYYY`. Evita ruído silencioso.
2. **Linha "Saldo Anterior"**: já é ignorada pelo parser.
3. **Risco zero para Móveis**: a alteração é restrita à variante `nicho/madereira` (`ImportadorExtratoBancario.tsx` da Madeiras) e ao arquivo público novo. Nenhum import compartilhado com Móveis é tocado.
4. **Banco**: nenhuma migration. Nenhuma RPC. Nenhuma RLS. Nenhuma alteração de schema.

## Mudanças

### 1. Adicionar o arquivo ao `public/`
- `public/extratos/sicredi-madeiras-mar-abr-2026.xls` ← cópia de `extrato_20.xls`.

### 2. Pequeno ajuste defensivo no parser (Madeiras only)
Arquivo: `src/modules/financeiro/contas/nicho/madereira/components/ImportadorExtratoBancario.tsx`

- Em `handleFileUpload`, validar que `dataCell` é uma data `DD/MM/YYYY` antes de aceitar a linha. Linhas sem data válida (rodapé do extrato) são puladas.
- Nenhum outro comportamento muda.

### 3. Botão "Carregar extrato Sicredi mar–abr/2026"
Arquivo: mesmo componente acima.

- Adicionar botão acima do `<Input type="file">` com label `Carregar extrato Sicredi (mar–abr/2026)`.
- Ao clicar: faz `fetch('/extratos/sicredi-madeiras-mar-abr-2026.xls')`, transforma em `File` e chama o mesmo fluxo já existente de parse (`handleFileUpload` reaproveitado via função interna refatorada — sem mudar a lógica).
- Toast informa quantas transações foram identificadas (igual ao upload manual).
- Botão fica visível em qualquer empresa, mas o componente em si só é renderizado dentro do nicho Madeiras (variante `nicho/madereira`) — Móveis não é impactado.

### 4. Texto auxiliar
- Pequena nota: "Lembre-se de selecionar a conta bancária Sicredi 0723 / 81256-2 antes de importar."

## Fora de escopo (não vou mexer)

- `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx` (variante genérica usada por outros nichos, incluindo Móveis se aplicável).
- `ImportadorFinanceiroCompleto.tsx` (orquestrador com abas — não precisa mudar).
- Banco de dados, edge functions, RLS, views.
- Qualquer arquivo de Móveis.

## Validação final

1. Build OK.
2. Em Madeiras → Financeiro → Importar Extrato → aba **Extrato Bancário** aparece o botão novo.
3. Clicar no botão pré-carrega o extrato e mostra ~750 transações detectadas.
4. Selecionar conta Sicredi, clicar Importar → lançamentos vão para `mod_finance.transactions` da Madeiras.
5. Em Móveis a tela continua igual (sem botão, sem efeito colateral).