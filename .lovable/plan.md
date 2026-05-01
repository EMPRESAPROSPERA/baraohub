Vou corrigir dois problemas separados em paralelo:

## 1. Erro "Edge Function returned a non-2xx status code" ao cadastrar funcionário

**Causa raiz:** O frontend (`EmployeeForm.tsx`) chama a edge function `create-employee-user`, mas essa função **não existe** no projeto. Existe apenas `user-management` (com action `create`), que faz exatamente o trabalho necessário.

**Correção:**
- Criar a edge function `supabase/functions/create-employee-user/index.ts` como um wrapper enxuto que:
  - Recebe `{ email, name, companyId, role }`
  - Cria o usuário em `auth.users` via `supabase.auth.admin.createUser` (com tratamento de e-mail duplicado: vincula ao perfil existente da mesma empresa, ou retorna erro claro se for de outra empresa)
  - Atualiza o perfil em `core_profiles`/`profiles` com `name`, `company_id`, `role`, `status: 'approved'`
  - Sincroniza o role em `user_roles` (sistema oficial de roles)
  - Retorna `{ success: true, user_id }` para o frontend
  - Inclui CORS headers em TODAS as respostas (sucesso e erro)
- Não vou alterar o `EmployeeForm.tsx` — ele já chama corretamente.
- Respeita a regra do projeto: criação de funcionário sempre via edge function (memória `employee-creation-edge-function`).
- Usa o sistema oficial de 10 roles e converte qualquer role legado para core role antes de gravar.

## 2. Cursor "volta para Rua/Logradouro" ao digitar Cidade no formulário de endereço

**Causa raiz:** Em `WoodQuotationCustomerStep.tsx`, o `useEffect` que rola e foca o bloco de endereço tem dependência em `editingCustomer`. A cada tecla digitada, `editingCustomer` muda → o effect dispara → `scrollToAddress` chama `block.querySelector('input').focus()` → foca o **primeiro input do bloco**, que é Rua/Logradouro. Por isso o cursor "salta" para lá a cada letra digitada em qualquer outro campo (Cidade, Bairro, CEP etc.).

**Correção (cirúrgica, 1 arquivo):**
- Em `WoodQuotationCustomerStep.tsx`, mudar a dependência do `useEffect` de `[isEditing, editingCustomer, scrollToAddress]` para apenas `[isEditing]`.
- Resultado: o auto-scroll/auto-foco para o bloco de endereço acontece **uma única vez**, quando o usuário entra em modo edição — e nunca mais durante a digitação.
- Não altera nenhum outro comportamento (botão "Ver endereço" continua funcionando, salvar continua funcionando, layout idêntico).

## Escopo e segurança

- Móveis está congelado, mas estes são **bugs reportados pelo usuário** que impedem uso (cadastrar funcionário e editar endereço de cliente). A correção é mínima e cirúrgica.
- Nenhuma mudança de banco, RLS, schema ou regra de negócio.
- Nenhuma mudança visual.

## Arquivos

- **Criar:** `supabase/functions/create-employee-user/index.ts`
- **Editar:** `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx` (apenas as dependências de 1 useEffect)