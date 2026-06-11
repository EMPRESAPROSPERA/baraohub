# Preview Estoque Madeireira

## Escopo

- Empresa: Barao das Madeiras
- hub_company_id: `ca5a72d0-55af-4367-bb99-255b2c43c580`
- Origem: `docs/imports/template_estoque_madereira.xlsx`
- Lote planejado: `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`
- Quantidade inicial planejada: 10 pecas por item aprovado
- Nenhum SQL, migration, cadastro, importacao ou estoque foi executado.

## Totais

| Metrica | Total |
| --- | ---: |
| Linhas no preview | 338 |
| Aprovadas para planejamento de carga inicial | 284 |
| Em revisao manual | 54 |
| DIMENSION_PENDING | 133 |
| DOF_PLANNED | 124 |
| Produto comum/insumo | 19 |

## Contagem Por Classification

| Classification | Total |
| --- | ---: |
| madeira_sem_dof | 141 |
| madeira_com_dof_provavel | 124 |
| revisao_manual | 54 |
| produto_comum_insumo | 19 |

## Contagem Por Review Status

| Review Status | Total |
| --- | ---: |
| APPROVED_FOR_INITIAL_LOAD | 151 |
| DIMENSION_PENDING | 133 |
| REVIEW_REQUIRED | 54 |

## Exemplos Aprovados

| Linha | Item | Classification | Motivos |
| ---: | --- | --- | --- |
| 145 | Manta Termica - 1 Face | produto_comum_insumo | - |
| 146 | Manta Termica - 2 Face | produto_comum_insumo | - |
| 149 | Prego - 12 x12 | produto_comum_insumo | - |
| 150 | Prego - 15 x 15 | produto_comum_insumo | - |
| 151 | Prego - 17 x 21 | produto_comum_insumo | - |
| 152 | Prego - 18 x 27 | produto_comum_insumo | - |
| 153 | Prego - 19 x 36 | produto_comum_insumo | - |
| 154 | Prego - 20 x 42 | produto_comum_insumo | - |

## Exemplos DIMENSION_PENDING

| Linha | Item | Classification | Motivos |
| ---: | --- | --- | --- |
| 2 | Cordão - Cambara Rosa - 2 x 2 | madeira_com_dof_provavel | - |
| 3 | Ripa Comum - Cambara Rosa - 1.5 x 5 | madeira_com_dof_provavel | - |
| 4 | Ripão - Cambara Rosa - 2 x 5 | madeira_com_dof_provavel | - |
| 5 | Caibro - Cambara Rosa - 5 x 5 | madeira_com_dof_provavel | - |
| 6 | Caibro - Cambara Rosa - 5 x 7 | madeira_com_dof_provavel | - |
| 7 | Viga - Cambara Rosa - 5 x 11 | madeira_com_dof_provavel | - |
| 8 | Viga - Cambara Rosa - 5 x 15 | madeira_com_dof_provavel | - |
| 9 | Prancha - Cambara Rosa - 5 x 20 | madeira_com_dof_provavel | - |

## Exemplos Revisao Manual

| Linha | Item | Classification | Motivos |
| ---: | --- | --- | --- |
| 137 | Dormente - 3 Face - 17 x 24 x 2.80 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_variante_nao_mapeada |
| 138 | Dormente - 3 Face - 17 x 24 x 0,90 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_variante_nao_mapeada |
| 139 | Dormente - 3 Face - 17 x 24 x 1,40 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_variante_nao_mapeada |
| 140 | Dormente - 4 Face - 17 x 24 x 2.80 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_variante_nao_mapeada |
| 141 | Dormente - 4 Face - 17 x 24 x 0,90 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_variante_nao_mapeada |
| 142 | Dormente - 4 Face - 17 x 24 x 1,40 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_variante_nao_mapeada |
| 144 | Cruzeta - 8 x 9 x 2,40 | revisao_manual | essencia_sem_regra_dof_confirmada|essencia_vazia_critica |
| 147 | Rolo de Fita | revisao_manual | bitola_vazia |

## Validacoes Obrigatorias

- PASS: criterios obrigatorios satisfeitos no preview.

## Riscos

- P0: DOF provisorio nao pode ser confundido com documento fiscal/legal real.
- P0: Itens sem comprimento nao podem gerar volume_m3 nem saldo dimensional definitivo.
- P1: Preco de venda e provisorio e igual ao custo, inadequado para operacao comercial real.
- P1: Species_id ainda exige lookup/aprovacao antes de importacao.
- P2: Unidade de produtos comuns esta provisoria em UN e precisa validacao operacional.
