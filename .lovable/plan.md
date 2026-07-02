# Fix: NotFoundError ao editar DOF (Barão das Madeiras)

## Causa raiz (confirmada por leitura de código)

`DofLotesPage.tsx` e `DofLotesList.tsx` montam o dialog de edição assim:

```tsx
{loteToEdit && (
  <EditDofLoteDialog
    open={!!loteToEdit}
    onOpenChange={(open) => {
      if (!open) {
        setLoteToEdit(null);      // desmonta imediato
        queryClient.invalidateQueries(...);
      }
    }}
    lote={loteToEdit}
  />
)}
```

Ao fechar, `setLoteToEdit(null)` desmonta o `EditDofLoteDialog` **antes** do Radix concluir a remoção do portal (o `EditDofLoteDialog` ainda contém dois sub-diálogos: `AddStockPiecesDialog` e o `AlertDialog` de peça em `DofLotePiecesSection`). O Radix tenta então `removeChild` em nós já removidos pelo React → `NotFoundError` → o ErrorBoundary exibe a tela vermelha vista no print. Padrão reproduzível a cada edição.

## Correção (mínima e cirúrgica)

Manter o dialog **sempre montado** enquanto a página vive, deixando o Radix controlar mount/unmount pelo `open`. Diferir a limpeza do `loteToEdit` para depois da animação de saída (~200 ms) e só então invalidar caches.

### Arquivos alterados (2)

1. **`src/modules/operacional/estoque/nicho/madereira/components/dof/DofLotesPage.tsx`** (linhas 257–270)
   - Remover a guarda `{loteToEdit && ...}`.
   - Renderizar o `<EditDofLoteDialog>` sempre; passar `lote={loteToEdit}` só quando existir (usar um fallback vazio ou renderizar somente quando `loteToEdit` — mantendo, porém, o dialog controlado exclusivamente por `open`).
   - No `onOpenChange(false)`: fechar via `open=false` e usar `setTimeout(() => setLoteToEdit(null), 200)` antes de invalidar as queries.

   Padrão final:
   ```tsx
   <EditDofLoteDialog
     open={!!loteToEdit}
     onOpenChange={(open) => {
       if (!open) {
         setTimeout(() => {
           setLoteToEdit(null);
           queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
           queryClient.invalidateQueries({ queryKey: ['dof-products'] });
           queryClient.invalidateQueries({ queryKey: ['dof-pieces'] });
         }, 200);
       }
     }}
     lote={loteToEdit}
   />
   ```

2. **`src/modules/operacional/estoque/nicho/madereira/components/dof/DofLotesList.tsx`** (linha 145)
   - Aplicar exatamente o mesmo padrão do item 1.

3. **`src/modules/operacional/estoque/nicho/madereira/components/dof/EditDofLoteDialog.tsx`** (ajuste defensivo, opcional dentro do mesmo fix)
   - Guardar internamente contra `lote` nulo: `if (!lote) return null;` logo no início do componente, para que o `open=false + lote=null` transitório não quebre `defaultValues`.

## Fora de escopo (não será tocado)

- Nenhuma alteração em Móveis (freeze respeitado).
- Nenhuma alteração em RLS, hooks (`useUpdateDofLote`, `useDofPieces`, etc.), schemas, tipos, `AddStockPiecesDialog`, `DofLotePiecesSection`, tabela `DofLotesTable`, banco de dados ou edge functions.
- Nenhum refactor global de padrão de diálogos em outros módulos.

## Validação

1. Abrir Estoque → aba DOF → editar um lote → alterar campo → salvar. Fechar sem erro.
2. Editar lote, abrir "Lançar peças" (sub-dialog), fechar sub-dialog, fechar Edit. Sem erro.
3. Editar lote, excluir uma peça via confirm AlertDialog, fechar Edit. Sem erro.
4. Repetir edição 3× seguidas: sem tela vermelha, sem `NotFoundError` no console.
5. Confirmar que Móveis (rota /moveis/...) e o restante do Financeiro seguem inalterados.
