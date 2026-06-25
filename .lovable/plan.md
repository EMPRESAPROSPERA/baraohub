## Causa-raiz

`useCreateDofLote.ts` (linhas 66-68) lança erro client-side quando `stockDistribution` está vazio, mesmo após a UI ter sido habilitada para “Finalizar sem rastreio”. O hook nunca chega a chamar o Supabase, então o DOF não é cadastrado como pendente.

Schema, RLS e view foram auditados e estão OK para o INSERT sem distribuição.

## Correção cirúrgica (1 arquivo, escopo Madeiras)

**Arquivo:** `src/modules/operacional/estoque/nicho/madereira/hooks/useCreateDofLote.ts`

1. Remover o `throw` das linhas 66-68 (`!stockDistribution?.length`).
2. Garantir que, quando `stockDistribution` for vazio/undefined:
   - O bloco de validação de volume balanceado (linhas 119-129) é pulado (já é condicional — manter).
   - O bloco de criação de cargas/movimentações/saldos (a partir da linha 232) é pulado (já é condicional — manter).
   - O lote é gravado com `current_quantity: 0` e `status: 'ativo'` (já é o default do `insertData`).
3. Ajustar o `onSuccess` (linhas 442-447) para não exibir toast de sucesso “distribuído” quando 0 — o dialog já emite o `toast.warning` de “sem rastreio”, então basta não duplicar mensagens conflitantes (deixar o sucesso somente quando `distributed > 0`; quando = 0, não emitir toast aqui).

## Não-objetivos (fora do escopo)

- Não mexer em schema, RLS, views ou triggers.
- Não alterar a UI do dialog — o aviso âmbar, o botão “Finalizar sem rastreio” e o `toast.warning` pós-criação já estão corretos.
- Não mexer em nada de Móveis (módulo congelado).
- Não alterar `useUpdateDofLote`, `useDofPieces` ou demais hooks.

## Validação após a correção

1. Abrir “Registrar Nova Carga DOF” em Madeiras (`app.grupoobarao.com.br/produtos/estoque`).
2. Preencher etapas 1 e 2, pular etapa 3 (Distribuição) sem adicionar peças.
3. Etapa 4: clicar “Finalizar sem rastreio”.
4. Conferir:
   - Toast âmbar “Carga DOF registrada SEM rastreio…”
   - `SELECT id, dof_number, current_quantity, status FROM mod_erp_stock_dof_lotes ORDER BY created_at DESC LIMIT 1;` deve mostrar o lote recém-criado com `current_quantity = 0` e `status = 'ativo'`.
   - O lote aparece na listagem com saldo zero, pronto para receber peças depois em “Peças do Lote”.
