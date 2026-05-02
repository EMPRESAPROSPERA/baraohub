## Diagnóstico real (auditado agora no banco)

### Erro 1 — "null value in column id of relation 'employees'" (cadastro)

A regra `rule_vw_mod_rh_funcionarios_insert` ativa hoje na view (migration `20260330214611`) faz:

```sql
INSERT INTO mod_rh.employees VALUES (NEW.*)
```

`NEW.*` inclui a coluna `id` da view, mas a view **não tem `DEFAULT gen_random_uuid()`** (só a tabela base tem). Como a regra cita `id` explicitamente via `NEW.*`, o default da tabela base é ignorado e entra `NULL` → quebra `NOT NULL` em `mod_rh.employees.id`.

A migration anterior (`20260128181708`) já tinha resolvido isso com `COALESCE(NEW.id, gen_random_uuid())`, mas a migration de 30/03 sobrescreveu sem o COALESCE. Por isso voltou.

### Erro 2 — "Edge Function returned a non-2xx status code" (exclusão)

Logs reais de `user-management` mostram:

```
AuthApiError: Database error deleting user (status 500, code unexpected_failure)
em auth.admin.deleteUser
```

Causa: a função tenta limpar tabelas que **não existem mais no schema `public`** (`profiles`, `user_companies`, `user_roles`, `employee_time_tracking`, `interviews`, `commercial_leads`, `conversations`) — todas migraram para `core.*` / `mod_rh.*` / `mod_attendance.*`. As deleções silenciosamente não fazem nada e, na hora do `auth.admin.deleteUser`, ainda existem FKs apontando para `auth.users` que bloqueiam:

- `core.profiles.user_id` (cascade ✓) e `core.profiles.approved_by` (**NO ACTION** → bloqueia se o usuário já aprovou alguém)
- `core.core_user_companies.user_id` (cascade ✓)
- `core.user_roles_legacy.user_id` (cascade ✓)
- `core.audit_logs.user_id` (set null ✓)

O bloqueador real é `core.profiles.approved_by` e qualquer outra FK NO ACTION/RESTRICT em schemas de módulos. Precisamos nulificar/limpar antes do `deleteUser`.

---

## Plano de correção (apenas Madeiras; Móveis congelado não é tocado, mas como ambos usam a mesma view/edge function, o fix beneficia os dois sem mudar UX)

### 1. Migration SQL — corrigir a regra de INSERT da view RH

Recriar `rule_vw_mod_rh_funcionarios_insert` listando colunas explicitamente e usando `COALESCE(NEW.id, gen_random_uuid())`. Mantém RETURNING * (PostgREST exige).

```sql
DROP RULE IF EXISTS rule_vw_mod_rh_funcionarios_insert ON public.vw_mod_rh_funcionarios;

CREATE RULE rule_vw_mod_rh_funcionarios_insert AS
ON INSERT TO public.vw_mod_rh_funcionarios
DO INSTEAD
INSERT INTO mod_rh.employees (
  id, user_id, name, email, cpf, phone, birth_date, address,
  "position", department, salary, hire_date, role, is_archived, hub_company_id
) VALUES (
  COALESCE(NEW.id, gen_random_uuid()),
  NEW.user_id, NEW.name, NEW.email, NEW.cpf, NEW.phone, NEW.birth_date,
  NEW.address, NEW."position", NEW.department, NEW.salary, NEW.hire_date,
  COALESCE(NEW.role, 'colaborador'), COALESCE(NEW.is_archived, false),
  NEW.hub_company_id
)
RETURNING *;
```

Cobre tanto Loja quanto Madereira (mesma view, schema único).

### 2. Reescrever `supabase/functions/user-management/index.ts` — case `delete_user`

Substituir as deleções "fantasma" por limpeza real do schema atual antes do `auth.admin.deleteUser`:

1. `update core.profiles set approved_by = null where approved_by = userId`
2. `delete from core.core_user_companies where user_id = userId`
3. `delete from core.user_roles_legacy where user_id = userId`
4. `delete from mod_rh.employees where user_id = userId` (best-effort; o frontend já faz a remoção do registro RH antes)
5. `delete from core.profiles where user_id = userId`
6. `auth.admin.deleteUser(userId)`

Cada passo com `try/catch` granular e log claro do passo que falhou (em vez de stack genérico do AuthApiError). Manter as travas de segurança (não permitir auto-deleção e proteção do superadmin `gutorazevedo@gmail.com`).

Também vou:
- Remover/deixar inertes os outros `case` legados (`approve_user`, `reject_user`, `create`, `create_user`) que ainda apontam para `public.profiles`/`public.user_roles` inexistentes — eles não são chamados pelo fluxo RH atual, mas hoje retornariam erros se invocados em outras telas. Vou apenas trocar `from('profiles')` por `schema('core').from('profiles')` e `from('user_roles')` por `schema('core').from('user_roles_legacy')` para não quebrar fluxos que ainda dependam deles.

### 3. Atualizar memórias

- `mem://constraints/auth/employee-creation-edge-function`: incluir nota sobre regra `rule_vw_mod_rh_funcionarios_insert` precisar de `COALESCE(NEW.id, gen_random_uuid())` e listar colunas explicitamente.
- Nova memória `mem://technical/auth/user-deletion-cleanup-order`: ordem obrigatória de limpeza antes de `auth.admin.deleteUser`.

### 4. Testes manuais (para você executar após o deploy)

Executar em ambas as empresas (Barão das Madeiras e Barão dos Móveis) na tela RH → Funcionários:

1. **Cadastro sem e-mail** (não cria auth user)
   - Preencher nome + cargo → Salvar
   - Esperado: toast "Funcionário cadastrado", aparece na lista, sem erro de schema cache.
2. **Cadastro com e-mail novo** (cria auth user via `create-employee-user`)
   - Esperado: toast de sucesso; usuário criado em `core.profiles` e vínculo em `core.core_user_companies`.
3. **Cadastro com e-mail já existente em outra empresa**
   - Esperado: vínculo extra criado (sem trocar empresa "casa").
4. **Exclusão de funcionário sem `user_id`**
   - Esperado: registro sumiu, sem chamada à edge function.
5. **Exclusão de funcionário com `user_id`**
   - Esperado: edge function `user-management` retorna 200, usuário sumiu de `core.profiles` e de `auth.users`.
6. **Trocar entre empresas Loja ↔ Madereira** e repetir 1, 4 e 5 para garantir isolamento por `hub_company_id`.

Logs a observar:
- `supabase--edge_function_logs create-employee-user`
- `supabase--edge_function_logs user-management`
- Network: status 200 nas requests para essas funções.

---

## Fora de escopo

- Não tocar em `mod_rh.employees` (schema), RLS, nem em outros módulos.
- Não unificar lógica Móveis/Madeiras — apenas o fix de DB e da edge function, ambos compartilhados, não muda UX de Móveis.
- Não alterar `create-employee-user` (já validado correto).
