## Diagnóstico — erro ao cadastrar funcionário (Barão das Madeiras)

A edge function `create-employee-user` está retornando non-2xx porque tenta operar em tabelas que **não existem com esses nomes no schema exposto** (`public`). O schema real é:

| O que a função usa hoje | O que existe de verdade |
|---|---|
| `public.core_profiles` | **`core.profiles`** (schema `core`, não exposto via PostgREST) |
| `public.profiles` (legado) | não existe |
| `profiles.company_id` | só existe `hub_company_id` em `core.profiles` |
| `public.user_roles` (junção user_id+role) | **`core.user_roles_legacy`** tem (user_id, role); `core.user_roles` é apenas catálogo de definições |
| (nenhum vínculo a empresa) | precisa inserir em **`core.core_user_companies`** (user_id, company_id, is_default) |

Além disso, `supabase/config.toml` expõe apenas `["public", "storage", "graphql_public"]` — o schema `core` **não é acessível** pelo cliente PostgREST sem `.schema('core')`.

Resultado: `auth.admin.createUser` até pode funcionar (ou já existir), mas as etapas seguintes (`update core_profiles`, `upsert user_roles`) lançam erros silenciosos / retornam falha → a função responde 4xx/5xx, e o frontend mostra "Edge Function returned a non-2xx status code".

## Plano de correção (somente Madeiras / camada compartilhada de auth)

### 1) Expor o schema `core` no PostgREST
Em `supabase/config.toml`, mudar:
```
schemas = ["public", "storage", "graphql_public", "core"]
```
Isso permite usar `supabase.schema('core').from('profiles')` etc. (Não muda nada de Móveis — apenas habilita acesso já existente.)

### 2) Reescrever `supabase/functions/create-employee-user/index.ts`
Fluxo correto (todas as gravações vão para o schema `core`):

1. `auth.admin.createUser({ email, password tmp, email_confirm:true, user_metadata:{ name } })`. Se já existir, buscar via `supabase.schema('core').from('profiles').select('user_id, hub_company_id').eq('email', email).maybeSingle()`.
2. Se já tem perfil em outra empresa diferente de `companyId` → 409 com mensagem clara.
3. **Update em `core.profiles`** com payload alinhado ao schema real:
   - `name`, `email`, `hub_company_id: companyId`, `role: coreRole` (enum `core_user_role`), `status: 'approved'`, `is_active: true`.
   - **Remover** `company_id` (coluna inexistente).
4. **Upsert em `core.core_user_companies`** `{ user_id, company_id: companyId, is_default: true }` com `onConflict: 'user_id,company_id'` — sem isso o funcionário não tem vínculo multi-empresa para passar nas RLS.
5. **Sincronizar role legado em `core.user_roles_legacy`** (se a tabela legada ainda alimenta políticas), mapeando `coreRole` → equivalente legado mais próximo (`superadmin`, `admin_grupo`, `gerente_geral`, `colaborador`). Tornar best-effort (warn + continue).
6. Manter `mapToCoreRole()` (já está correto: produz superadmin/admin/manager/user, valores válidos do enum `core_user_role`).
7. Garantir que **toda** resposta — inclusive erros — retorna `corsHeaders`.
8. Logar com `console.error` o objeto de erro completo (`JSON.stringify(err, Object.getOwnPropertyNames(err))`) para que `supabase--edge_function_logs` mostre a causa real em problemas futuros.

### 3) Não tocar no frontend
`EmployeeForm.tsx` continua chamando `supabase.functions.invoke('create-employee-user', { body: { email, name, companyId, role } })` — a assinatura fica idêntica.

### 4) Validação
- Após deploy, criar um funcionário de teste com e-mail novo na empresa Madeiras → deve retornar `{ success:true, user_id }`.
- Repetir com e-mail já existente da mesma empresa → deve aceitar (reutiliza).
- Repetir com e-mail de outra empresa → deve retornar 409 com mensagem amigável.
- Conferir em `core.profiles`, `core.core_user_companies` e `core.user_roles_legacy` que as 3 linhas estão coerentes.

### Impacto / risco
- Camada de auth/RH é **compartilhada** entre nichos. A correção é estritamente técnica (alinhar nomes de tabelas ao schema real) e **não altera a UI/fluxo de Móveis** — Móveis continua congelado.
- Expor `core` no PostgREST é seguro porque RLS já está ativa nas tabelas; apenas remove a necessidade de bypass via service role para essas operações específicas.

### Arquivos alterados
- `supabase/config.toml` (adicionar `"core"` em `schemas`)
- `supabase/functions/create-employee-user/index.ts` (reescrever lógica de profile/role/empresa)

### Observação para memória
Depois da correção, vou registrar/atualizar memory `employee-creation-edge-function` com os nomes reais (`core.profiles`, `core.core_user_companies`, `core.user_roles_legacy`) para evitar regressão futura.