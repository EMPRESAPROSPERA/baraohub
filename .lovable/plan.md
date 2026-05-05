## Causa raiz

Os logs do Auth mostram:

```
ERROR: relation "core_profiles" does not exist (SQLSTATE 42P01)
500: Database error creating new user
```

Existem 3 triggers `AFTER INSERT` em `auth.users` que rodam toda vez que a edge function `create-employee-user` chama `auth.admin.createUser`:

1. `core_handle_new_user` → tenta inserir em `public.core_profiles` (não existe; a tabela real é `core.profiles`)
2. `handle_new_user` → tenta inserir em `public.profiles` (não existe; só `core.profiles`)
3. `sync_user_company_from_metadata` → tenta ler `public.core_hub_companies` e gravar em `public.core_user_companies` (não existem; reais são `core.core_companies` / `core.core_user_companies`)

Qualquer um desses três triggers falhar aborta a transação inteira do `createUser` → 500. Isso quebra cadastro de funcionário tanto em Móveis quanto em Madeiras.

## Plano

Migration única recriando as 3 funções para apontar para os schemas corretos, com `ON CONFLICT DO NOTHING` e `EXCEPTION WHEN OTHERS` (warning, não falha) para nunca mais derrubar o `createUser`:

- `core_handle_new_user` → `INSERT INTO core.profiles (...)`
- `handle_new_user` → `INSERT INTO core.profiles (user_id, email, first_name, role, status)`
- `sync_user_company_from_metadata` → lê `core.core_companies` (status='active'), grava em `core.core_user_companies`

Não toco em código do Móveis (UI/edge function), só nos triggers compartilhados. Como triggers viviam quebrados há tempos, restaurá-los apenas DESTRAVA o cadastro — não muda comportamento de Móveis em produção (que já dependia do trigger funcionando para criar perfil).

Sem mudanças em RLS, sem mudanças em edge functions, sem mudanças em frontend.

## Validação após aplicar

1. Cadastrar funcionário em Móveis → deve criar sem erro 500.
2. Conferir que `core.profiles` recebeu a linha do novo user.
3. Conferir que `core.core_user_companies` vinculou à empresa.
