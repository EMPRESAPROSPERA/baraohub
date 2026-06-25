## Objetivo

Permitir o cadastro de carga DOF **sem distribuir as peças no estoque**, exibindo um aviso claro de que o lote ficará **sem rastreabilidade individual** e com **restrição de quantidade** (o saldo só será movimentado quando as peças forem cadastradas depois).

Escopo cirúrgico: apenas o diálogo `CreateDofLoteDialogRefactored.tsx` do nicho Madeiras. Nenhuma alteração em banco, edge functions, RLS, hooks, schemas, ou no nicho Móveis.

## Mudanças

**Arquivo único:** `src/modules/operacional/estoque/nicho/madereira/components/dof/CreateDofLoteDialogRefactored.tsx`

1. **Etapa 4 (Finalização) deixa de exigir distribuição**
   - Remover o bloqueio `stockDistribution.length === 0` em `setActiveTab` (target index 3) e em `onSubmit`.
   - O usuário pode ir para Finalização e enviar mesmo com `stockDistribution.length === 0`.

2. **Botão "Finalizar e Registrar"**
   - Remover `stockDistribution.length === 0` da condição `disabled`.
   - Quando não houver distribuição, alterar o rótulo para **"Finalizar sem rastreio"** e usar cor de aviso (âmbar) em vez de verde, deixando óbvio que é o caminho com restrição.

3. **Aviso claro de restrição (novo bloco visual)**
   - Em `renderDistribuicao()` e em `renderFinalizacao()`, quando `stockDistribution.length === 0`, exibir um `Alert` (cor âmbar) com texto:
     > **Liberado com restrição de quantidade.** Você pode salvar este DOF sem distribuir as peças agora, mas o lote ficará **sem rastreabilidade individual** até que as peças sejam cadastradas. O volume total será registrado, porém o saldo por produto **só será movimentado depois** que as peças forem adicionadas em "Peças do Lote". Recomendado para registro emergencial; para rastreio completo, distribua agora.

4. **Indicador de etapas (`renderStepIndicator`)**
   - Tornar a etapa "Finalização" alcançável sem distribuição: a regra `idx === 3` deixa de exigir `stockDistribution`, mantendo só `isGeneralInfoComplete && isDocumentsComplete && !!speciesId`.

5. **Toast de sucesso diferenciado**
   - Após `createMutation.mutateAsync`, se `stockDistribution.length === 0`, usar `toast.warning("Carga DOF registrada sem rastreio. Cadastre as peças depois para liberar o saldo por produto.")` em vez do `toast.success` atual.

## Fora de escopo

- **Banco, RLS, triggers, hooks (`useCreateDofLote`), schemas Zod** — não tocados. O backend já aceita `stockDistribution` opcional (o código atual passa `undefined` quando vazio).
- **Móveis** — congelado, nenhuma mudança.
- **Tabela de lotes, edição, exclusão, peças** — sem alteração.
- **Etapas 1, 2 e 3** — continuam com as mesmas validações; só a transição para a 4 e o submit ficam mais permissivos.

## Validação

- Build limpo (`tsgo`).
- Fluxo manual no preview Madeiras:
  - Preencher infos básicas + documentos, **pular distribuição**, ir para Finalização → aviso âmbar visível, botão "Finalizar sem rastreio" habilitado, submit grava o lote, toast de aviso aparece.
  - Mesmo fluxo **com** distribuição → comportamento atual preservado (botão verde "Finalizar e Registrar", toast de sucesso).
