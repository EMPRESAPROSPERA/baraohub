## Diagnóstico

### Causa raiz do "Edge Function returned a non-2xx status code"

Os botões "Reenviar Credenciais de Acesso" nos cards de funcionário (`RH.tsx:751`, `RHAlt.tsx:747`, `CredentialsMonitorPanel.tsx:50`) invocam a função com:

```json
{ "employeeId": "...", "companyId": "..." }
```

Mas `supabase/functions/resend-employee-credentials/index.ts` só reconhece `userId` ou `email`. Sem nenhum dos dois, retorna **400** com `"Informe userId ou email do funcionário"` → o cliente traduz em "Edge Function returned a non-2xx status code".

Prova: o botão de teste (linha 88 do `CredentialsMonitorPanel`) envia `{ email }` e o log mostra `resend_sent` com sucesso (`gutorazevedo@gmail.com`, 2497 ms). A função em si e o Resend estão OK — é só o payload dos cards que não é aceito.

### Causa do redirect não cair em `/reset-password`

`redirectTo` já aponta para `${SITE_URL}/reset-password` (linha 55). Duas causas possíveis para o link do email não abrir essa página:

1. **`SITE_URL` não está configurada como secret** (confirmado: não existe em secrets). O código cai no fallback `https://app.grupoobarao.com.br/reset-password`, que é correto — então isso **não** é o problema em produção.
2. **`/reset-password` não está na lista de Redirect URLs permitidas** no Supabase Auth Dashboard. Quando `redirectTo` não bate com a allow-list, o Supabase ignora e usa a Site URL padrão (normalmente `/` ou `/login`). **Este é o motivo mais provável** de o link cair em outro lugar.

## Correções (escopo cirúrgico — só nicho Madeiras/RH)

### A. `supabase/functions/resend-employee-credentials/index.ts`

Aceitar `employeeId` no body além de `userId`/`email`. Quando só vier `employeeId`, resolver o email consultando `vw_mod_rh_employees` (view pública já usada no módulo RH Madeiras) pelo `id`. Nada mais muda — logging, CORS, tratamento de erro, `redirectTo` para `/reset-password` continuam idênticos.

Fluxo de resolução do email dentro da função:
1. Se `email` veio no body → usa direto (já funciona).
2. Se `userId` veio → busca em `vw_core_profiles` (já funciona).
3. **Novo:** se só `employeeId` veio → busca `email` em `vw_mod_rh_employees` filtrando por `id = employeeId`.

### B. Deploy + verificação

- `supabase--deploy_edge_functions(["resend-employee-credentials"])`.
- Testar botão "Enviar e-mail de teste" (envia `email`) → deve continuar 200.
- Testar botão "Reenviar Credenciais" no card → deve passar de 400 para 200.
- Conferir log `resend_sent` com email resolvido.

### C. Ação do usuário no Supabase Auth Dashboard (fora de código)

Para o link do email realmente abrir `/reset-password`, garantir que a URL esteja na allow-list:

- Authentication → URL Configuration → **Redirect URLs**: adicionar
  - `https://app.grupoobarao.com.br/reset-password`
  - `https://baron-uni-nexus.lovable.app/reset-password` (publicado)
  - `https://id-preview--20fabbcf-d689-4607-bb44-9e9fdd9dfc52.lovable.app/reset-password` (preview)
- **Site URL** pode ficar como `https://app.grupoobarao.com.br`.

Isso não é alterável via código — vou deixar o link para você aplicar depois do deploy.

## Fora de escopo (não será tocado)

- Nicho **Móveis** (congelado).
- UI dos cards (`RH.tsx`, `RHAlt.tsx`, `CredentialsMonitorPanel.tsx`) — payload atual já está correto; quem se adapta é o backend.
- Página `/reset-password` — já existe e está correta (fluxo padrão Supabase com hash `#access_token=...&type=recovery`).
- Templates de email do Supabase, DNS, Resend, outras edge functions, RLS, schemas.
