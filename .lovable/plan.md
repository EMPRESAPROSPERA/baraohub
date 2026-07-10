## Contexto (dados reais confirmados no banco)

Consultei o Supabase e encontrei o padrão que casa com o sintoma:

- 5 usuários vinculados à empresa MOVEIS (`franbaraosdosmoveis`, `adriano.medina.martinez`, `oluan8776`, `oliveiraandressapacheco`, `fabioporcelli`) estão com `status=approved`, `email_confirmed_at` preenchido, **mas `last_sign_in_at = NULL`** — ou seja, nunca conseguiram entrar uma única vez.
- Todos têm `must_change_password=false`, então nunca receberam a senha temporária do fluxo `reset-password-temp`.
- O enum `core_user_role` só aceita `superadmin/admin/manager/user` — não existe "vendedor" em `core.profiles.role`. Vendedores ficam gravados como `role='user'`, então esse não é o gate que bloqueia.
- No `AuthContext.signIn`, se o `signInWithPassword` falhar, cai num toast "Erro no login". Se o usuário não tem senha real definida (só o hash inicial do signup sem confirmação de senha por email), o toast pode piscar e sumir rapidamente — dando a sensação de "não faz nada".

## Hipótese principal

O admin aprova o cadastro pela `UserApprovalModal`, mas o fluxo **não gera nem envia senha inicial**. O usuário abre o login, digita qualquer coisa, o botão pisca e nada acontece de perceptível — porque ele nunca teve credencial válida.

## Escopo da correção (pontual, sem tocar em nada além disso)

1. **Confirmar o comportamento no navegador** com Playwright: abrir `/auth/moveis`, tentar login com um dos emails acima usando senha aleatória, capturar screenshot + console para saber se é toast sumindo, botão travado em `submitting`, ou erro JS silencioso.
2. **Ajustar o toast do `signIn`** (`src/core/systems/auth/context/AuthContext.tsx`) para ficar mais visível (duration maior) e traduzir mensagens comuns do Supabase ("Invalid login credentials" → "Email ou senha incorretos. Se é seu primeiro acesso, clique em 'Esqueci minha senha' para receber a senha temporária.").
3. **Ligar geração automática de senha temporária na aprovação**: dentro de `UserApprovalModal` (ou hook equivalente), após aprovar com sucesso, invocar a edge `reset-password-temp` para o email do usuário. Isso já existe e já envia o email pelo Resend — só falta ser chamado no momento certo. Fica opt-in via checkbox "Enviar senha temporária por email" marcado por padrão.
4. **Adicionar botão "Reenviar senha temporária"** na listagem de usuários aprovados (ação de linha) para os casos existentes que já foram aprovados mas nunca receberam senha (os 5 vendedores atuais do Móveis).
5. **Validar** com Playwright: aprovar um usuário de teste (ou reenviar), confirmar que a chamada à edge retorna 200 e o `must_change_password` fica `true`.

## Fora de escopo

- Não altero enum `core_user_role`, não crio role "vendedor" no banco.
- Não mexo em RLS, `AuthContext.validateAccess`, gates de MOVEIS/MADEIRAS.
- Não toco em nada do Barão dos Móveis fora do que for necessário para o login funcionar (fluxo é global de auth).

## Detalhes técnicos

- Edge function reutilizada: `supabase/functions/reset-password-temp/index.ts` (já pronta, já envia por Resend, já seta `must_change_password=true`).
- Arquivos a editar:
  - `src/core/systems/auth/context/AuthContext.tsx` (mensagem de erro do `signIn`).
  - `src/core/modules/users/components/UserApprovalModal.tsx` (chamar edge após aprovar).
  - Componente da lista de usuários (ação "Reenviar senha temporária") — localizar via `rg` antes de editar.
- Nenhuma migration necessária.

## Entregáveis

- Screenshot Playwright antes/depois mostrando o toast legível.
- Evidência (log da edge) de que os 5 vendedores existentes receberam a senha temporária após clicar em "Reenviar".
