Vou corrigir a lógica do endereço para que Rua/Logradouro, Número, Bairro, Cidade, UF e CEP sejam tratados como campos separados, sem juntar tudo dentro de “Rua/Logradouro”.

Plano de ajuste:

1. Corrigir a exibição do endereço no formulário
- No bloco “Endereço de Entrega / Faturamento”, o campo “Rua/Logradouro” deixará de mostrar o endereço completo.
- Ele passará a mostrar somente o tipo + nome da rua/logradouro, por exemplo: “Rua Francisco Rodrigues”.
- Número, Bairro, Cidade, UF, CEP, Complemento, Quadra, Lote, Km, Condomínio e Referência continuarão cada um em seu próprio campo.

2. Corrigir a edição para não salvar dados misturados
- Ao editar o cliente, o campo `street_name` será tratado apenas como o nome da rua/logradouro.
- O salvamento continuará enviando os campos separados para o cadastro do cliente.
- Não vou alterar banco de dados nem estrutura de tabelas; será uma correção cirúrgica no frontend do formulário.

3. Ajustar a montagem do endereço usado no orçamento/PDF
- Para o PDF e revisão do orçamento, vou montar o endereço completo somente na hora de gerar o documento.
- A montagem correta será baseada nos campos separados:
  - Rua/Logradouro: tipo + nome da rua
  - Número
  - Complemento, se houver
  - Bairro
  - Cidade/UF
  - CEP
- Isso evita que o bairro/cidade/CEP apareçam duplicados dentro do campo Rua/Logradouro.

4. Evitar fallback errado quando já existem campos separados
- Hoje há trechos que priorizam `full_address` ou `address`, que podem vir do banco já concatenados.
- Vou ajustar a prioridade: se houver `street_name`, usar os campos separados; só usar `full_address/address` quando não houver rua/logradouro separado.

5. Preservar Móveis congelado com mudança mínima e direcionada
- A mudança será limitada ao fluxo de orçamento/cliente de Móveis dentro da estrutura atual da madereira, sem mexer em regras de produção, estoque, RLS ou banco.
- Vou manter a identidade visual azul/bordô já aplicada para Barão dos Móveis Rústicos, sem voltar ao verde de Madeiras.

Arquivos previstos:
- `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`
- `src/modules/comercial/vendas/_base/components/steps/GenericReviewStep.tsx`
- Possivelmente `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`, se a mesma priorização de endereço concatenado estiver afetando o PDF baixado da lista.

Resultado esperado:
- No formulário, “Rua/Logradouro” mostrará apenas a rua.
- “Bairro” não será mais juntado dentro de “Rua/Logradouro”.
- O endereço completo continuará aparecendo corretamente no orçamento/PDF, mas montado de forma limpa e sem duplicação.