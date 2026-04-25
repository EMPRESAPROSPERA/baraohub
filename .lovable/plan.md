Plano para corrigir o “Ver endereço”

O problema não parece ser ausência de dados na tabela: a view `vw_mod_crm_customers` já expõe os campos de endereço e encontrei o cliente Mario Augusto com `street_name`, `number`, `neighborhood`, `city`, `state`, `zip_code` e `full_address`. O defeito está mais no componente: o botão rola até o cabeçalho do bloco, mas o conteúdo fica preso/baixo demais na área rolável, e a seleção usa principalmente a lista em cache.

Vou ajustar assim:

1. Referenciar o cliente completo de forma determinística
   - Ao selecionar um cliente, carregar diretamente o registro completo em `vw_mod_crm_customers` pelo `id`.
   - Usar esse cliente “hidratado” para exibir endereço, em vez de depender apenas da lista filtrada/cache.
   - Incluir no tipo `Customer` os campos `address` e `full_address`, que já existem na view.

2. Corrigir a exibição do endereço
   - Atualizar `getAddressString` para usar esta ordem:
     1. campos estruturados: rua, número, bairro, cidade, UF, CEP;
     2. `full_address`;
     3. `address` legado;
     4. “Endereço não cadastrado”.
   - No modo visual, mostrar o conteúdo real do endereço logo abaixo do título, não só o cabeçalho do bloco.

3. Corrigir a rolagem para que o conteúdo apareça, não apenas o título
   - Adicionar espaço inferior dentro do container rolável (`padding-bottom`/spacer) para permitir que o bloco de endereço suba o suficiente acima do rodapé.
   - Ajustar o cálculo de scroll para considerar o limite máximo (`scrollHeight - clientHeight`) e alinhar o bloco em posição visível.
   - Depois do clique, confirmar visualmente com destaque azul no padrão Barão dos Móveis.

4. Melhorar o modo edição
   - Manter “Ver endereço” disponível em edição.
   - Ao clicar, rolar até o bloco e focar o primeiro campo de endereço.
   - Garantir que os campos de edição recebam o cliente carregado diretamente da view.

5. Fortalecer o teste automatizado
   - Atualizar `WoodQuotationCustomerStep.verEndereco.test.tsx` para validar não só que `scrollTo` foi chamado, mas que:
     - o bloco de endereço fica em área visível;
     - os valores reais do endereço aparecem no modo visual;
     - os inputs de endereço aparecem e recebem foco no modo edição;
     - funciona em desktop e mobile.

6. Validar sem mudança de banco
   - Não será necessária migration, pois a view/tabela já possui os campos.
   - Rodar o teste específico do botão “Ver endereço” após a correção.