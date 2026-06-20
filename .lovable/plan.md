## Problema

Ao clicar em **Consulta de Cliente** na tela de Orçamentos (Móveis), o painel quebra com `TypeError: g is not a function` em `ClientesMoveisPanel`.

## Causa raiz

O hook `useCustomers()` em `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts` retorna direto o resultado da query (`return { ...useCustomersQuery(), ... }`) — **não** expõe a função `useCustomersQuery`.

No `ClientesMoveisPanel.tsx` foi escrito:

```tsx
const { useCustomersQuery } = useCustomers();
const { data: customers = [], isLoading } = useCustomersQuery();
```

`useCustomersQuery` vem como `undefined` e é chamado como função → crash.

## Correção (cirúrgica, 1 arquivo)

**`src/modules/comercial/clientes/nicho/moveis/components/ClientesMoveisPanel.tsx`** (linhas 47-48):

Trocar:
```tsx
const { useCustomersQuery } = useCustomers();
const { data: customers = [], isLoading } = useCustomersQuery();
```

Por:
```tsx
const { data: customers = [], isLoading } = useCustomers(companyScope?.companyId);
```

Passa explicitamente o `companyId` da empresa ativa (mesmo padrão usado em `WoodCustomerStepAdapter.tsx`), garantindo escopo Móveis correto.

## Escopo / Garantias

- Apenas 1 arquivo alterado, 2 linhas.
- Nenhuma mudança em Madeiras, em `useCustomers`, no botão de Orçamentos, no modal de cadastro ou em qualquer outro lugar.
- Sem mudança de banco, RLS ou edge function.
- Mantém o gate `isMoveis` (companyCode === 'MOVEIS') já existente.

## Validação

1. Recarregar a página de Orçamentos no Barão dos Móveis.
2. Clicar em **Consulta de Cliente** → popup abre sem crash, listando clientes Móveis com busca funcionando.
3. Clicar em **Novo Cliente** dentro do popup → modal de cadastro abre normalmente.
