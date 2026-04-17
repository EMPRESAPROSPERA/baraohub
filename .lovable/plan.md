

## Plano: Seed do Plano de Contas Padrão — Barão dos Móveis

### Objetivo
Inserir/atualizar no banco o plano de contas hierárquico fornecido (categorias → subcategorias) para o tenant **Barão dos Móveis**, mantendo a fonte única (`mod_finance.chart_of_accounts`, lida via `vw_mod_finance_chart_of_accounts`) já consumida pelo formulário Novo Lançamento e pela aba Configurações.

### Auditoria (a fazer antes de inserir)
1. Confirmar `hub_company_id` da Barão dos Móveis (`SELECT id, name FROM core.hub_companies WHERE name ILIKE '%móveis%'`).
2. Listar contas atuais do tenant (`SELECT code, name, type, parent_id FROM mod_finance.chart_of_accounts WHERE hub_company_id = '<moveis_id>' ORDER BY code`).
3. Verificar enum/coluna `type` aceita: `receita`, `despesa`, `ativo`, `passivo`, `patrimonio` (ajustar se restringir a `receita|despesa`).
4. Conferir colunas existentes: `id, code, name, type, parent_id, hub_company_id` + se existe `category` ou `level`.

### Estrutura a inserir (mapeada do texto)

**Nível 1 — Grupos (categorias principais)**
- `1` Receitas (receita)
- `2` Custos (despesa)
- `3` Despesas Operacionais (despesa)
- `4` Ativos (ativo)
- `5` Passivos (passivo)
- `6` Patrimônio (patrimonio)

**Nível 2 — Subgrupos (12 itens)**: 1.1, 1.2, 2.1, 2.2, 3.1–3.5, 4.1–4.3, 5.1, 6 (subitens diretos)

**Nível 3 — Contas analíticas (~75 itens)**: todos os códigos `X.Y.ZZ` listados

Total: **~93 registros** com hierarquia via `parent_id`.

### Implementação

**1. Migration única** (`supabase/migrations/<ts>_seed_chart_accounts_moveis.sql`):
```sql
DO $$
DECLARE
  v_company uuid;
  v_p1 uuid; v_p11 uuid; v_p12 uuid; -- grupos e subgrupos
  -- ... demais variáveis
BEGIN
  SELECT id INTO v_company FROM core.hub_companies WHERE name ILIKE '%móveis%' LIMIT 1;

  -- UPSERT grupo nível 1
  INSERT INTO mod_finance.chart_of_accounts (code, name, type, hub_company_id)
  VALUES ('1', 'Receitas', 'receita', v_company)
  ON CONFLICT (hub_company_id, code) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_p1;

  -- subgrupo nível 2
  INSERT INTO mod_finance.chart_of_accounts (code, name, type, parent_id, hub_company_id)
  VALUES ('1.1', 'Receita de Vendas', 'receita', v_p1, v_company)
  ON CONFLICT (hub_company_id, code) DO UPDATE SET parent_id = EXCLUDED.parent_id
  RETURNING id INTO v_p11;

  -- analíticas nível 3
  INSERT INTO mod_finance.chart_of_accounts (code, name, type, parent_id, hub_company_id) VALUES
    ('1.1.01','Venda de Móveis','receita', v_p11, v_company),
    ('1.1.02','Venda de Decoração e Acessórios','receita', v_p11, v_company),
    -- ... demais
  ON CONFLICT (hub_company_id, code) DO UPDATE SET parent_id = EXCLUDED.parent_id, name = EXCLUDED.name;

  -- Repete padrão para grupos 2, 3, 4, 5, 6
END $$;
```

Pré-requisito: **constraint UNIQUE (hub_company_id, code)** — verificar e criar se não existir.

**2. Centros de custo** (mesma migration):
```sql
INSERT INTO mod_finance.cost_centers (code, name, hub_company_id) VALUES
  ('CC01','Loja',          v_company),
  ('CC02','Comercial',     v_company),
  ('CC03','Administrativo',v_company),
  ('CC04','Entregas',      v_company),
  ('CC05','Montagem',      v_company),
  ('CC06','Marketing',     v_company),
  ('CC07','Estoque',       v_company)
ON CONFLICT (hub_company_id, code) DO UPDATE SET name = EXCLUDED.name;
```

### Validação
- `/financeiro?config_tab=plano-contas` (Móveis): hierarquia completa visível.
- `/financeiro?config_tab=centros-custo`: 7 centros listados.
- Form Novo Lançamento: dropdowns mostram a mesma lista.
- Madeiras: zero alterações (filtro `hub_company_id` isola).

### Escopo NÃO alterado
- Madeiras, schema RLS, edge functions, código frontend.

### Risco
Baixo. Operação idempotente (UPSERT por `hub_company_id + code`).

