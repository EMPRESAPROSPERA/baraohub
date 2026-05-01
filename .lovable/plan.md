
## Problema

No Step 1 do orçamento (`WoodQuotationCustomerStep.tsx`, usado tanto por Madeiras quanto por Móveis), o botão **"Ver endereço"** apenas rola o container interno até o bloco de endereço. No modal compacto de Móveis (≈840px de altura, viewport atual do print), o painel direito fica com altura limitada e o conteúdo "Identificação + Contato" já ocupa toda a área visível. Como resultado:

- A rolagem interna acontece, mas o usuário não percebe (poucos px de scroll, o bloco aparece "embaixo" com o destaque, mas a área visível não muda).
- A sensação é de que **o formulário não amplia** para mostrar o endereço.

O endereço **existe** no DOM (`#quotation-customer-address`), está sendo hidratado corretamente — o problema é puramente de UX/layout.

## Objetivo

Quando o usuário clicar em **"Ver endereço"**, o card de detalhes do cliente deve **ampliar visualmente** e levar o bloco de endereço para a área visível, de forma evidente, em qualquer tamanho de modal (Móveis e Madeiras).

## Solução proposta (3 ajustes no MESMO arquivo)

Arquivo único: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`

### 1. Estado novo: `addressExpanded`
Ao clicar em "Ver endereço":
- Marca `addressExpanded = true`.
- Recolhe visualmente os blocos **Identificação** e **Contato** para um modo "compacto" (apenas título + valor inline em uma linha cada), liberando espaço vertical.
- Mantém o bloco **Endereço** totalmente expandido e em destaque (`addressHighlight`).
- Faz o `scrollToAddress()` existente em seguida.

Clicar novamente em "Ver endereço" (toggle) ou em qualquer outro botão (Editar/Cancelar) restaura o modo padrão.

### 2. Container rolável com altura mínima garantida
No wrapper interno (`scrollContainerRef`), adicionar `min-h-[420px]` para garantir que sempre exista área suficiente para mostrar o bloco de endereço logo após o scroll, mesmo em modais menores.

### 3. Reforço visual no botão
- Quando `addressExpanded = true`, o botão "Ver endereço" passa a estado ativo (cor primária preenchida) e troca o label para **"Ocultar endereço"**, deixando claro que é um toggle.
- Mantém `aria-expanded` para acessibilidade.

## O que NÃO muda

- Nenhuma alteração em banco, RPC, view, RLS.
- Nenhuma alteração em fluxo de Móveis (regra de congelamento mantida — só ajuste visual no step compartilhado, sem mexer em payload, mutations ou validações).
- Nenhuma alteração nos campos do endereço (mesma lógica de hidratação via `vw_mod_crm_customers`).
- Nenhuma alteração em `useCustomers`, `useUpdateCustomer` ou edge functions.
- Madeiras continua com o mesmo comportamento, apenas com o botão funcionando melhor.

## Impacto

- ✅ Móveis: o "Ver endereço" passa a ampliar o card e mostrar o endereço imediatamente.
- ✅ Madeiras: mesmo comportamento, mais claro visualmente.
- ✅ Testes existentes (`WoodQuotationCustomerStep.verEndereco.test.tsx`) continuam válidos — eles validam scroll/foco, que continuam acontecendo.

## Arquivos a editar

1. `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx` (único arquivo)
