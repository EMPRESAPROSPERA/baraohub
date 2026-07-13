# GO Final Barão das Madeiras - Browser E2E

Data/hora: 2026-07-13  
URL testada: https://app.grupoobarao.com.br  
Branch: `test/go-final-barao-madeiras-browser-e2e-20260713`  
Commit base: `232e38f4`  
Navegador: Chrome, produção, sessão visível  
Resultado atual: **NO-GO PARCIAL - bloqueado por ativação/login do vendedor**

## Escopo Executado

- Login administrador validado em produção.
- Empresa ativa validada visualmente: **Barão das Madeiras**.
- Cadastro de vendedor provisório executado pelo RH pela interface.
- Estoque/catálogo aberto pela interface real.
- Produtos críticos pesquisados pela interface.
- Tela de DOF validada pela interface.
- Evidências salvas em `artifacts/go-final-barao-madeiras/GO-TEST-20260713030207/`.

## Vendedor Criado

- Nome: `VENDEDOR TESTE GO FINAL GO-TEST-20260713030207`
- E-mail: `gutorazevedo+go-test-20260713030207@gmail.com`
- Cargo: `VENDEDOR`
- Departamento: `COMERCIAL`
- Função no sistema: `colaborador`
- Empresa: Barão das Madeiras
- Status visual no RH: ativo, com `Acesso ao Sistema`

Observação: a função "Vendedor" não existe como opção de role no seletor do RH. O padrão encontrado para vendedor é cargo/departamento como vendedor/comercial e role `colaborador`, igual ao funcionário vendedor existente.

## Bloqueio P0

O sistema cria o acesso do funcionário por convite/recovery enviado por e-mail. O endpoint de reenvio aceitou a solicitação, mas não retornou o link de ação para automação. Para continuar o teste real é necessário receber o link do e-mail `gutorazevedo+go-test-20260713030207@gmail.com` ou abrir esse link no navegador.

Sem login real do vendedor, não é correto declarar GO, pois ainda faltam:

- validar login do vendedor;
- validar permissões por rota direta;
- criar cliente como vendedor;
- criar orçamento como vendedor;
- gerar PDF;
- converter orçamento em pedido;
- validar estoque/DOF pós-conversão;
- validar financeiro pelo valor líquido;
- validar ausência de duplicidades.

## Estoque - Validação Visual Antes do Orçamento

Resumo da tela de estoque:

- Total de produtos exibido: 193
- Valor estoque custo: R$ 215.319,28
- Valor estoque venda: R$ 386.112,06

Produtos encontrados pela busca da interface:

| Produto | SKU | Tipo | Saldo visual |
| --- | --- | --- | --- |
| VIGA GARAPEIRA 11 X 5 | BM-VIGA-GARAPEIRA-11-X-5-DOF | Madeira com DOF | 301 pc |
| POSTE EUCALIPTO 8 X 10 | BM-POSTE-EUCALIPTO-8-X-10-SEM | Madeira sem DOF | 290 pc |
| PREGO 18 X 27 KG | BM-PREGO-18-X-27-KG-2226 | Produto normal | 42 un |

Comprimentos visíveis antes do orçamento:

VIGA GARAPEIRA 11 X 5:

- 2.00m: 2 un
- 2.50m: 7 un
- 3.00m: 10 un
- 3.50m: 76 un
- 4.00m: 45 un
- 4.50m: 34 un
- 5.50m: 12 un
- 6.00m: 42 un
- 6.50m: 13 un
- 7.00m: 39 un
- 7.50m: 21 un

POSTE EUCALIPTO 8 X 10:

- 2.20m: 112 un
- 2.50m: 30 un
- 3.00m: 26 un
- 3.50m: 34 un
- 4.00m: 23 un
- 5.00m: 33 un
- 6.00m: 15 un
- 7.00m: 17 un

## DOF - Validação Visual

Lotes visíveis na tela DOF:

- `MIG-20260704-CAMBARA-ROSA`
- `MIG-20260704-CUMARU`
- `MIG-20260704-GARAPEIRA`
- lotes AUTEX adicionais por essência

Ponto de atenção: a tela lista `MIG-20260704-GARAPEIRA` com saldo atual visual `0.00 m3`. A etapa de orçamento precisa confirmar se o sistema apenas rastreia o lote ou se bloqueia venda por saldo DOF zerado.

## Correção DOF Aplicada em 2026-07-13

Problema confirmado: a tela de DOF e a view de FIFO por DOF ainda apontavam para fontes legadas:

- `public.vw_mod_stock_dof_lotes` lia `public.mod_erp_stock_dof_lotes`
- `public.vw_mod_stock_dof_items` lia `public.legacy_mod_erp_stock_dof_cargas`
- `public.v_stock_by_dof` lia as mesmas tabelas legadas

Correção aplicada:

- `public.vw_mod_stock_dof_lotes` agora lê `mod_stock.dof_lotes`
- `public.vw_mod_stock_dof_items` agora lê `mod_stock.dof_items`
- `public.v_stock_by_dof` agora lê `mod_stock.dof_items` + `mod_stock.dof_lotes`
- criada trigger `mod_stock.trg_recalculate_dof_lote_current_quantity` em `mod_stock.dof_items`
- criada função `mod_stock.fn_recalculate_dof_lote_current_quantity`
- lotes MIG existentes foram recalculados pela regra nova

Validação pós-correção:

| Lote | Essência | Inicial m³ | Saldo atual m³ | Status |
| --- | --- | ---: | ---: | --- |
| MIG-20260704-ANGELIM | ANGELIM | 0.0000 | 0.0000 | encerrado |
| MIG-20260704-CAMBARA-ROSA | CAMBARA ROSA | 176.8528 | 23.6906 | ativo |
| MIG-20260704-CEDRINHO | CEDRINHO | 7.9344 | 7.9344 | ativo |
| MIG-20260704-CUMARU | CUMARU | 347.9043 | 4.6729 | ativo |
| MIG-20260704-GARAPEIRA | GARAPEIRA | 376.6905 | 44.5718 | ativo |

Garapeira DOF validada:

- 51 produtos ativos rastreados pelo DOF
- 1.808 peças rastreadas em `v_stock_by_dof`
- 44.5718 m³ em `v_stock_by_dof`
- 44.5718 m³ em `vw_mod_stock_dof_lotes`
- tela DOF passou a exibir `MIG-20260704-GARAPEIRA` com `44.57 m3` e status `Ativo`

Arquivo SQL aplicado:

- `docs/imports/proposals/20260713_fix_dof_views_mod_stock.sql`

Evidências adicionais:

- `18-dof-lotes-pos-correcao.png`
- `dof-views-fix-validation-20260713.json`

## Evidências

- `01-admin-home-barao-madeiras.png`
- `02-rh-page.png`
- `03-rh-novo-registro.png`
- `04-rh-funcionarios.png`
- `05-rh-novo-funcionario-form.png`
- `09-rh-vendedor-criado-lista.png`
- `10-estoque-admin-inicial.png`
- `11-estoque-busca-viga-garapeira.png`
- `12-estoque-busca-poste-eucalipto.png`
- `13-estoque-busca-prego-18x27.png`
- `14-estoque-busca-poste-8x10.png`
- `15-estoque-poste-8x10-expandido.png`
- `16-estoque-viga-garapeira-11x5-expandida.png`
- `17-dof-lotes-admin.png`
- `console-warnings-errors.json`

## Decisão Atual

**NO-GO até concluir o login real do vendedor e o fluxo comercial completo.**

Próximo passo obrigatório: fornecer ou abrir o link de convite/recuperação enviado ao e-mail do vendedor teste.
