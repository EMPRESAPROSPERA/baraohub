

## Diagnóstico

Em `src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts` (linhas 310–320), quando o dialog abre **sem `quotationToEdit`**, o reset do formulário só acontece se a empresa mudou:

```ts
} else {
   if (lastCheckedCompanyId.current !== userCompany) {
       lastCheckedCompanyId.current = userCompany || null;
       const savedDraft = localStorage.getItem(DRAFT_KEY);
       if (savedDraft) setShowResumeAlert(true);
       else resetFormToDefaults();
   }
}
```

Como o `userCompany` nunca muda entre aberturas, a condição falha e o `resetFormToDefaults()` **não roda**. O state antigo (cliente, itens, datas) permanece da abertura anterior. Por isso, ao clicar em "Novo Orçamento", aparece o cliente do orçamento anterior.

Há ainda um agravante: o `QuotationModule.tsx` mantém uma segunda instância do `SalesQuotationDialog` (linha 1066) usada para edição. Quando o dialog do `SalesModule` (sem `quotationToEdit`) abre depois, herda o último estado do hook compartilhado pelo módulo.

## Correção (cirúrgica, escopo Móveis/Madeiras dialog)

### Arquivo único: `src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts`

Ajustar o `useEffect` de inicialização (linhas 262–325) para garantir reset toda vez que o dialog abrir em modo "novo":

- Quando `open === true` e **não houver `quotationToEdit`**:
  - Se houver rascunho salvo → mostrar `showResumeAlert`.
  - Caso contrário → **sempre** chamar `resetFormToDefaults()` (cliente, itens, form, `selectedCustomerId`, `reservedQuote`).
- Remover a dependência da guarda `lastCheckedCompanyId.current !== userCompany` para o reset (manter a ref apenas como auxiliar para evitar prompt duplicado de "retomar rascunho", se necessário).
- Garantir que `setSelectedCustomerId("")` e o reset do array de `items` sejam executados.

### Validação
1. Abrir um orçamento existente para edição → cliente e itens carregam.
2. Fechar o dialog.
3. Clicar em "Novo Orçamento" → formulário deve abrir **vazio** (sem cliente, sem itens, sem datas herdadas).
4. Repetir o ciclo várias vezes na mesma empresa.
5. Verificar que o fluxo de "retomar rascunho" continua funcionando quando há draft no localStorage.

### Escopo preservado
- Apenas 1 arquivo alterado.
- Template PDF intacto.
- Madeiras (verde) intacto.
- Sem mudança de schema, sem refactor global.

