## Diagnóstico (confirmado no banco)

Cronologia real do orçamento `ORC-2026-MS3HI4EQ` (`ec5e080a…`, Barão dos Móveis):

```text
17:11:53  orçamento criado
17:14:47  1ª conversão OK → OS cd6c1b03… criada com 1 item ("Mesa de Cabeceira")
17:32:55  orçamento EDITADO → itens apagados e reinseridos:
          - "Moldura de espelho" (qtd 1)
          - "Moldura de Espelho - 1.0x0.80" (qtd 2)
17:3x     nova tentativa de aprovar → ERRO
```

A RPC `public.generate_production_order_v2_from_quote` funciona assim: se já existe OS para o orçamento (`crm_quote_id`), ela **não** recria os itens; apenas confere `count(order_items) = count(quote_items)` e, se divergir, aborta com "está INCOMPLETA … Reparo manual proibido" (linhas 90‑100 da função).

Como a OS ficou com o item antigo (1) e o orçamento passou a ter 2 itens novos, a checagem falha para sempre. Não é um bug de contagem nem OS "incompleta" de verdade — é **OS desatualizada em relação ao orçamento editado após a conversão**. O status do orçamento continua `sent`, o que permite ao usuário reeditar e reaprovar, mas a RPC não tem caminho de ressincronização.

Ou seja, faltam duas coisas no fluxo: (a) a RPC não reconcilia itens de uma OS já existente; (b) a UI permite editar itens de um orçamento que já gerou OS.

## Correção proposta

Nota: Móveis está congelado desde 26/04/2026; esta mudança é uma correção de defeito bloqueante, restrita à RPC de conversão de Móveis e ao registro afetado. Nada de layout, nada de outros módulos.

### 1. Ressincronização de itens na RPC (migração)

Em `public.generate_production_order_v2_from_quote`, no ramo "OS já existe", trocar o `RAISE EXCEPTION` cego por uma reconciliação segura:

- Se a OS ainda **não entrou em produção** (status `aguardando`) e não possui apontamentos/etapas/QC/entrega vinculados: apagar os `mod_production.order_items` da OS e reinserir a partir dos itens atuais do orçamento (mesma lógica do bloco de criação, linhas 141‑158), depois revalidar a contagem e a view.
- Se a OS **já avançou** (status diferente de `aguardando`, ou já tem etapas/QC/entrega): manter o erro, mas com mensagem clara e acionável — "O orçamento foi alterado após a geração da OS X, que já está em produção. Reverta a alteração do orçamento ou cancele a OS antes de reaprovar." Sem reparo automático nesse caso, para não bagunçar chão de fábrica.
- Mantém idempotência: reaprovar sem edição não altera nada.

### 2. Regularizar a OS `cd6c1b03…` (na mesma migração ou pela própria RPC)

A OS está em `aguardando` e sem etapas — cai no caminho seguro do item 1. Após a migração, basta o usuário clicar em "Aprovar" novamente que a OS passa a refletir os 2 itens corretos. Se preferir, incluo o reparo desse registro específico na migração.

### 3. Guarda no frontend (opcional, recomendado)

Em `QuotationModule.tsx` (Móveis), sinalizar visualmente quando o orçamento já possui OS gerada, avisando que editar itens exigirá reaprovar para ressincronizar a OS. Sem alterar layout — apenas um badge/aviso no diálogo de edição.

## Validação após aplicar

1. Aprovar novamente `ORC-2026-MS3HI4EQ` → OS `cd6c1b03…` passa a ter exatamente os 2 itens de moldura, sem erro.
2. Reaprovar de novo sem editar → nada muda (idempotente), sem erro.
3. Editar um orçamento cuja OS já esteja em produção → erro explicativo, sem alterar a OS.
4. Conferir que nenhuma OS de Madeiras foi afetada (a RPC é exclusiva do hub de Móveis, com guarda de `hub_company_id`).

## Fora de escopo

- Alterar `finalize_moveis_quote`, fluxo financeiro, logística ou RLS.
- Bloquear edição de orçamento aprovado (mudança de regra de negócio — só se você pedir).
- Qualquer alteração em Madeiras.
