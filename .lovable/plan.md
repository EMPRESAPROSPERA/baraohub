# Logística (Móveis) — Corrigir "Detalhes" na lista e endereço do cliente

Autorização explícita recebida para sobrepor o freeze de Móveis **apenas** para estes 2 ajustes visuais. Escopo restrito a 2 arquivos frontend. **Sem mudanças** em banco, RLS, triggers, views, edge functions, layout, cores ou outros módulos.

## Arquivos afetados (somente estes 2)

1. `src/modules/operacional/logistica/nicho/madereira/pages/Logistica.tsx`
2. `src/modules/operacional/logistica/nicho/madereira/components/DeliveryCard.tsx`

Observação: a rota `/logistica` (`src/app/routes.ts:41`) usa esse mesmo `Logistica.tsx` para os dois nichos — não existe `Logistica` separada dentro de `nicho/moveis`. As correções beneficiam ambos, mas a motivação e autorização são do Móveis.

## Causa raiz

### Bug 1 — "Detalhes" só funciona em cards, não na lista
`DeliveryCard.tsx`, linhas 279–285:

```tsx
if (triggerOnly) {
  return (
    <Button ... onClick={() => setShowDetails(true)}>Detalhes</Button>
  );
}
```

Quando a tabela (Logistica.tsx linha 328) renderiza `<DeliveryCard ... triggerOnly />`, o componente retorna **apenas o botão**. Todos os `<Dialog>` (Detalhes, Editar, Agendar, Rastreio, Finalizar) estão depois desse `return` antecipado — clicar muda `showDetails=true` mas nenhum Dialog está montado no DOM. Em cards, o fluxo segue completo e os Dialogs existem, por isso só lá funciona.

### Bug 2 — Endereço do cliente não aparece
`Logistica.tsx`, linhas 76–120: o código lê `customer.address`, mas `TABLES.CLIENTES` → `vw_mod_crm_customers` não tem coluna `address`. O endereço vive em colunas separadas (`street_type`, `street_name`, `number`, `complement`, `neighborhood`, `city`, `state`, `zip_code`) e a view também expõe `full_address` (ver `useCustomers.ts`). Logo:
- `enrichedDelivery.customer.address` fica sempre `null` → card mostra "Endereço a definir";
- o fallback que sobrescreve `delivery_address` quando vazio nunca dispara.

A consulta auxiliar em `TABLES.ATTENDANCE_CONTACTS` também não traz endereço útil (ids/domínios distintos, view de contatos do WhatsApp).

## Correções

### A) `DeliveryCard.tsx`
- Extrair o conjunto dos `<Dialog>` existentes em uma variável JSX local (sem alterar conteúdo, props, mutations, estados, classes ou cores), por exemplo `const dialogs = (<>{...todos os Dialogs atuais...}</>)`.
- No ramo `triggerOnly`: retornar `<>{botão Detalhes}{dialogs}</>` para que o modal montado funcione na lista.
- No ramo padrão (cards): retornar `<>{cardBlock}{dialogs}</>` — mesmo comportamento atual.
- Nenhuma outra alteração: sem mudar layout, hover, ícones, textos, cores, badges, ou os fluxos de Agendar/Rastreio/Finalizar/Excluir.

### B) `Logistica.tsx`
Dentro do `useQuery` que enriquece as entregas:
1. Trocar `.select('*')` em `TABLES.CLIENTES` por seleção explícita das colunas existentes na view: `id, name, phone, email, street_type, street_name, number, complement, neighborhood, city, state, zip_code, full_address`.
2. Computar `customerAddress = customer.full_address || [street_type, street_name, number, complement, neighborhood, city, state, zip_code].filter(Boolean).join(', ')`.
3. Definir `enrichedDelivery.customer.address = customerAddress || null` (para o `<MapPin>` do card exibir sem alterar a UI atual).
4. Manter exatamente o mesmo fallback já existente sobre `delivery_address` (vazio / "Endereço a definir" / "Endereço a ser definido" / igual ao nome do cliente), apenas trocando a fonte de `customer.address` para `customerAddress`.
5. Não alterar a consulta a `TABLES.ATTENDANCE_CONTACTS`, ordenação, dedupe, mutations, status map, filtros, paginação, toggle Tabela/Cards, headers, navegação, ou estilos.

## Fora de escopo (não será feito)

- Não tocar em banco, RLS, triggers, views, edge functions, NestJS, ou qualquer SQL.
- Não alterar Madeiras além desse arquivo compartilhado (a correção é estritamente de leitura/exibição e desbloqueio do botão).
- Não alterar layout/cores (azul Móveis preservado; verde Madeiras preservado).
- Não tocar em outros arquivos do módulo Logística nem em produção/CRM/Comercial.

## Validação manual após implementar

- `/logistica` em modo **Tabela**: clicar "Detalhes" abre o modal completo (mesmo do modo Cards).
- Coluna "Endereço" e `<MapPin>` do card mostram o endereço completo do cliente quando `delivery_address` está vazio/placeholder.
- Modo **Cards** continua idêntico.
- Sem erros novos no console; nenhuma consulta nova a outras tabelas/views.
