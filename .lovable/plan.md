
# Card "Missão 550 – Indicadores do Grupo"

Card único e compartilhado, exibido na Home de **Barão das Madeiras** (verde) e **Barão dos Móveis** (azul). Mesma fonte de dados, mesma lógica, apenas o accent de cor muda.

## 1. Modelo de dados (novo schema `mod_group_goals`)

Isolado — não toca schema de Móveis (congelado) nem de Madeiras.

**`mod_group_goals.missions`** — configuração mensal
- `year_month` (date, dia 1 do mês, único)
- `target_madeiras` numeric (default 350000)
- `target_moveis` numeric (default 200000)
- `target_total` numeric generated (soma)
- `created_by`, timestamps

Seed automático: função `ensure_current_mission()` cria linha do mês corrente se não existir, com os defaults do doc.

**`mod_group_goals.entries`** — lançamentos que somam à meta
- `hub_company_id` (Madeiras ou Móveis)
- `year_month` (date)
- `amount` numeric > 0
- `source` enum: `quote_won` | `cash_entry` | `manual`
- `source_ref` text — chave de deduplicação:
  - `quote:<uuid>` para orçamento ganho
  - `cash:<uuid>` para receita do financeiro
  - `manual:<uuid>` para lançamento manual (uuid gerado)
- `description` text
- `entry_date` date (default hoje) — usado para agrupar no mês
- `created_by` uuid, `created_at`
- **UNIQUE (hub_company_id, source_ref)** → dedup absoluto

## 2. Alimentação automática (sem duplicar)

Dois triggers idempotentes, escopo restrito às duas empresas do grupo:

**a) `trg_group_goal_from_quote_won`** em `mod_crm.mod_crm_quotes`
- Dispara quando status vira `won`.
- Insere `entries` com `source='quote_won'`, `source_ref='quote:<uuid>'`, `amount = quote.total`.
- `ON CONFLICT (hub_company_id, source_ref) DO NOTHING`.

**b) `trg_group_goal_from_cash_entry`** em `mod_finance.cash_entries`
- Dispara após INSERT/UPDATE quando `type='receita'` e `status IN ('pago','conciliado')`.
- Insere `entries` com `source='cash_entry'`, `source_ref='cash:<uuid>'`.
- Se a cash_entry já veio de um quote won (source_ref começa com `quote:`), o INSERT vira `source_ref='quote:<uuid>'` — colide com o do trigger (a), **DO NOTHING**, sem duplicar.
- Isso satisfaz a regra "ambos, deduplicando por source_ref".

**Backfill inicial** roda uma vez para popular o mês corrente com o que já existe (won + receitas do mês), respeitando o mesmo unique.

## 3. Lançamento manual

- Qualquer usuário autenticado da empresa pode lançar (política RLS: `hub_company_id = current company do usuário`).
- Campos: valor, descrição (obrigatória), data (default hoje).
- Gera `source='manual'`, `source_ref='manual:<uuid_novo>'` — nunca colide.
- Autor gravado em `created_by` para auditoria.
- Edição/remoção: só o autor ou admin/manager (RLS separada).

## 4. UI — card na Home

Um único componente `MissaoGrupoCard` renderizado nas duas Homes. Detecta `businessType` só para escolher o accent (verde Madeiras / azul Móveis) e o destaque da "minha empresa".

Conteúdo (respondendo "% do grupo + ambas empresas"):
- **Topo:** "Missão 550 – <mês/ano>" + barra de progresso consolidada + `52% • R$ 286.000 / R$ 550.000 • faltam R$ 264.000`.
- **Duas mini-barras** lado a lado:
  - Madeiras: `R$ 210.000 / R$ 350.000 (60%)` — sempre verde.
  - Móveis: `R$ 110.000 / R$ 200.000 (55%)` — sempre azul.
  - A da empresa atual fica destacada (borda/sombra).
- **Rodapé:** botão `+ Lançamento manual` (abre dialog) e link `Ver histórico` (dialog com meses anteriores + lista de entries do mês, filtrável por origem).

Query única `useMissaoGrupo(yearMonth)` via React Query, invalida em INSERT no `entries` (realtime opcional; MVP: refetch on focus + após mutation).

## 5. Escopo e segurança

- **Móveis continua congelado**: nenhum arquivo do nicho é tocado. O trigger lê `mod_crm_quotes` (evento DB) sem alterar código de Móveis. O card é montado no `_base` da Home, que os dois nichos já consomem.
- Novo schema isolado com RLS por `hub_company_id` (mesma política dos outros módulos de grupo).
- GRANTs completos para `authenticated` e `service_role` na criação.

## 6. Entregáveis (build mode)

1. Migração: schema `mod_group_goals`, 2 tabelas, unique constraints, RLS+GRANTs, função `ensure_current_mission()`, 2 triggers, backfill do mês corrente.
2. Hook `src/modules/plataforma/home/_base/hooks/useMissaoGrupo.ts`.
3. Componente `src/modules/plataforma/home/_base/components/dashboard/MissaoGrupoCard.tsx` + `ManualEntryDialog.tsx` + `HistoricoDialog.tsx`.
4. Inserção do card em `Home.tsx` (uma linha, dentro do grid existente — sem refator de layout).

Nenhum outro arquivo é modificado. Sem alteração em rotas, menu ou módulos existentes.
