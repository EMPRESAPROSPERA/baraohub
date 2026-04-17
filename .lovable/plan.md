

## Auditoria — Resultado real

**Frontend Móveis está corretamente integrado ao banco:**
- Hooks (`useChartOfAccounts`, `useCostCenters`, `useBankAccounts`, `usePaymentMethods`) leem das views `vw_mod_finance_*` filtrando por `hub_company_id` ✅
- `effectiveCompanyId` resolve para o id Móveis: `f7e8d9c0-1234-5678-9abc-def012345678` ✅
- Edge function `finance-import-batch` insere em `mod_finance.transactions` com schema correto ✅

**O problema real é nos DADOS, não no código:**

| Cadastro | Estado atual Móveis | Conformidade c/ plano solicitado |
|---|---|---|
| Plano de contas | 71 contas genéricas (mistura madeireira + simples nacional) | ❌ Não tem "Venda de Móveis", "Venda de Colchões", "Venda de Estofados", "Receita de Montagem", etc. |
| Centros de custo | 10 centros, **incluindo "COMPRA DE MADEIRA" e "COMPRA MOVEIS"** | ❌ Faltam: Loja, Comercial, Entregas, Montagem, Estoque |
| `type` das contas | NULL em quase todas | ❌ Importador precisa de `type='receita'/'despesa'` |
| Formas pagamento | 4 (Dinheiro/Pix/Crédito/Débito) | ❌ Faltam: Boleto, Transferência, Cheque |
| Contas bancárias | 4 cadastradas | ✅ OK |

**Madeiras (`ca5a72d0-...`) não será tocado** — tem seu próprio conjunto de 23 contas.

## Plano de correção (3 etapas)

### 1. Migration de limpeza + reseed do plano de contas Móveis

**Apenas para `hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'`:**

a) **DELETE** das 71 contas atuais Móveis em `mod_finance.chart_of_accounts` que não tenham transações vinculadas (preservar referências).
b) Para contas **com transações**, manter linha mas atualizar `type` conforme prefixo do code (1.x→receita, 2.x/3.x→despesa, etc.).
c) **INSERT** das ~70 contas do plano simplificado solicitado:
   - 1.1.01–1.1.08 Receitas (`type='receita'`)
   - 1.2.01–1.2.04 Deduções (`type='receita'`)
   - 2.1.01–2.1.05 CPV (`type='despesa'`)
   - 2.2.01–2.2.05 Custos diretos (`type='despesa'`)
   - 3.1–3.5 Despesas operacionais (`type='despesa'`)
   - 4.x/5.x/6.x Ativos/Passivos/Patrimônio (`type='ativo'/'passivo'/'patrimonio'`)
d) **DELETE** centros de custo errados (COMPRA DE MADEIRA, COMPRA MOVEIS) que não tenham transações.
e) **INSERT** centros corretos: Loja, Comercial, Administrativo, Entregas, Montagem, Marketing, Estoque (idempotente).
f) **INSERT** formas de pagamento faltantes: Boleto, Transferência, Cheque.

Tudo idempotente via `ON CONFLICT (hub_company_id, code) DO NOTHING` / `WHERE NOT EXISTS`.

### 2. Garantir `type` populado para o importador funcionar

Atualizar coluna `type` em `mod_finance.chart_of_accounts` para todas as contas Móveis (NULL atualmente) — o `bradescoParser` resolve débito→despesa e crédito→receita; sem `type` correto a categorização sugerida quebra.

### 3. Verificação visual no frontend

Após a migration, validar em `/financeiro` (login Móveis):
- Aba **Plano de Contas**: lista as ~70 contas novas estruturadas
- Aba **Centros de Custo**: 7 centros corretos
- Aba **Formas de Pagamento**: 7 formas
- Tema azul mantido (já configurado por nicho)
- Reimportar `extrato_19-2.xls` → deve inserir 371 lançamentos com sucesso

## Escopo NÃO alterado
- Madeiras (`ca5a72d0-55af-4367-bb99-255b2c43c580`): zero alterações
- Código frontend: zero alterações (já está correto)
- Edge function `finance-import-batch`: já está correta
- Schema do banco, RLS, autenticação: sem mudanças

## Risco
Baixo. Operação restrita a `hub_company_id` Móveis, com proteção para contas/centros que tenham transações já vinculadas (preservadas, apenas com `type` atualizado).

