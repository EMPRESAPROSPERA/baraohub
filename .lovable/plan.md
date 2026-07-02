## Objetivo

Consolidar o Plano de Contas do **Barão dos Móveis** eliminando as 8 contas com sufixo `-LEG` (legado). Remapear todas as transações vinculadas para a conta oficial equivalente e deletar as LEG. Escopo: banco de dados apenas; UI e Madeiras intocados.

## De-para proposto (para você aprovar/ajustar)

| LEG (origem) | Transações | Conta oficial (destino) |
|---|---:|---|
| `3.1.1-LEG` Compra de Mercadorias - LEGADO | 10 | `2.1` Custo de Mercadorias p/ Revenda |
| `4.1.1-LEG` Aluguel - LEGADO | 203 | `3.2.03` Aluguel |
| `4.2.1-LEG` Salários - MOI - LEGADO | 151 | `2.3.01` Salários Fábrica / Produção |
| `4.3.1-LEG` Comissões sobre Vendas - LEGADO | 38 | `3.3.01` Comissões de Vendas |
| `5.2-LEG` Juros sobre Empréstimos - LEGADO | 19 | `3.5.03` Juros Pagos |
| `6.1-LEG` Simples Nacional (DAS) - LEGADO | 24 | `4.1.010` Impostos e Taxas |
| `7.1-LEG` Pró-Labore Sócios - LEGADO | 30 | `3.1.04` Pró-Labore |
| `8.1-LEG` Compra de Máquinas e Equipamentos - LEGADO | 29 | `5.1` Máquinas e Equipamentos |

**Total remapeado:** 504 transações.

Se quiser trocar qualquer destino (ex.: `4.2.1-LEG` para `3.1.01 Salários ADM` em vez de fábrica), me diga antes de aprovar.

## Migração (executada em transação única)

```sql
BEGIN;

-- 1) Remapear transações LEG → conta oficial (8 UPDATEs, um por par)
UPDATE mod_finance.cash_entries SET chart_account_id = '<id_oficial>'
 WHERE chart_account_id = '<id_leg>';
-- ... repetir para cada par acima ...

-- 2) Deletar as 8 contas LEG do plano
DELETE FROM mod_finance.chart_of_accounts
 WHERE code LIKE '%-LEG';

COMMIT;
```

Verificação pós-migração:
- `SELECT count(*) FROM mod_finance.chart_of_accounts WHERE code LIKE '%-LEG'` → 0.
- Somatório de `amount` por `hub_company_id` antes/depois inalterado (nada some, só troca a categoria).

## Fora de escopo

- Nenhum outro ajuste no plano de contas.
- Nenhuma mudança em UI, hooks, tipos, RLS, ou Madeiras.
- Sem backup manual (Supabase mantém PITR).