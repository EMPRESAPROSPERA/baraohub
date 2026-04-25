Plano para corrigir o endereço que continua sem aparecer no modo Editar do orçamento:

1. Tornar o bloco de endereço visível imediatamente ao entrar em edição
- Ajustar o layout em `WoodQuotationCustomerStep.tsx` para que o card “Endereço de Entrega / Faturamento” não fique abaixo da dobra/fora da área visível após clicar em Editar.
- Reorganizar o conteúdo de edição em duas colunas na área principal: identificação/contato de um lado e endereço do outro, ou mover o endereço para cima dentro do formulário.
- Manter o padrão visual azul do Barão dos Móveis.

2. Melhorar o carregamento dos dados completos do cliente
- Manter a busca fresca do cliente ao clicar em Editar, mas adicionar estado visual de carregamento no botão/card enquanto os dados completos chegam.
- Garantir que, se o cliente tem endereço salvo, os inputs sejam preenchidos assim que a consulta retornar.
- Se a consulta não retornar endereço, exibir os campos vazios, mas com o bloco de endereço visível para edição.

3. Corrigir possível inconsistência entre empresa/cliente selecionado
- No adapter (`WoodCustomerStepAdapter.tsx`), usar o `hub_company_id` do orçamento como prioridade para carregar clientes, com fallback seguro para o escopo atual da empresa.
- Isso evita a lista/cache de clientes errada quando o orçamento está no contexto Móveis.

4. Adicionar diagnóstico temporário seguro no console
- Registrar no console, somente em desenvolvimento, quando o usuário clicar em Editar: ID do cliente e quais campos de endereço vieram preenchidos.
- Não exibir CPF, telefone, email ou endereço completo no log, apenas flags booleanas por campo.

Arquivos previstos:
- `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodCustomerStepAdapter.tsx`

Resultado esperado:
- Ao clicar em “Editar”, o bloco de endereço aparece claramente no formulário sem depender de rolagem escondida.
- Se o endereço já existe, os inputs de rua, número, bairro, cidade, UF, CEP etc. aparecem preenchidos.
- Se não existir endereço no cadastro, os inputs aparecem vazios para permitir cadastrar.