# Diagnóstico: tela “Ocorreu um erro inesperado na aplicação”

A tela do print é o **fallback do `ErrorBoundary` global** (`src/core/ui/components/ErrorBoundary.tsx`, montado em `src/app/providers.tsx` / `src/main.tsx`). Ele significa que **algum componente lançou uma exceção durante o render** e o React abortou a árvore inteira — não é especificamente `/configuracoes`: qualquer rota cai aí.

## Por que não dá pra apontar a causa exata agora

O `ErrorBoundary` só mostra a stack quando `process.env.NODE_ENV === 'development'`. Como o preview do Lovable roda build de produção, a mensagem real está escondida. O `console.error('Error Boundary caught an error:', error, errorInfo)` que ele dispara não apareceu no snapshot de console que recebi (foi feito antes do crash). Sem o texto do erro qualquer “correção” é chute.

## Plano (mínimo, em 2 passos, escopo cirúrgico)

### Passo 1 — Tornar o erro visível (1 arquivo, ~3 linhas)
Editar **somente** `src/core/ui/components/ErrorBoundary.tsx`:

- Remover o guard `process.env.NODE_ENV === 'development'` do bloco de detalhes, mantendo o bloco recolhido por padrão dentro de um `<details>` para não poluir UX.
- Incluir `error.name`, `error.message` e as primeiras linhas de `error.stack` no `<pre>`.
- Continuar logando no `console.error` (já existe).

Nada além disso muda no projeto — sem mexer em Móveis, banco, RLS, rotas, layouts ou `/configuracoes`.

Com isso, no próximo refresh você verá o erro real (ex.: `TypeError: Cannot read properties of undefined (reading 'xyz')` em `arquivo:linha`) e me manda o print. Aí eu identifico o ponto exato.

### Passo 2 — Corrigir a causa raiz
Definido só após ver a mensagem real. Hipóteses já mapeadas, em ordem de probabilidade, **sem alterar nada até confirmar**:

1. **Schema drift em `Configuracoes.tsx`** — a página lê/grava em `vw_core_profiles` assumindo coluna `name`, mas a view só tem `first_name` + `last_name`. Confirmado por consulta ao banco.
2. **`useCompanyScope` / `ensureCompanySync`** disparando antes de a sessão estabilizar e jogando `undefined` em algum consumer.
3. **`isGroupAdmin`** comparando string crua `'admin_grupo'` em vez de usar `mapAnyRoleToCoreRole`, mascarando admin de Móveis e podendo invalidar queries dependentes.
4. **`activeCompanyId = null`** quebrando handlers de integração quando `hub_company_id` é nulo (caso da Thalia).

## O que NÃO entra neste plano

- Nenhuma migração de banco.
- Nada em Móveis (módulo congelado em 26/04).
- Nenhum refactor do AuthContext, layout, sidebar, rotas ou módulos.
- Nada de “limpar localStorage” às cegas — esse padrão derruba sessão.

## Confirmação que preciso de você

Posso aplicar **apenas o Passo 1** (expor a mensagem do erro no fallback) para a gente ver o erro real e atacar a causa certa? É uma mudança isolada e reversível.
