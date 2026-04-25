## Diagnóstico

O erro persiste porque o botão **“Ver endereço”** está chamando uma rolagem frágil dentro de um layout com vários containers `overflow-hidden` e um container interno `overflow-y-auto`. Na prática, ele chama `scrollIntoView`, mas não existe uma “rota”/âncora confiável para o bloco dentro do scroll real do formulário. Além disso, o teste criado antes só verifica se a função `scrollIntoView` foi chamada, mas não garante que o endereço ficou visível de verdade.

Pelo print, o bloco **“Endereço de Entrega / Faturamento”** fica recolhido/na parte inferior e o clique em “Ver endereço” não desloca o conteúdo até lá.

## Plano de correção

1. **Criar uma rota interna real para o endereço no formulário**
   - Adicionar um `id` fixo ao bloco de endereço, por exemplo `id="quotation-customer-address"`.
   - Manter `data-testid="address-block"`.
   - Fazer o botão “Ver endereço” apontar para esse alvo com `aria-controls="quotation-customer-address"`.
   - Isso dá ao botão uma referência real e acessível, não apenas uma função solta de scroll.

2. **Controlar explicitamente o container rolável**
   - Adicionar um `ref` no container que realmente rola, hoje o `div` com `overflow-y-auto` na área de detalhes.
   - Trocar a lógica atual por uma rolagem determinística:
     - calcular a posição do bloco de endereço relativa ao container rolável;
     - aplicar `scrollTo({ top, behavior })` diretamente nesse container;
     - usar um pequeno offset para não esconder o título do endereço atrás do cabeçalho do card;
     - manter fallback com `scrollIntoView` apenas se o container não existir.

3. **Corrigir o modo edição**
   - No clique em “Ver endereço”, se estiver no modo visual, rolar até o endereço.
   - No modo edição, rolar até o endereço e focar o primeiro campo de endereço após a rolagem.
   - Ao clicar em “Editar”, manter o comportamento de abrir edição e levar o usuário até o endereço, mas sem depender de `scrollIntoView` do browser.

4. **Melhorar o feedback visual**
   - Ao clicar em “Ver endereço”, destacar temporariamente o bloco de endereço com borda/ring azul no nicho Móveis.
   - Preservar a lógica de cores: Móveis azul; Madeiras verde via tokens/tema atual.

5. **Substituir o teste automatizado por um teste que valide visibilidade real**
   - Atualizar `WoodQuotationCustomerStep.verEndereco.test.tsx` para não aceitar apenas “função chamada”.
   - Mockar geometria (`getBoundingClientRect`, `clientHeight`, `scrollTop`) do container e do bloco.
   - Validar que após o clique:
     - o container rolável recebeu `scrollTop`/`scrollTo` com valor que posiciona o bloco de endereço dentro da área visível;
     - o bloco está marcado como alvo ativo/destacado;
     - no modo edição, o primeiro input do endereço fica focável.
   - Rodar cenários desktop e mobile.

6. **Validação local**
   - Rodar o teste específico do botão “Ver endereço”.
   - Rodar typecheck/testes relevantes se disponíveis.

## Arquivos a alterar

- `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/__tests__/WoodQuotationCustomerStep.verEndereco.test.tsx`

## Resultado esperado

Ao clicar em **“Ver endereço”**, o bloco **“Endereço de Entrega / Faturamento”** ficará visível de forma consistente no formulário de **Orçamento Móveis**, tanto em visualização quanto em edição, em desktop e mobile.