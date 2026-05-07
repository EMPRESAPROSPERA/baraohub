## Causa raiz (nova hipótese, validada)

A duplicidade **"Rua Rua Francisco Rodrigues, 87"** NÃO vem do prefixo concatenado pelo nosso código. Vem da própria string `full_address` armazenada no cliente, que já chega com `"Rua Rua Francisco Rodrigues, 87, Parque Campolim, ..."`.

Fluxo confirmado:
1. `SalesRepository.getById` (linha 258) preenche `customer_address` direto de `customer.full_address` — sem campos atômicos `street_name`/`street_type`.
2. `QuotationModule` chama `FurniturePDFService.prepareFurniturePayload(fullQuotation)`.
3. Dentro de `prepareFurniturePayload`, `customer.street_name` é `undefined` → cai no branch fallback de `formatStreetLine` (linhas 74-101 de `FurniturePDFService.ts`) que extrai o primeiro pedaço por vírgula: `"Rua Rua Francisco Rodrigues, 87"`.
4. A dedup de prefixo (`alreadyHasPrefix`) **só roda no branch de campos atômicos** (linha 67), nunca no branch fallback. Por isso o "Rua Rua" passa intacto.

A correção anterior só tratou o caso de prefixo concatenado (street_type + street_name). Não tratou string já corrompida no DB.

## Correção

Arquivo único: `src/modules/comercial/vendas/nicho/moveis/services/FurniturePDFService.ts`

1. Extrair a lógica de dedup de prefixo para uma função `stripDuplicatePrefix(text: string)` que detecta padrões `^(Rua|Avenida|Av\.?|Estrada|Rodovia|Travessa|Alameda|Praça|Viela)\s+\1\b` (case-insensitive) e remove a duplicata.
2. Aplicar `stripDuplicatePrefix` ao `candidate` final antes do `return` no branch fallback (após linha 100).
3. Aplicar também no branch atômico, ao `mainStreet` final (linha 112), por segurança.
4. Aplicar também ao `streetLine` resultante final em `prepareFurniturePayload` (linha 162), como rede de segurança contra qualquer outra fonte que monte string duplicada.

## Validação

Reabrir ORC-2026-MOVTEJJG e gerar PDF. O cabeçalho deve sair:
- ENDEREÇO: Rua Francisco Rodrigues, 87
- CEP: 18048-080
- BAIRRO: Parque Campolim
- CIDADE: Sorocaba

## Escopo

Alteração cirúrgica em 1 arquivo (FurniturePDFService.ts). Não toca DB, template, fluxo Madeiras nem dados existentes.
