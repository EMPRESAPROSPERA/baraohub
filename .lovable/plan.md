# Manual PDF + IA de Funções no Dashboard Madeiras

## Escopo
Adicionar dois botões na seção "Módulos do Sistema" do dashboard, **visíveis apenas quando a empresa selecionada for Barão das Madeiras**. Sem mudanças em banco, RPCs, RLS ou no fluxo Móveis.

## Arquivos a criar

1. **`public/manual-operacional-barao-das-madeiras.pdf`**
   - Gerado via script Python (reportlab) com identidade visual Madeiras (verde/escuro), capa, sumário e 15 seções (Introdução → FAQ) conforme o briefing.
   - QA visual obrigatório (converter páginas em imagem e revisar antes de entregar).

2. **`src/modules/plataforma/home/_base/components/MadeirasHelpActions.tsx`**
   - Container com dois botões em layout flex, posicionado ao lado do `<h3>Módulos do Sistema</h3>`.
   - Botão **Manual de Instruções PDF** (ícone `FileText`): abre `/manual-operacional-barao-das-madeiras.pdf` em nova aba (`<a target="_blank" download>`).
   - Botão **IA de Funções** (ícone `Sparkles`): abre o modal da IA.
   - Estilo verde/glass alinhado ao tema Madeiras.

3. **`src/modules/plataforma/home/_base/components/MadeirasAIFunctionsModal.tsx`**
   - `Dialog` central com header "Assistente Operacional Madeiras".
   - Lista de chips de sugestões rápidas (Como criar orçamento, gerar PDF, cadastrar produto, usar DOF, lançar estoque, ver financeiro, cadastrar fornecedor).
   - Histórico de conversa (estado local `useState`, reset ao fechar).
   - Input + botão Enviar.
   - Cada resposta do assistente vem com botão "Copiar resposta" (`navigator.clipboard`).
   - Fallback: "Ainda não encontrei essa função no manual…".

4. **`src/modules/plataforma/home/_base/data/madeirasHelpKnowledge.ts`**
   - Array de entradas `{ id, intents: string[], keywords: string[], answer: string }` cobrindo: login, dashboard, clientes (PF/PJ), orçamentos, PDF, aprovação, OS/produção, produtos, estoque (entrada/saída/ajuste), DOF (cadastro/FIFO/saída), logística, fornecedores, financeiro (receita/despesa/fluxo/parcelas), gestão interna, marketing, RH.
   - Função `findAnswer(query: string)`: normaliza (lowercase, sem acentos), pontua por contagem de keywords/intents batidas, retorna a melhor entrada acima de um limiar mínimo, ou `null` para o fallback.

## Arquivo a alterar

5. **`src/modules/plataforma/home/_base/pages/Home.tsx`** (linhas 381-384)
   - Trocar o wrapper do `<h3>` por um `flex items-center justify-between flex-wrap gap-3`.
   - Renderizar `<MadeirasHelpActions />` à direita do título, **condicional**: só monta se `selectedCompany?.code === COMPANY_CODES.MADEIRAS` (importando de `@/core/constants/companies`).

## Detecção de empresa
Reutiliza `selectedCompany` já calculado via `useCompanyScope` no Home (linha 65). Garante que Móveis nunca vê os botões.

## IA — design da busca local
- Sem rede, sem AI Gateway nesta versão.
- Normalização: `str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')`.
- Score = (keywords batidas × 2) + (intents batidas × 3). Limiar ≥ 2.
- Resposta em passo a passo (markdown simples renderizado como texto pré-formatado dentro de uma `Card`, sem dependência nova).

## Validação
- `npm run typecheck` e `npm run build`.
- QA do PDF (pdftoppm + inspeção página por página).
- Conferência visual no preview em `/home` com empresa Madeiras (botões aparecem) e Móveis (não aparecem).

## Não escopo
- Sem migrations, sem edge functions, sem alteração de RLS/RPCs/views.
- Sem mexer em qualquer componente Móveis.
- Sem refator do dashboard além do wrapper do título.
