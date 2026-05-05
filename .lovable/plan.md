## Problema

Cadastro de funcionário no Barão dos Móveis falha com:
> Erro ao criar usuário: Edge Function returned a non-2xx status code

Logs da edge function `create-employee-user` mostram repetidamente:
```
PGRST106: The schema must be one of the following: public, mod_finance, storage, graphql_public, mod_stock
```

## Causa raiz

A edge function `create-employee-user/index.ts` usa `supabase.schema("core").from("profiles")` e `.from("core_user_companies")`. O PostgREST remoto **não expõe o schema `core`**, então qualquer chamada falha.

A função irmã `user-management` já foi corrigida e usa as views públicas `vw_core_profiles` e `vw_core_user_companies` (auto-updatable, com RLS). A `create-employee-user` ficou usando o padrão antigo.

Observação: o `auth.admin.createUser` em si funciona (logs mostram `user_signedup` 200 OK). O 500 vem da etapa seguinte de upsert em `core.*`.

## Correção

Refatorar `supabase/functions/create-employee-user/index.ts` para espelhar o padrão da `user-management`:

1. Remover `const core = supabase.schema("core")`.
2. Trocar `core.from("profiles")` → `supabase.from("vw_core_profiles")` (select e update por `user_id`/`email`).
3. Trocar `core.from("core_user_companies")` → `supabase.from("vw_core_user_companies")` (upsert `{ user_id, company_id, is_default }` com `onConflict: "user_id,company_id"`).
4. Remover o upsert em `core.user_roles_legacy` (essa tabela também não é exposta) — `user-management` não faz isso e funciona; a role oficial já vai em `vw_core_profiles.role`. Se necessário no futuro, criar view/RPC dedicada.
5. Manter o tratamento de "email já existe" buscando o `user_id` em `vw_core_profiles` por email.
6. Tratar erro do update de profile como não-fatal (warning) e continuar para o vínculo de empresa, igual ao `user-management`.

Sem mudanças no frontend (`EmployeeForm.tsx`), nem em migrações, nem em RLS — as views já existem e o `user-management` já prova que esse padrão funciona.

## Arquivos afetados

- `supabase/functions/create-employee-user/index.ts` (única alteração)

## Validação

Após o deploy automático:
1. Cadastrar funcionário novo no RH do Barão dos Móveis → deve concluir com sucesso.
2. Cadastrar com email já existente → deve atualizar perfil/vínculo sem erro.
3. Conferir logs da edge function: sem `PGRST106`.
