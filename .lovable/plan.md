## Diagnóstico

Auditei a view, a tabela base e o frontend. O erro `could not find the company_id column of vw_mod_rh_funcionarios in the schema cache` é **legítimo**: a coluna realmente não existe.

**Schema real (confirmado no banco agora):**

- `mod_rh.employees` (tabela base) e `public.vw_mod_rh_funcionarios` (view) expõem apenas: `id, user_id, name, email, cpf, phone, birth_date, address, position, department, salary, hire_date, role, is_archived, created_at, updated_at, hub_company_id`.
- **Não existe `company_id`** — só `hub_company_id`.

**Onde o frontend está errado** (`src/modules/gestao/rh/nicho/madereira/components/EmployeeForm.tsx`, linhas 78-83):

```ts
const employeeData = {
  name: data.name,
  company_id: currentCompanyId,    // ❌ coluna não existe → quebra o INSERT
  hub_company_id: currentCompanyId,
  role: data.role,
};
```

Esse `company_id` "Legacy" é exatamente o que dispara o erro do PostgREST no cadastro. A exclusão falha em sequência porque o registro nunca chegou a ser criado corretamente (e/ou o `user-management` recebe `userId` nulo).

A Edge Function `create-employee-user` em si já está correta (usa `hub_company_id` e `core.core_user_companies`). O problema atual é puramente no payload do frontend.

## Plano de correção (somente Madeiras, sem tocar Móveis)

### 1. Corrigir `EmployeeForm.tsx` (cadastro)
Arquivo: `src/modules/gestao/rh/nicho/madereira/components/EmployeeForm.tsx`

- Remover `company_id: currentCompanyId` do objeto `employeeData` (manter apenas `hub_company_id`).
- Remover o segundo lookup duplicado em `vw_core_profiles` (mesma query feita duas vezes em `Promise.all`).
- Manter `user_id` opcional (apenas quando email é informado e a edge function retorna sucesso).

### 2. Validar exclusão (`RH.tsx` / `RHAlt.tsx`)
- O fluxo `deleteEmployeeMutation` usa `from(TABLES.RH_EMPLOYEES).delete().eq('id', ...)` — isso já é compatível com a view.
- A chamada a `user-management` (`action: 'delete_user'`) só dispara se `employee.user_id` existir; nada a alterar aqui no schema. Vou apenas confirmar logs após o cadastro voltar a funcionar.

### 3. Validação pós-deploy
- Testar cadastro com e sem e-mail.
- Testar exclusão de funcionário com e sem `user_id`.
- Verificar logs da edge function `create-employee-user` e `user-management` se algo persistir.

### 4. Atualizar memória
Atualizar `mem://constraints/auth/employee-creation-edge-function` adicionando regra: **frontend NUNCA deve enviar `company_id` para `vw_mod_rh_funcionarios` — a view só aceita `hub_company_id`.**

## Fora de escopo

- Não tocar em Móveis (congelado em 26/04/2026).
- Não alterar a view `vw_mod_rh_funcionarios`, a tabela `mod_rh.employees`, nem RLS.
- Não alterar a edge function `create-employee-user` (já está correta).