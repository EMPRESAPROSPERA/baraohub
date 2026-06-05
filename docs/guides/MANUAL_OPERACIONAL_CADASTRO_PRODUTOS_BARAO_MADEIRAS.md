# Manual Operacional de Cadastro de Produtos - Barao das Madeiras

**Versao:** 1.0  
**Data:** 05/06/2026  
**Story de origem:** MADEIRAS-S2-01 - Guardrails de Cadastro Real da Madeireira  
**Status:** Manual preventivo alinhado aos bloqueios implementados

---

## 1. Objetivo

Este manual orienta o operador no cadastro seguro de produtos reais da Barao das Madeiras.

O cadastro de produtos foi protegido para impedir que itens reais sejam publicados com informacoes incorretas, principalmente quando envolvem madeira, DOF, dimensoes, unidade em m3 ou estoque dimensional.

O sistema permite rascunhos incompletos, mas bloqueia a publicacao de produtos que ainda nao podem operar com seguranca.

---

## 2. Regras gerais

- Sempre confirme que esta na empresa **Barao das Madeiras** antes de cadastrar.
- Use **metro** como unidade oficial de comprimento.
- Orcamento nao baixa estoque.
- Baixa de estoque acontece apenas na conversao em pedido.
- Produto comum nao usa DOF.
- Produto comum nao entra em calculo de madeira.
- Madeira com DOF precisa especie, DOF marcado e dimensoes.
- Madeira dimensional nao deve receber estoque inicial pelo campo de quantidade simples.
- Produto incompleto pode ficar como rascunho, mas nao deve ser publicado.

---

## 3. Tipos de produto e situacao atual

| Tipo | Situacao atual | Regra operacional |
|---|---|---|
| Produto comum | Liberado | Pode salvar sem DOF e sem unidade m3. |
| Madeira com DOF | Liberado com restricoes | Pode salvar como produto base, sem estoque inicial. |
| Madeira sem DOF | Bloqueado | Aguardar modelagem de lote interno. |
| Deck | Bloqueado | Aguardar regra de conversao m3 para m2/metro linear. |
| Chapa inteira simples | Liberada com restricoes | Exige sinal claro de chapa inteira, dimensoes e unidade valida. |
| Chapa fracionada | Bloqueada | Aguardar modelagem de sobra/fracionamento. |
| Peca dimensional | Parcial / cautela | Use apenas se o fluxo exigir madeira com DOF valida; evitar estoque simples. |
| Beneficiamento | Bloqueado como estoque | Deve ser acrescimo percentual vinculado a madeira, nao produto fisico. |

---

## 4. Produto comum

### Quando usar

Use para itens que nao sao madeira dimensional e nao precisam rastrear DOF.

### Exemplos

- Prego
- Arame
- Cola
- Ferragem
- Parafuso
- Acessorio
- Insumo simples

### Pode publicar se

- Nao exige DOF.
- Nao esta marcado como madeira.
- Unidade nao e m3.
- Possui nome, SKU/unidade/categoria conforme cadastro normal.

### O sistema bloqueia se

- Produto comum estiver com `dof_required=true`.
- Produto comum usar unidade `m3`.

### Regra simples para o operador

Se nao e madeira, nao marque DOF e nao use m3.

---

## 5. Madeira com DOF

### Quando usar

Use para madeira que precisa rastrear Documento de Origem Florestal da entrada ate a logistica.

### Pode publicar se

- Esta marcada como madeira.
- Exige DOF.
- Tem especie/essencia informada.
- Tem dimensoes minimas informadas.
- Nao possui estoque inicial por quantidade simples.

### O sistema bloqueia se

- Faltar especie/essencia.
- Faltarem dimensoes.
- Nao estiver marcada como madeira.
- Nao exigir DOF.
- Tentar publicar madeira dimensional com `stock_quantity` maior que zero.

### Regra simples para o operador

Cadastre a madeira com DOF como produto base. A entrada real de estoque e o rastreio DOF devem ocorrer no fluxo de entrada/DOF, nao no cadastro do produto.

---

## 6. Madeira sem DOF

### Situacao atual

Bloqueada para publicacao.

### Motivo

Ainda falta local operacional seguro para lote interno sem DOF no cadastro do produto.

### Regra simples para o operador

Nao publique madeira sem DOF ate o sistema liberar lote interno. Deixe como rascunho ou solicite avaliacao tecnica.

---

## 7. Deck

### Situacao atual

Bloqueado para publicacao.

### Motivo

Deck pode entrar em m3 e vender em m2 ou metro linear. A regra de conversao ainda nao esta modelada de forma segura.

### Regra simples para o operador

Nao publique deck ate existir regra oficial de conversao no sistema.

---

## 8. Chapa

### Chapa inteira simples

Pode ser publicada somente quando houver sinal claro de que e chapa inteira, com dimensoes e unidade valida.

Unidades aceitas para chapa inteira simples:

- chapa
- peca
- unidade
- m2, quando aplicavel

### Chapa fracionada

Bloqueada para publicacao.

### Motivo

O sistema ainda nao possui modelagem segura para sobra, reaproveitamento e fracionamento.

### Regra simples para o operador

Chapa inteira pode ser cadastrada com cuidado. Chapa cortada, fracionada ou com sobra deve ficar bloqueada.

---

## 9. Peca dimensional

### Situacao atual

Parcialmente suportada, com cautela.

### Regra operacional

Peca de madeira com dimensoes deve seguir a regra de madeira dimensional. Se tiver DOF, precisa ser madeira com DOF valida. Se nao tiver DOF, continua bloqueada ate lote interno ser modelado.

### Regra simples para o operador

Nao trate peca de madeira como produto comum. Se tem dimensao de madeira, precisa seguir regra de madeira.

---

## 10. Beneficiamentos

### Exemplos

- Aparelhado
- Lixado
- Outros acrescimos percentuais

### Situacao atual

Bloqueado como produto de estoque fisico.

### Regra operacional

Beneficiamento deve ser um acrescimo percentual vinculado a madeira bruta, nao um item independente com estoque.

### Regra simples para o operador

Nao cadastre beneficiamento como produto estocavel.

---

## 11. Checklist antes de publicar

Antes de clicar em salvar/publicar, confira:

- [ ] A empresa selecionada e Barao das Madeiras.
- [ ] O produto foi classificado corretamente.
- [ ] Produto comum nao tem DOF.
- [ ] Produto comum nao usa m3.
- [ ] Madeira com DOF esta marcada como madeira.
- [ ] Madeira com DOF tem especie/essencia.
- [ ] Madeira com DOF tem dimensoes.
- [ ] Madeira dimensional nao tem estoque inicial por quantidade simples.
- [ ] Madeira sem DOF nao sera publicada.
- [ ] Deck nao sera publicado.
- [ ] Chapa fracionada nao sera publicada.
- [ ] Beneficiamento nao sera publicado como estoque.

---

## 12. Mensagens de bloqueio esperadas

| Situacao | Acao do operador |
|---|---|
| Produto comum com DOF | Remover DOF ou cadastrar como madeira, se for madeira real. |
| Produto comum com m3 | Trocar para unidade simples ou revisar tipo de produto. |
| Madeira com DOF sem especie | Informar especie/essencia. |
| Madeira com DOF sem dimensoes | Informar comprimento, largura e espessura/altura. |
| Madeira sem DOF bloqueada | Aguardar modelagem de lote interno. |
| Deck bloqueado | Aguardar modelagem de conversao. |
| Chapa fracionada bloqueada | Aguardar modelagem de sobra/fracionamento. |
| Beneficiamento bloqueado | Usar acrescimo percentual vinculado a madeira. |
| Madeira dimensional com estoque inicial | Remover quantidade simples e usar fluxo correto de entrada/estoque. |

---

## 13. Exemplos praticos

### Exemplo A - Produto comum liberado

- Nome: Prego 18x27
- Tipo: Produto comum
- Unidade: un
- DOF: nao
- Madeira: nao

Resultado esperado: pode publicar.

### Exemplo B - Produto comum bloqueado

- Nome: Parafuso
- Tipo: Produto comum
- Unidade: m3
- DOF: nao

Resultado esperado: bloqueado, pois produto comum nao pode usar m3.

### Exemplo C - Madeira com DOF liberada como produto base

- Nome: Madeira Cumaru 3,00 x 0,15 x 0,05
- Tipo: Madeira com DOF
- Madeira: sim
- DOF: sim
- Especie: Cumaru
- Dimensoes: informadas
- Estoque inicial simples: zero

Resultado esperado: pode publicar como produto base.

### Exemplo D - Madeira com DOF bloqueada

- Nome: Madeira Ipe
- Tipo: Madeira com DOF
- Madeira: sim
- DOF: sim
- Especie: nao informada
- Dimensoes: informadas

Resultado esperado: bloqueado ate informar especie.

### Exemplo E - Chapa inteira simples liberada

- Nome: Chapa MDF 2,75 x 1,85 x 0,018
- Tipo: Chapa inteira
- Dimensoes: informadas
- Unidade: chapa

Resultado esperado: pode publicar se o cadastro estiver marcado claramente como chapa inteira.

### Exemplo F - Beneficiamento bloqueado

- Nome: Aparelhamento
- Tipo: Beneficiamento
- Unidade: un
- Estoque: sim

Resultado esperado: bloqueado, pois beneficiamento nao e estoque fisico.

---

## 14. O que o operador nunca deve fazer

- Nunca cadastrar madeira como produto comum.
- Nunca publicar produto comum com DOF.
- Nunca publicar produto comum em m3.
- Nunca colocar estoque inicial simples em madeira dimensional.
- Nunca publicar madeira sem DOF antes da regra de lote interno.
- Nunca publicar deck antes da regra de conversao.
- Nunca publicar chapa fracionada antes da regra de sobra.
- Nunca cadastrar beneficiamento como produto estocavel.
- Nunca tentar contornar bloqueio alterando nome, categoria ou unidade.

---

## 15. Quando chamar suporte tecnico

Chame suporte tecnico quando:

- O produto real nao se encaixar em nenhum tipo liberado.
- O sistema bloquear um produto que parece correto.
- Houver necessidade de cadastrar madeira sem DOF.
- Houver necessidade de cadastrar deck.
- Houver necessidade de chapa fracionada ou sobra.
- O operador precisar cadastrar beneficiamento novo.
- Houver duvida sobre DOF, especie, dimensoes ou unidade.

---

## 16. Status de liberacao

| Item | Status |
|---|---|
| Produto comum | Liberado |
| Madeira com DOF basica | Liberada como produto base |
| Chapa inteira simples | Liberada com sinal explicito |
| Madeira sem DOF | Bloqueada |
| Deck | Bloqueado |
| Chapa fracionada | Bloqueada |
| Beneficiamento como estoque | Bloqueado |

---

## 17. Controle de qualidade do processo

Antes de liberar uso em producao, a supervisao deve testar:

- Produto comum sem DOF salva.
- Produto comum com DOF bloqueia.
- Produto comum com m3 bloqueia.
- Madeira com DOF sem especie bloqueia.
- Madeira com DOF sem dimensoes bloqueia.
- Madeira com DOF valida salva sem estoque inicial.
- Madeira sem DOF bloqueia.
- Deck bloqueia.
- Chapa fracionada bloqueia.
- Chapa inteira simples valida salva.
- Beneficiamento como estoque bloqueia.
- Barao dos Moveis nao sofre bloqueio por essas regras.

---

## 18. Observacao final

Este manual descreve o comportamento atual dos guardrails de cadastro. Ele nao autoriza cadastro em massa, seed, importacao automatica ou criacao de produtos reais sem conferencia operacional.

Qualquer novo tipo de produto deve passar por validacao de negocio e tecnica antes de ser liberado para publicacao.
