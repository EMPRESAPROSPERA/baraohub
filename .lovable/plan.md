## Diagnóstico (causa raiz comprovada)

**1) Botão "Entrar" em loading antes do clique → JÁ ESTÁ RESOLVIDO**
- `src/core/pages/Auth.tsx` já usa `submitting` local (linhas 28, 113-118, 380).
- Confirmado pelo session replay: o botão só vira "Entrando…" após o clique e volta para "Entrar" rapidamente. Isso vale para `/auth/moveis` e `/auth/madeiras` (mesmo arquivo). **Nada a fazer aqui.**

**2) "Não consigo entrar" — causa real (logs)**
Console logs do login da Thalia (14:48:17 → 14:48:23):
```
[LOGIN] Disparando signIn centralizado
[AUTH] Auth Event: SIGNED_IN  (thaliaberna@gmail.com)
[AUTH] [1/3] Validating profile ... (foreground)
[AUTH] [1/3] done in 5010ms  →  step timeout (5000ms): get_my_profile_status
[AUTH] Profile fetch failed
```
- Auth Supabase retorna 200 OK em 95–576 ms (verificado em `auth_logs`).
- A RPC `public.get_my_profile_status` existe no banco, é `SECURITY DEFINER`, executa em **0.1 ms** (`EXPLAIN ANALYZE` confirmado) e a profile da Thalia está `status=approved, role=user`.
- Mesmo assim a chamada HTTP da RPC trava 5 s no cliente (a request **nem aparece** no painel de network do preview). Causa: o `supabase.rpc()` é disparado dentro de `setTimeout(...,0)` do callback `onAuthStateChange`, e nesse instante o JWT ainda não está propagado ao cliente PostgREST — a request fica enfileirada / abortada pelo re-render do AuthProvider em StrictMode (vários `AuthProvider initializing` no log).

**3) Segundo clique não faz nada**
Após o timeout, `lastCheckedUser.current` já está setado com o uid da Thalia. No próximo `SIGNED_IN`, o branch
```
if (lastCheckedUser.current !== currentUser.id) { … validateAccess … }
else { setLoading(false); }
```
cai no `else`, **não revalida**, `isAuthorized` segue `false`, e o `useEffect` de redirect nunca dispara. Por isso o segundo clique parece "não fazer nada".

## Correção mínima (1 arquivo: `src/core/systems/auth/context/AuthContext.tsx`)

Escopo cirúrgico, sem mexer em Móveis/Madeiras, RPCs, RLS, rotas, layout, ProtectedRoute, useAuth, Auth.tsx ou qualquer módulo de nicho.

1. **`signIn`** — após `supabase.auth.signInWithPassword({email, password})`, se não houver erro **e** `result.data.session?.user` existir, chamar `await validateAccess(result.data.session.user.id)` **diretamente** (foreground). Isso garante:
   - Validação acontece com JWT já anexado ao cliente (session vem dentro do próprio `result`).
   - Independe do timing do callback `onAuthStateChange` e de re-mounts do StrictMode.
   - Vale para 100% dos usuários (Thalia, Cintia, Guto, Haphaelle, etc.) — nenhum tratamento por e-mail/role.

2. **`onAuthStateChange`** — ajustar a guarda de "mesmo usuário":
   - Trocar `if (lastCheckedUser.current !== currentUser.id)` por:
     `if (lastCheckedUser.current !== currentUser.id || !isAuthorized)`.
   - Efeito: se a validação anterior falhou (timeout, rede, etc.), um novo `SIGNED_IN` (segundo clique, refresh token) **revalida** em vez de ficar mudo.
   - Continua usando `setTimeout(...,0)` para deferir (padrão Supabase v2) — só muda a condição de entrada.

3. **Nenhuma outra mudança.** O `validateAccess` em si (1/3 RPC, 2/3 empresas, 3/3 resolve empresa pela URL) permanece igual; o `withTimeout` continua como rede de segurança.

## Validação

- `/auth/moveis` e `/auth/madeiras` em aba anônima → botão aparece "Entrar".
- Login Thalia (`thaliaberna@gmail.com`) → console deve mostrar `[1/3] done in <500 ms>`, `[2/3] done`, `[3/3] resolved`, redirect para `/home`.
- Mesmo teste com Cintia (multi-empresa) e Guto (mono-empresa Madeiras): comportamento idêntico.
- Caso a 1ª validação ainda falhe por motivo de rede, clicar "Entrar" de novo agora **revalida** (não fica mudo).
- Refresh logado → cache + revalidação background mantêm o usuário em `/home`.

## Riscos

Baixíssimos. Não toca banco, RLS, rotas, módulos de nicho nem o componente Auth.tsx. A chamada extra de `validateAccess` no `signIn` pode coexistir com a do callback; como `lastCheckedUser.current` é setado pela primeira que terminar, a segunda apenas cai no `else` (setLoading(false)), sem duplicar trabalho relevante. O ajuste da guarda só **adiciona** revalidação no cenário hoje quebrado (falha anterior).

## Rollback

Reverter unicamente `src/core/systems/auth/context/AuthContext.tsx`.
