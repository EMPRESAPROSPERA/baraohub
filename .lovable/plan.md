## Objetivo

Fazer o assistente "IA de Funções" do Barão das Madeiras:
1. Aceitar somente perguntas relacionadas às funções do sistema.
2. Recusar perguntas fora de escopo (clima, esportes, política, programação geral, conselhos pessoais, etc.) com uma resposta curta e educada.
3. Sempre orientar o usuário de volta para os tópicos suportados (orçamento, estoque, DOF, financeiro, produção, RH, etc.).

Nada será alterado no Barão dos Móveis, no banco, em RPCs, RLS ou rotas. Mudança 100% local no arquivo de conhecimento e no modal.

## Escopo da mudança

Apenas dois arquivos:
- `src/modules/plataforma/home/_base/data/madeirasHelpKnowledge.ts`
- `src/modules/plataforma/home/_base/components/MadeirasAIFunctionsModal.tsx`

## Lógica de validação (resumo)

Camada 1 — Lista de palavras claramente fora de escopo (early reject):
- Ex.: `clima`, `tempo`, `futebol`, `politica`, `eleicao`, `receita de`, `piada`, `namoro`, `bitcoin`, `chatgpt`, `codigo`, `programacao`, `traduz`, `musica`, `filme`, `noticia`, `horoscopo`.
- Se a pergunta contiver qualquer um desses termos e NÃO contiver nenhuma palavra do vocabulário do sistema, retorna recusa.

Camada 2 — Vocabulário do sistema (in-scope tokens):
- Conjunto derivado dos `intents` + `keywords` de todas as entradas + termos extras: `barao`, `madeiras`, `sistema`, `modulo`, `hub`, `tela`, `botao`, `cadastro`, `relatorio`, `usuario`, `permissao`.
- Se a pergunta tem ≥ 1 token desse conjunto → considerada in-scope, segue para `findAnswer`.

Camada 3 — Comprimento mínimo:
- Perguntas com menos de 2 caracteres alfabéticos → pede para reformular.

Camada 4 — Sem match suficiente:
- Se passou nas camadas mas `findAnswer` retorna `null` (in-scope mas tópico não coberto) → resposta atual `FALLBACK_ANSWER` (mantida).

## Mensagens

Resposta de recusa (off-topic), curta:
> "Sou o assistente do Barão das Madeiras e respondo apenas sobre funções do sistema (orçamentos, produtos, estoque, DOF, financeiro, produção, logística, RH, marketing). Reformule sua pergunta nesse contexto."

Resposta de pergunta vazia/curta demais:
> "Não entendi. Descreva em uma frase o que você quer fazer no sistema, ex: 'como aprovar um orçamento'."

## Detalhes técnicos

Em `madeirasHelpKnowledge.ts`:
- Exportar `OFF_TOPIC_TERMS: string[]` e `IN_SCOPE_VOCABULARY: Set<string>` (este último construído uma vez a partir de `knowledge`).
- Exportar `OFF_TOPIC_ANSWER` e `TOO_SHORT_ANSWER`.
- Nova função `classifyQuery(query): { kind: "empty" | "off_topic" | "in_scope" }` aplicando as camadas 1–3.
- `findAnswer` permanece igual.

Em `MadeirasAIFunctionsModal.tsx`, dentro de `ask()`:
1. `classifyQuery(q)` → se `empty` envia `TOO_SHORT_ANSWER`, se `off_topic` envia `OFF_TOPIC_ANSWER` (com `title: "Fora do escopo"`).
2. Senão, segue o fluxo atual (`findAnswer` → resposta ou `FALLBACK_ANSWER`).
3. Comportamento dos chips de sugestão e histórico não muda.

## Verificação manual

Após implementação, testar no modal:
- "Como criar orçamento?" → resposta atual (in-scope).
- "Qual o tempo amanhã?" → recusa.
- "Me conte uma piada" → recusa.
- "Quanto é 2+2?" → recusa.
- "asdf" → pedido de reformular.
- "Como cadastrar fornecedor?" → resposta atual.
- "Como funciona o estoque do Móveis?" → in-scope (contém "estoque"), cai no fallback ou resposta de estoque (aceitável; não é off-topic).

Sem alterações no Móveis, no banco, em rotas ou em qualquer outro módulo.
