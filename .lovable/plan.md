## Veredito da auditoria — nada a executar

Reli o código real e o estado da RPC no banco. Os 4 itens do pacote que você aprovou **já estão aplicados** em iteração anterior. Re-executá-los significaria sobrescrever código correto e gerar novo loop. Por isso esta resposta é uma plano de **validação apenas**, sem mudanças.

### Prova ponto a ponto

**1. RPC `generate_production_orders_from_quote` — colunas válidas**

Definição atual no banco (verificada agora) insere apenas em colunas reais de `mod_production.orders`:
```
INSERT INTO mod_production.orders
  (quote_id, customer_id, hub_company_id, product_name,
   quantity, status, quality_notes, created_at)
```
Todas existem na tabela física. Não há mais erro de schema.

**2. `QuotationModule.tsx` não acessa mais `mod_production` via REST**

- Linha 446: checagem usa `vw_mod_production_orders` (view exposta).
- Linha 544 e 576: criação de OS usa `supabase.rpc('generate_production_orders_from_quote', ...)`.
- Linha 606: comentário explícito "schema não exposto via PostgREST".

Nenhum `.from('mod_production...')` direto sobrou.

**3. `vw_mod_production_orders` na checagem de OS vinculada**

Já é a fonte usada em `quoteIdsWithOS` para decidir se mostra "Converter em Pedido". Conforme.

**4. `useCustomers.ts` traz endereço completo**

SELECT atual já inclui: `street_type, street_name, number, complement, neighborhood, city, state, zip_code, block, lot, condominium, km, reference, phone_secondary, full_address`. Suficiente para PDF.

### O que isso significa

- Não vou tocar em RPC.
- Não vou tocar em `QuotationModule.tsx`.
- Não vou tocar em `useCustomers.ts`.
- Não vou tocar em PDF, logística, dashboard, rotas.

### Validações que você pediu (executáveis por você agora, sem código novo)

1. **Aprovar orçamento → converter em pedido**
   - Em `/comercial/orcamentos/lista`, abrir um orçamento com itens, marcar como ganho, clicar "Converter em Pedido".
   - Esperado: toast "Pedido PED-YYYY-XXXX Criado!" + "N ordem(ns) de serviço gerada(s)".
   - Sem erro de schema (a RPC só usa colunas existentes).

2. **Confirmar criação em `mod_production.orders`** (eu rodo a query quando você me passar o ID do orçamento aprovado):
   ```sql
   SELECT id, quote_id, product_name, quantity, status, hub_company_id, created_at
   FROM mod_production.orders
   WHERE quote_id = '<ID_DO_ORCAMENTO>';
   ```

3. **Gerar PDF e confirmar endereço completo**
   - Abrir o orçamento → gerar PDF.
   - Esperado: rua, número, bairro, cidade/UF, CEP visíveis no bloco do cliente.
   - Se algum campo sumir, o problema está no **template do PDF**, não no fetch — e aí abrimos um ticket isolado SÓ para o template.

4. **Smoke test não-regressão MOVEIS**
   - Em MOVEIS: abrir um orçamento, marcar como ganho, converter em pedido.
   - Esperado: mesmo fluxo funciona (a RPC é compartilhada e cobre `mod_crm.mod_crm_quote_items`).

### Se alguma validação falhar

Me mande **o ID do orçamento + o erro exato (texto do toast ou console)**. Aí eu reabro escopo cirúrgico apenas no ponto que falhou — nada mais. Sem mexer em outras camadas.

### Próximo passo se tudo passar

Você define qual o "próximo bloco". Eu não vou propor nada novo até você dizer.
