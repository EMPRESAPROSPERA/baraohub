# Auditoria - Cadastro de Produtos Barao das Madeiras

Gerado em: 2026-07-10  
Empresa: Barao das Madeiras  
Modo: auditoria read-only. Nenhuma escrita foi feita no banco.

## Decisao atual

Status: `NO_GO_PARA_EXPORTACAO/MIGRACAO`

Motivo: a regra conceitual do estoque esta correta, mas o fluxo de cadastro ainda permite ambiguidade de unidade e persistencia de medidas. Antes de exportar ou migrar para operacao real, precisamos sanear a base e travar o cadastro para o operador nao recriar o legado.

## Regra correta de cadastro

Produto-mestre de madeira dimensional:

- `tipo + especie + bitola`
- exemplo: `VIGA GARAPEIRA 5 X 11`
- nao mistura com `VIGA CUMARU 5 X 11`
- nao mistura com `CAIBRO GARAPEIRA 5 X 11`
- nao mistura com `VIGA GARAPEIRA 6 X 12`

Saldo dimensional:

- `comprimento/metragem + quantidade`
- exemplo dentro de `VIGA GARAPEIRA 5 X 11`: `2m = 10 pecas`, `3m = 7 pecas`, `4m = 5 pecas`
- pecas, ML e m3 precisam bater pela formula: `m3 = pecas * comprimento_m * largura_cm * espessura_cm / 10000`

Acabamento:

- `bruto` e `aparelhado` nao podem virar dois estoques fisicos.
- aparelhado deve ser beneficio/acrescimo comercial sobre a mesma madeira fisica.

## O que foi verificado no cadastro

### 1. Tela nova mostra dimensoes em mm

Na tela do wizard, os campos aparecem como `Width`, `Height`, `Length` com sufixo `mm`.

Risco: a base historica esta gravada em `cm` para largura/espessura e `m` para comprimento. Exemplo real:

- produto `15 X 15 X 2.00 METRO`
- banco: `width = 15`, `height/thickness = 15`, `length = 2`

Isso indica `15 cm x 15 cm x 2 m`, nao `15 mm x 15 mm x 2 mm`.

Se o operador preencher `50` e `110` achando que esta em mm, e isso for salvo sem conversao, o estoque pode virar `50 cm x 110 cm`, destruindo o calculo de m3.

### 2. Wizard de medicao nao esta persistindo dimensoes corretamente

O componente de medicao usa campos de UI `dim1`, `dim2`, `dim3`.

O repositorio grava na tabela `mod_stock.catalog_item_measurements` esperando `dim_1`, `dim_2`, `dim_3`.

Consulta no banco:

- `catalog_item_measurements`: 41 linhas
- linhas com alguma dimensao preenchida: 0
- linhas da Barao das Madeiras: 32

Conclusao: a medicao pode existir visualmente, mas as dimensoes nao estao sendo persistidas como dado operacional confiavel.

### 3. Existem regras dimensionais duplicadas/sobrepostas

Foram encontrados varios schemas ativos com nomes repetidos ou equivalentes:

- `MADEIRAS`
- `BITOLAS_MADEIRA`
- `Tábua Serrada`
- `Viga / Caibro`
- `Ripa / Sarrafo`
- `GERAL`

Alguns aparecem duplicados. Isso aumenta o risco de uma categoria puxar uma regra e outra tela puxar outra.

### 4. Existem dois modelos de comprimento no sistema

Modelo correto para estoque real:

- `dimension_balances`: produto + comprimento + quantidade

Modelo legado/apoio:

- `product_variation_lengths`: lista de comprimentos permitidos

Decisao: `product_variation_lengths` pode servir como apoio visual, mas nao deve ser fonte de saldo. O saldo real precisa ficar em `dimension_balances`.

## O que significa sanear

Sanear nao e apagar produto. Sanear e preparar a base para que a migracao nao gere duplicidade nem calculo errado.

### Saneamento obrigatorio antes do GO

1. Corrigir especies obvias por nome/SKU:
   - Garapeira
   - Cambara Rosa
   - Cumaru
   - Pinus
   - Eucalipto

2. Separar itens sem tipo claro:
   - produtos como `15 X 15 X 1.00 METRO CAMBARA ROSA`
   - podem ser viga, coluna, pilar ou outro tipo
   - nao devem migrar automaticamente ate definir o tipo correto

3. Corrigir medidas faltantes:
   - eucalipto por faixa de diametro precisa regra propria
   - itens por m2, chapa, deck e forro nao devem entrar como madeira serrada comum

4. Definir unidade canonica:
   - bitola de madeira serrada: `cm`
   - comprimento: `m`
   - entrada/baixa: peca, ML e m3 reconciliados
   - tela pode ate exibir mm, mas precisa converter antes de gravar

5. Travar cadastro para madeira dimensional:
   - produto-mestre nao deve aceitar comprimento como identidade principal
   - comprimento deve entrar apenas no saldo/entrada de estoque
   - `stock_quantity` no produto-mestre nao deve ser fonte principal

6. Travar acabamento:
   - `APARELHADO` nao cria novo produto de estoque
   - vira acrescimo/preco comercial vinculado ao produto bruto/base

## Como o operador deve cadastrar depois do saneamento

### Madeira com DOF

Usar para Garapeira, Cambara Rosa e Cumaru.

Cadastro do produto:

- nome: `TIPO + ESPECIE + BITOLA`
- exemplo: `VIGA GARAPEIRA 5 X 11`
- marcar como madeira
- marcar controle DOF
- selecionar essencia
- nao preencher estoque direto no cadastro do produto

Entrada de estoque:

- informar DOF, numero e cor
- escolher produto-mestre
- informar comprimento
- informar quantidade de pecas ou m3/ML
- sistema calcula e confere ML x m3

### Madeira sem DOF

Usar para Pinus e Eucalipto.

Cadastro do produto:

- nome: `TIPO + ESPECIE + BITOLA` quando for madeira serrada dimensional
- controle DOF desligado
- selecionar essencia quando aplicavel
- nao preencher estoque direto no cadastro do produto

Entrada de estoque:

- escolher produto-mestre
- informar comprimento/faixa correta
- informar quantidade

### Produto normal

Usar para produto que nao e madeira dimensional:

- unidade simples: un, pc, kg, m2 etc.
- pode ter `stock_quantity`
- nao usa DOF
- nao entra em calculo de m3 de madeira serrada

## Condicoes para liberar GO

GO somente quando todos forem verdadeiros:

- tela de cadastro grava medidas em unidade canonica correta;
- `dim1/dim2/dim3` do wizard persistem corretamente como `dim_1/dim_2/dim_3`;
- madeira dimensional nao salva estoque fisico em `stock_quantity`;
- comprimento nao cria produto novo;
- acabamento nao cria produto de estoque;
- todos os produtos com especie obvia estao vinculados;
- itens sem tipo claro estao em lista de revisao, fora da migracao automatica;
- simulacao final mostra 0 divergencia entre ML e m3;
- busca comercial usa produto-mestre e saldo dimensional correto.

