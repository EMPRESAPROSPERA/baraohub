

# Plano: Importação dos extratos PagBank e Bradesco no Financeiro do Barão dos Móveis

## Objetivo
Permitir importar de forma estável os 2 arquivos enviados:
- `extrato_19.xls` → extrato bancário tradicional (Bradesco)
- `PagBank_..._detalhado.pdf` → relatório de vendas da maquininha PagBank

Sem travar a tela, sem importar duplicado, e respeitando isolamento da empresa MOVEIS.

## Diagnóstico (resumo)
- O importador atual (`ImportadorExtratoBancario.tsx`) só aceita .xls/.xlsx/.csv com layout “Data + Descrição + Valor”.
- O `.xls` do Bradesco é compatível, mas hoje o componente lê o arquivo na thread principal (pode travar) e não tem deduplicação.
- O PDF do PagBank não é suportado: o conteúdo é vendas de adquirente (bruto, taxa, líquido, status) e exige parser próprio + lógica de 2 lançamentos por venda (receita bruta + despesa da taxa).

## Solução proposta

### 1. Importador unificado com 2 modos
Estender `ImportadorExtratoBancario.tsx` (Móveis usa o mesmo componente) com seleção de tipo:
- Modo A: “Extrato bancário” (xls/xlsx/csv) — fluxo atual, melhorado
- Modo B: “Relatório PagBank” (pdf) — novo parser

### 2. Modo A — Extrato bancário (Bradesco `.xls`)
- Manter parser `XLSX.read` mas mover para Web Worker (`xlsx-parser.worker.ts`) para não travar a UI em arquivos grandes.
- Pré-visualização em tabela paginada (50 linhas por vez) com checkbox por linha.
- Detecção automática de cabeçalho “Data / Histórico / Documento / Valor / Saldo”.
- Inferência entrada/saída pelo sinal do valor.
- Ignorar linhas de saldo, totais e cabeçalhos repetidos.

### 3. Modo B — PagBank `.pdf`
- Adicionar `pdfjs-dist` (já comum no projeto) para extrair texto do PDF.
- Criar `pagbankParser.ts` que:
  - Lê o texto página a página
  - Identifica blocos por data (“14/04/2026 - …”)
  - Para cada venda extrai: data, NSU, bandeira, tipo (crédito/débito/pix), status, valor bruto, taxa, valor líquido
  - Descarta linhas “Cancelada”, “Estornada”, totais diários e rodapés
- Para cada venda válida, gerar **2 lançamentos** opcionais (configurável por checkbox no topo):
  - Receita = valor bruto (categoria “Vendas Cartão / PagBank”)
  - Despesa = taxa (categoria “Taxas de Adquirente”)
  - OU lançamento único de receita líquida (1 linha por venda) — escolha do usuário antes de confirmar.

### 4. Anti-travamento (UX)
- Parsing em Web Worker (não bloqueia render).
- Inserção em **lotes de 50 linhas** via `Promise` sequencial com barra de progresso (`x / total`).
- Botão “Cancelar importação” que aborta o loop entre lotes.
- Toast só no final (sucesso/erro consolidado), não por linha.

### 5. Anti-duplicação
- Adicionar coluna lógica `external_ref` no payload de inserção:
  - Bradesco: `BRAD-{data}-{valor}-{hash(descricao)}`
  - PagBank: `PAGB-{NSU}`
- Antes do INSERT, consultar `vw_mod_finance_transactions` por `hub_company_id + external_ref` no período do arquivo e pular os já existentes.
- Mostrar no resumo: “X importados, Y ignorados (já existentes)”.

### 6. Pré-requisitos no banco (verificar antes da 1ª importação real)
- Conta bancária “Bradesco” cadastrada para MOVEIS (para o extrato).
- Conta/categoria “PagBank” cadastrada para MOVEIS (para o relatório de cartão).
- Categorias do plano de contas: “Vendas Cartão”, “Taxas de Adquirente”.
- Regra `INSTEAD OF INSERT` da view `mod_finance.vw_mod_finance_transactions` válida para MOVEIS (já é padrão Madeiras; só confirmar).
- Campo `external_ref` no payload da view (se a coluna não existir na base, a regra precisará aceitá-la ou armazenar em `description`/`document_number` como fallback).

### 7. Escopo do que NÃO será alterado
- Nada do nicho Madeiras.
- Nada da lógica de RLS multi-tenant.
- Nada do componente `ModuleDataToolbar` ou roteamento.
- Sem refatoração global de Financeiro.

## Arquivos a alterar / criar
- Alterar: `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx`
- Criar: `src/modules/financeiro/contas/workers/xlsx-parser.worker.ts`
- Criar: `src/modules/financeiro/contas/utils/pagbankParser.ts`
- Criar: `src/modules/financeiro/contas/utils/bradescoParser.ts`
- Criar: `src/modules/financeiro/contas/hooks/useBatchImport.ts` (loop em lotes + cancelamento + dedupe)
- Possível migração: garantir coluna `external_ref` (ou usar `document_number`) na regra INSERT da view de transações para MOVEIS.

## Verificação obrigatória após implementar
1. Login em `/auth/moveis` e ir para Financeiro → Importar.
2. Importar `extrato_19.xls`: ver pré-visualização, escolher conta Bradesco, confirmar; sem travar; resumo correto.
3. Reimportar o mesmo `.xls`: deve dizer “0 novos, N ignorados (duplicados)”.
4. Importar `PagBank_..._detalhado.pdf`: ver pré-visualização das vendas, escolher modo (bruto+taxa OU líquido), confirmar; sem travar.
5. Reimportar o mesmo PDF: 0 novos.
6. Conferir lançamentos no extrato do Financeiro com data, valor e descrição corretos.
7. Confirmar que Madeiras continua importando normalmente (não-regressão).

## Pergunta única que preciso antes de implementar
Como você quer tratar o relatório PagBank por padrão:
- (a) 2 lançamentos por venda: receita bruta + despesa da taxa (recomendado para conciliação contábil), ou
- (b) 1 lançamento por venda com o valor líquido (mais simples, mas perde visibilidade da taxa)?

