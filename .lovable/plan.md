# Plano: Auditoria e estabilização do fluxo de convite por e-mail (RH)

## Diagnóstico até agora

O fluxo de convite RH usa a mesma função `create-employee-user` para Móveis e Madeiras. Em produção, usuários cadastrados em Móveis relatam não receber o e-mail. Não há logs recentes das edge functions `create-employee-user` nem `resend-employee-credentials`, o que sugere que:

1. Ou o botão “Salvar/Reenviar” não está chegando na função (falha no front),
2. Ou o SMTP customizado (Resend) está aceitando mas o domínio remetente/API key não está entregando (bounce silencioso, rate limit ou sender não verificado).

Também detectei um ponto frágil:
- `create-employee-user` chama `inviteUserByEmail(email, { redirectTo: '/reset-password' })`. Se o usuário já existia em `auth.users` (comum quando o cadastro é retentado), a função cai no ramo de `resetPasswordForEmail` — que usa outro template. O operador pensa que “enviou convite”, mas o e-mail que sai é o de **Reset Password**, cujo template pode estar desativado ou não configurado no Supabase.
- Não há telemetria pós-envio: a função não persiste sucesso/erro do envio real (o `inviteUserByEmail` retorna sucesso mesmo se o SMTP falhar posteriormente na entrega).

## Objetivo

Auditar o fluxo ponta-a-ponta, testar em produção com um endereço controlado, e liberar somente após validação de entrega efetiva do e-mail — sem alterar nada de Madeiras nem do congelamento de Móveis além do estritamente necessário no fluxo de convite.

## Escopo (cirúrgico)

Somente as duas edge functions de convite e um painel de diagnóstico no RH. **Não** mexer em UI de Móveis, schemas, RLS ou lógica de negócio.

## Etapas

### 1. Auditoria de configuração (sem código)
- Confirmar em Supabase Auth → Emails:
  - SMTP: host `smtp.resend.com`, user `resend`, senha = API Key, sender = `no-reply@grupoobarao.com.br` (ou o domínio verificado no Resend).
  - Templates **Invite user** e **Reset Password** ambos ativos com `{{ .ConfirmationURL }}`.
  - `Site URL` e `Redirect URLs` incluem `https://app.grupoobarao.com.br`.
- Confirmar em Resend: domínio `grupoobarao.com.br` com status **Verified** (SPF/DKIM/DMARC verdes) e API key com escopo `Sending access`.

### 2. Instrumentação nas edge functions
- Em `create-employee-user`:
  - Registrar em `console.log` estruturado: `{ action: 'invite'|'recover', email, userId, redirectTo, source: 'moveis'|'madereira', ts }`.
  - Retornar no response `action` (`invited` ou `recovered`) para o front saber qual template foi disparado.
- Em `resend-employee-credentials`:
  - Log estruturado idêntico + retornar `action: 'recover'`.
- Zero mudanças na assinatura pública nem na lógica de vínculo de empresa.

### 3. Correção cirúrgica de comportamento
- Quando o usuário já existe **e nunca fez login** (`last_sign_in_at` nulo em `auth.users`), reenviar como **invite** (chamando `admin.generateLink({ type: 'invite' })` + envio pelo próprio Supabase) em vez de `resetPasswordForEmail`. Isso resolve o caso “cadastrei duas vezes e o e-mail vira reset”.
- Fallback para reset apenas quando o usuário já tiver logado alguma vez.

### 4. Painel de diagnóstico no RH (Móveis e Madeiras, mesma tela)
- Botão “Testar envio para meu e-mail” dentro do card **Credenciais** que:
  - Chama `resend-employee-credentials` com o e-mail do admin logado.
  - Mostra o `action` retornado + timestamp.
  - Link direto para os logs da edge function (Supabase dashboard).
- Botão “Verificar status de convite” em cada linha da lista de funcionários: mostra `has_password`, `email_confirmed_at`, `last_sign_in_at`, `last_invite_sent_at` (via view read-only já existente `vw_core_profiles` + `auth.users` através de RPC read-only).

### 5. Teste em produção (validado antes de liberar)
1. Configurar um alias de e-mail controlado (ex.: `qa+moveis@grupoobarao.com.br`).
2. Cadastrar como funcionário em Móveis → verificar recebimento + link válido + reset de senha completo.
3. Repetir cadastro (usuário já existe) → validar que dispara invite, não recover.
4. Cadastrar em Madeiras com outro alias → validar isolamento.
5. Clicar “Reenviar” em ambos os casos → validar recebimento.
6. Só liberar após checklist verde.

## Fora de escopo
- Qualquer mudança visual/lógica em Móveis fora do card Credenciais.
- Mudanças em Madeiras além da mesma função compartilhada.
- Refatoração do sistema de roles / RLS.

## Riscos e mitigação
- **Rate limit Resend em produção**: já em SMTP customizado; monitorar via logs após teste.
- **Sender não verificado**: bloqueia entrega silenciosa; validado na etapa 1 antes de qualquer código.
- **Template Invite desativado no Supabase**: validado na etapa 1.

## Entrega
- 2 edge functions atualizadas (log + fallback invite/recover corrigido) e redeploy.
- Painel de diagnóstico no card Credenciais do RH.
- Checklist de teste executado com prints/logs anexados na resposta final.
