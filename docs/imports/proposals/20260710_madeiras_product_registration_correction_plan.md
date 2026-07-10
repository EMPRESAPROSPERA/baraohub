# Plano de Correcao - Cadastro e Estoque Barao das Madeiras

Data: 2026-07-10  
Escopo: cadastro de produtos, medidas, estoque dimensional, DOF e preparacao para migracao/exportacao.  
Status: plano aprovado parcialmente com decisoes do usuario. Nenhuma alteracao de producao deve ser aplicada antes de revisar o preflight final.

## Objetivo

Garantir que o sistema pare de criar produtos duplicados por comprimento/acabamento e passe a operar com:

- produto-mestre por `tipo + especie + bitola`;
- saldo dimensional por `produto-mestre + comprimento`;
- controle de estoque em pecas, metro linear e m3 reconciliados;
- DOF por lote/documento, numero e cor;
- cadastro guiado para impedir erro operacional.

## Decisao de modelagem aprovada

Decisoes confirmadas pelo usuario:

- unidade visual da madeira serrada: bitola em `cm` e comprimento em `m`;
- nao criar camada nova de familia no banco;
- usar nome/tipo do produto como classificador operacional;
- itens `15 x 15`, `20 x 20`, `25 x 25` sem tipo claro serao classificados como `COLUNA`;
- eucalipto por faixa sera tratado como `Poste/Tora Eucalipto`, por diametro/faixa e comprimento.

### Produto-mestre

O produto fisico deve ser cadastrado assim:

`TIPO + ESPECIE + BITOLA`

Exemplos:

- `VIGA GARAPEIRA 5 X 11`
- `VIGA CUMARU 5 X 11`
- `CAIBRO GARAPEIRA 5 X 11`
- `PRANCHA CAMBARA ROSA 8 X 30`

Estes produtos nao se misturam entre si.

### Saldo dimensional

O comprimento/metragem nao e produto. E saldo dentro do produto-mestre.

Exemplo dentro de `VIGA GARAPEIRA 5 X 11`:

- `2,00 m = 10 pecas`
- `3,00 m = 8 pecas`
- `4,00 m = 5 pecas`

### Unidade canonica

Para madeira serrada dimensional:

- largura/espessura/bitola: `cm`;
- comprimento: `m`;
- m3 calculado por formula;
- ML calculado por quantidade de pecas vezes comprimento.

Formula:

`m3 = pecas * comprimento_m * largura_cm * espessura_cm / 10000`

### Acabamento

`BRUTO` e `APARELHADO` nao podem ser estoques fisicos separados.

- estoque fisico: produto base;
- aparelhado: acrescimo/preco comercial;
- nao cria quantidade separada.

## Problemas encontrados

### 1. Tela mostra mm, base trabalha como cm/m

O cadastro mostra campos de dimensao com sufixo `mm`.

A base historica, porem, esta gravada assim:

- bitola em `cm`;
- comprimento em `m`.

Risco: operador digitar `50 x 110` achando que e mm e o sistema interpretar como `50 cm x 110 cm`.

### 2. Medicoes do wizard nao persistem dimensoes

O frontend usa:

- `dim1`
- `dim2`
- `dim3`

O banco espera:

- `dim_1`
- `dim_2`
- `dim_3`

Resultado verificado no banco:

- existem registros em `catalog_item_measurements`;
- nenhum registro esta com dimensoes preenchidas.

### 3. Regras dimensionais duplicadas/sobrepostas

Existem regras sobrepostas, como:

- `MADEIRAS`
- `BITOLAS_MADEIRA`
- `Viga / Caibro`
- `Tábua Serrada`
- `Ripa / Sarrafo`
- `GERAL`

Isso permite que o operador cadastre produtos parecidos usando regras diferentes.

Validacao adicional: nao existe no banco uma coluna propria de `familia` para produto de madeira. As camadas existentes sao categoria, material base, especie, regra dimensional e nome/SKU. Portanto, a correcao nao deve criar uma nova familia. O classificador operacional sera derivado do proprio nome/tipo do produto, por exemplo `VIGA`, `CAIBRO`, `PRANCHA`, `TABUA`, `SARRAFO`, `RIPA`, `RIPAO`, `COLUNA`.

### 4. Estoque real e comprimento permitido estao misturados

O sistema tem:

- `dimension_balances`: deve ser a fonte real de estoque;
- `product_variation_lengths`: deve ser apenas apoio visual/lista de comprimentos permitidos.

O saldo real nao pode depender de `product_variation_lengths`.

## Plano de correcao

### Fase 1 - Travar unidade e persistencia do cadastro

Objetivo: impedir que novos produtos sejam cadastrados com unidade errada.

Acoes:

1. Ajustar o cadastro de madeira dimensional para deixar claro:
   - bitola em `cm`;
   - comprimento em `m`.

2. Corrigir persistencia de medicoes:
   - mapear `dim1 -> dim_1`;
   - mapear `dim2 -> dim_2`;
   - mapear `dim3 -> dim_3`.

3. Criar validacao para madeira dimensional:
   - se for madeira dimensional, precisa ter especie;
   - precisa ter tipo;
   - precisa ter largura e espessura;
   - nao deve salvar estoque fisico em `stock_quantity`;
   - comprimento nao deve ser obrigatorio no produto-mestre.

4. Bloquear `APARELHADO` como produto de estoque:
   - se nome ou tipo indicar aparelhado/beneficiamento, cadastrar como acrescimo/servico comercial, nao produto fisico.

Resultado esperado:

- operador nao consegue cadastrar madeira dimensional de forma ambigua;
- medicao passa a persistir corretamente;
- novo cadastro nao contamina a base.

### Fase 2 - Padronizar classificador por nome/tipo

Objetivo: reduzir duplicidade sem criar camada nova de familia.

Acoes:

1. Nao criar campo/camada de familia.

2. Usar o proprio nome/SKU para detectar o tipo operacional:
   - `VIGA`;
   - `CAIBRO`;
   - `PRANCHA`;
   - `TABUA`;
   - `SARRAFO`;
   - `RIPA`;
   - `RIPAO`;
   - `COLUNA`;
   - `POSTE/TORA`.

3. Manter a categoria como classificacao comercial/organizacional, nao como chave principal do estoque.

4. Usar uma regra dimensional canonica para madeira serrada quando possivel, com unidade `cm/m`.

5. Inativar ou esconder regras duplicadas somente depois de validar referencias.

Resultado esperado:

- operador informa nome/tipo e medidas;
- o sistema deriva o classificador operacional;
- menos chance de cadastrar produto no schema errado;
- sem criar estrutura nova desnecessaria no banco.

### Fase 3 - Saneamento da base existente

Objetivo: preparar os produtos atuais para migracao segura.

Acoes:

1. Corrigir especies automaticas quando o nome/SKU for obvio:
   - Garapeira;
   - Cambara Rosa;
   - Cumaru;
   - Pinus;
   - Eucalipto.

2. Separar lista de revisao manual:
   - produtos sem tipo claro;
   - produtos sem medida;
   - eucalipto por faixa de diametro;
   - deck, forro, chapa, madeirite, m2.

3. Classificar tipo do produto:
   - viga;
   - caibro;
   - prancha;
   - tabua;
   - sarrafo;
   - ripa;
   - ripao;
   - coluna;
   - outros.

4. Gerar preflight final:
   - total de produtos-mestre;
   - total por especie;
   - total por tipo;
   - total por comprimento;
   - pecas, ML e m3;
   - divergencias.

Resultado esperado:

- nenhum item ambiguo entra na migracao automatica;
- produtos validos ficam prontos para consolidacao.

### Fase 4 - Migracao para produto-mestre e saldo dimensional

Objetivo: consolidar o legado sem perder historico.

Acoes:

1. Criar/usar produto-mestre por `tipo + especie + bitola`.

2. Criar saldos em `dimension_balances` por:
   - produto-mestre;
   - comprimento;
   - quantidade de pecas.

3. Calcular:
   - ML;
   - m3;
   - origem fisica prioritaria.

4. Preservar historico:
   - nao deletar produtos antigos;
   - inativar/arquivar somente apos busca, pedido e estoque usarem a nova estrutura.

Resultado esperado:

- estoque sem duplicidade por comprimento/acabamento;
- historico preservado;
- comercial passa a vender pelo mestre e baixar pelo saldo correto.

### Fase 5 - DOF e operacao real

Objetivo: deixar entrada/saida com DOF funcionando no fluxo real.

Acoes:

1. Madeira com DOF:
   - Garapeira;
   - Cambara Rosa;
   - Cumaru.

2. Entrada com DOF:
   - selecionar produto-mestre;
   - informar numero DOF;
   - informar cor;
   - informar comprimento;
   - informar pecas, ML ou m3;
   - sistema confere consistencia.

3. Madeira sem DOF:
   - Pinus;
   - Eucalipto;
   - usar mesma estrutura dimensional, sem exigir lote DOF.

4. Saida/venda:
   - vendedor escolhe produto-mestre;
   - escolhe comprimento/saldo disponivel;
   - PDF deve mostrar produto, dimensao, DOF quando aplicavel;
   - financeiro deve receber valor comercial final.

Resultado esperado:

- produto com DOF rastreavel;
- produto sem DOF operacional;
- baixa de estoque coerente;
- comercial e financeiro sem divergencia.

## Perguntas pendentes para decisao

### 1. Unidade visual do cadastro

Voce prefere que a tela de madeira mostre:

- opcao A: bitola em `cm` e comprimento em `m`, igual a base e ao jeito da madeireira;
- opcao B: operador digita em `mm`, mas o sistema converte e grava em `cm`;
- opcao C: manter alternancia mm/cm/m, mas com trava por tipo de produto.

Recomendacao: opcao A para madeira serrada.

### 2. Regra dimensional

Voce prefere:

- opcao A: uma regra unica `MADEIRA SERRADA`, mais simples para operar;
- opcao B: regras separadas por familia: `Viga/Caibro`, `Tabua/Prancha`, `Ripa/Sarrafo`;
- opcao C: manter as regras atuais e apenas corrigir duplicidade.

Recomendacao: opcao B se quiser controle tecnico melhor; opcao A se prioridade for simplicidade operacional.

### 3. Itens 15 x 15, 20 x 20, 25 x 25 sem tipo no nome

Esses itens devem ser classificados como:

- coluna;
- pilar;
- viga;
- outro nome usado pelo cliente.

Sem essa definicao, eles nao devem entrar automaticos.

### 4. Eucalipto por faixa

Decisao aprovada: itens como `08 A 10 x 2,20m` serao tratados como `Poste/Tora Eucalipto`.

Regra:

- faixa `08 A 10` = diametro/faixa;
- comprimento em `m`;
- produto sem DOF;
- nao entra como madeira serrada comum `largura x espessura`.

## Perguntas respondidas

- unidade visual: `cm` para bitola e `m` para comprimento;
- familia: nao criar, usar nome/tipo do produto;
- `15 x 15`, `20 x 20`, `25 x 25`: classificar como `COLUNA`;
- eucalipto por faixa: `POSTE/TORA EUCALIPTO`.

## Criterios de GO

So liberar GO quando:

- cadastro novo nao salva unidade errada;
- medicoes persistem corretamente;
- produto-mestre nao aceita comprimento como identidade;
- `stock_quantity` nao e fonte principal para madeira dimensional;
- acabamento nao duplica estoque;
- itens ambiguos ficam fora da migracao automatica;
- simulacao final tem 0 divergencia ML x m3;
- busca comercial usa produto-mestre;
- venda baixa saldo dimensional correto;
- PDF mostra DOF quando aplicavel;
- financeiro recebe o valor final da venda.
