# Corrigir erro "Backend não configurado" ao criar Meta Mensal

## Causa

`src/modules/financeiro/contas/components/ConfiguracoesFinanceiras.tsx` (versão genérica usada por `Financeiro.tsx` e `FinanceiroAlt.tsx`) chama direto `api.post('/finance/monthly-targets', ...)` sem checar `HAS_BACKEND`. Como `VITE_API_URL` está vazio em produção, o interceptor do `services/api.ts` rejeita a request → toast "Erro ao criar meta".

A variante nicho Madeiras (`nicho/madereira/components/ConfiguracoesFinanceiras.tsx`) já tem o padrão correto com fallback para a view `vw_mod_finance_monthly_targets`.

## Mudanças

Arquivo: `src/modules/financeiro/contas/components/ConfiguracoesFinanceiras.tsx`

1. Importar `HAS_BACKEND` junto com `api`:
   ```ts
   import { api, HAS_BACKEND } from "@/services/api";
   ```

2. **Query monthly-targets (linha ~242)** — fallback para Supabase view filtrando por `hub_company_id`:
   ```ts
   if (HAS_BACKEND) { ... api.get ... }
   const { data, error } = await supabase
     .from('vw_mod_finance_monthly_targets')
     .select('*')
     .eq('hub_company_id', companyId);
   if (error) throw error;
   return data ?? [];
   ```

3. **createTargetMutation (linha ~472)** — fallback insert na view, gerando `id` manualmente (regra `financeiro-monthly-targets-id-requirement`) e injetando `hub_company_id`:
   ```ts
   if (HAS_BACKEND) { return api.post(...) }
   const { data: result, error } = await supabase
     .from('vw_mod_finance_monthly_targets')
     .insert({ ...data, id: crypto.randomUUID(), hub_company_id: companyId })
     .select().single();
   if (error) throw error;
   return result;
   ```

4. Aplicar o mesmo padrão `if (HAS_BACKEND) { api.* } else { supabase fallback }` para as demais mutations/queries de configurações que estão sem fallback no arquivo genérico (centros de custo, plano de contas, payment-methods, etc.) — replicando exatamente o que já existe em `nicho/madereira/components/ConfiguracoesFinanceiras.tsx`. Isso evita o mesmo erro em outras abas (Plano de Contas, Centros de Custo, Métodos de Pagamento).

## Fora de escopo

- Nenhuma mudança em backend, RLS, schema ou na variante Madeiras (já correta).
- Sem mexer em Móveis (freeze respeitado — financeiro é compartilhado, mas só ajuste de fallback técnico).
- Sem novas migrations: a view `vw_mod_finance_monthly_targets` já existe e tem rule INSTEAD OF.

## Validação

Recriar uma meta em `/financeiro?config_tab=metas` → deve persistir e aparecer na lista sem toast de erro. Confirmar log no console: sem "Backend não configurado".
