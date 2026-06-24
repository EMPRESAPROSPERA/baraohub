
# Correção cirúrgica: novo funcionário não recebe e-mail de convite

## Causa raiz (confirmada por leitura do código)

**Fluxo:** `EmployeeForm.tsx` (linha 116) → invoca edge function `create-employee-user`.

Em `supabase/functions/create-employee-user/index.ts` (linhas 101-107):

```ts
await supabase.auth.admin.createUser({
  email,
  password: tempPassword,
  email_confirm: true,    // <-- bypassa envio de e-mail
  user_metadata: { name },
});
```

`email_confirm: true` faz o Supabase criar o usuário **já confirmado** e **não disparar nenhum e-mail**. A `tempPassword` aleatória nunca chega a ninguém. O funcionário fica sem como entrar.

Em `supabase/functions/resend-employee-credentials/index.ts` (linhas 53-56) o mesmo problema:

```ts
await supabase.auth.admin.generateLink({ type: "recovery", email: targetEmail });
```

`generateLink` **apenas gera o link e o retorna no JSON** — não envia e-mail. Logo, o botão "reenviar credenciais" também não entrega nada.

O painel Supabase está usando SMTP padrão (built-in) e os templates "Invite user" e "Reset password" estão habilitados (visíveis no print). Portanto, ao chamar a API correta, o e-mail será efetivamente disparado.

> **Importante (produção):** o painel mostra o aviso *"You're using the built-in email service. This service has rate limits and is not meant to be used for production apps."* O fix abaixo resolve o problema imediato, mas o SMTP built-in tem limite agressivo (cerca de 2 e-mails/hora por projeto). Recomendo, em paralelo, configurar SMTP customizado (Resend/Sendgrid) em **Authentication → Emails → SMTP Settings**. Sem isso, em volume maior os e-mails de convite serão silenciosamente descartados pelo Supabase.

## Mudanças

### 1) `supabase/functions/create-employee-user/index.ts`

Substituir `auth.admin.createUser({ ..., email_confirm: true })` por `auth.admin.inviteUserByEmail`, que cria o usuário **e** dispara o template "Invite user":

```ts
const redirectTo = `${Deno.env.get("SITE_URL") ?? "https://app.grupoobarao.com.br"}/reset-password`;

const { data: created, error: createErr } =
  await supabase.auth.admin.inviteUserByEmail(email, {
    data: { name },
    redirectTo,
  });
```

- Remover `tempPassword` (não é mais necessária — o usuário define a senha ao clicar no convite).
- Manter intactos: detecção "e-mail já existe" (fallback para `vw_core_profiles`), `update` em `vw_core_profiles`, `upsert` em `vw_core_user_companies`, mapeamento de roles legacy, tratamento de erro/CORS.
- O tratamento de "already registered" no `catch` continua reaproveitando o `user_id` existente e refaz o vínculo de empresa (idempotente).

### 2) `supabase/functions/resend-employee-credentials/index.ts`

Substituir `auth.admin.generateLink({ type: 'recovery' })` por `auth.resetPasswordForEmail`, que efetivamente envia o e-mail:

```ts
const redirectTo = `${Deno.env.get("SITE_URL") ?? "https://app.grupoobarao.com.br"}/reset-password`;

const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
  redirectTo,
});
```

- Retorno passa a ser `{ success: true, email: targetEmail }` (drop do `action_link`, que não é usado pelo `CredentialsMonitorPanel`).
- Resto inalterado: lookup por `userId`, CORS, tratamento de erro.

### 3) Deploy

`supabase--deploy_edge_functions` para `["create-employee-user", "resend-employee-credentials"]`.

### 4) Verificação pós-deploy

- Criar um funcionário de teste no Móveis e confirmar via `supabase--edge_function_logs create-employee-user` que retornou 200.
- Consultar `auth_logs` (analytics) por `user_invited` / `recovery_requested` no e-mail testado.
- Verificar inbox do e-mail de teste.

## Fora de escopo (nada disso é alterado)

- `EmployeeForm.tsx`, `CredentialsMonitorPanel.tsx`, qualquer outro arquivo frontend (Móveis e Madeiras).
- `user-management/index.ts` (caminho diferente, não usado pelo RH).
- Tabelas, RLS, views, `mod_rh.employees`, `core_profiles`, `core_user_companies`, mapeamento de roles.
- Layout, navegação, módulos. Página `/reset-password` (já existente) é apenas o destino do link — não é tocada.
- Comercial, freeze de Móveis, lógica de nicho.

## Pendência operacional (informativa, não código)

Configurar SMTP customizado em **Authentication → Emails → SMTP Settings** para evitar rate limits do SMTP built-in em produção. Esse passo é manual no painel Supabase e não faz parte deste fix.
