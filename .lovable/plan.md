

## Causa raiz

Existem **dois caminhos de gravação inconsistentes** para orçamentos:

| Camada | Onde grava o orçamento | Onde grava os itens |
|---|---|---|
| `SalesRepository.create` (UI nova MOVEIS) | `mod_crm.mod_crm_quotes` (via `vw_mod_crm_proposals`) | `mod_crm.mod_crm_quote_items` (direto) |
| Migração E2E que homologamos | `mod_comercial.orcamentos_propostas` | `mod_comercial.orcamentos_itens` |

Resultado:
1. Seu orçamento `ORC-2026-MO62ZNMV` foi para `mod_crm_quotes`.
2. Quando o repo tentou inserir itens em `mod_crm_quote_items`, a FK `quote_id → mod_comercial.orcamentos_propostas` (criada na nossa migração anterior) **rejeitou** o insert. O código só faz `console.error`, não lança erro — por isso o orçamento aparece sem itens.
3. Convert-to-order busca itens via `vw_mod_crm_quote_items` filtrando `quote_id=<id em mod_crm_quotes>` → 0 linhas → **"Este orçamento não possui itens"**.

A migração FK que aplicamos antes resolveu o caminho do E2E, mas **quebrou o caminho real do `SalesRepository`**.

## Escopo da correção (cirúrgica, sem refactor)

Manter a UI/repo como está e ajustar apenas a camada de banco para que os dois caminhos coexistam corretamente:

1. **Reverter a FK rígida** de `mod_crm.mod_crm_quote_items.quote_id` (não pode apontar para `mod_comercial.orcamentos_propostas` porque os orçamentos do `SalesRepository` vivem em `mod_crm.mod_crm_quotes`). Voltar a apontar para `mod_crm.mod_crm_quotes` — que é o destino real da view `vw_mod_crm_proposals`.

2. **Manter o trigger `INSTEAD OF INSERT` em `vw_mod_crm_quote_items`** já criado, que roteia para `mod_comercial.orcamentos_itens` quando o `quote_id` existe lá, e para `mod_crm_quote_items` caso contrário. Isso preserva o caminho E2E.

3. **Ajustar o RPC `generate_production_orders_from_quote`** (ou criar um wrapper) para aceitar orçamentos vindos de **ambas** as origens: ler itens em `mod_comercial.orcamentos_itens` OU `mod_crm.mod_crm_quote_items` para o mesmo `quote_id`. Hoje ele só olha um lado, por isso o convert-to-order falha.

4. **Não tocar** em: dashboard, layout, refactor amplo, dialogs, hooks de UI, nem alterar o `SalesRepository` em si.

## Validação após correção (mesma diretriz que você já aprovou)

- Reproduzir o caminho real do botão "Novo Orçamento" via SQL no tenant MOVEIS, gravando em `mod_crm_quotes` + `mod_crm_quote_items` (igual ao `SalesRepository`).
- Chamar `convertToOrder` (update + RPC) e confirmar geração de OS + Delivery.
- Devolver IDs reais: orçamento, item, OS, delivery.
- Você executa o smoke test final clicando "Converter em Pedido" no `ORC-2026-MO62ZNMV` que já está na tela.

## Entrega após validação

Fechamento separado em:
- **Bloqueante real** (apenas se algo falhar agora)
- **Importante 1ª semana**
- **Pós go-live**

Sem novas frentes.

