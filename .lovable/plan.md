
## Problema

Na tela `/auth/moveis` (e qualquer rota `/auth/*`), o botão de entrar já aparece como "Entrando…" antes do usuário clicar. Causa exata:

- `src/core/pages/Auth.tsx` linha 29: `const { signIn, loading: isLoading, ... } = useAuth();`
- Linhas 368-381: botão usa `disabled={isLoading}` e renderiza "Entrando…" quando `isLoading` é true.
- `AuthContext` mantém `loading = true` durante todo bootstrap/`validateAccess`. Enquanto o provider valida (ou trava em [1/3]), o botão da tela de login fica permanentemente em estado de spinner — sem nenhuma ação do usuário.

Isso é independente do usuário (Thalia, Cintia, Guto, qualquer um): qualquer visitante anônimo que abrir `/auth/moveis` enquanto o AuthProvider está em bootstrap vê o botão travado.

## Correção mínima (1 arquivo)

**Arquivo:** `src/core/pages/Auth.tsx`

1. Adicionar estado local `const [submitting, setSubmitting] = useState(false)`.
2. Em `handleLogin`: `setSubmitting(true)` antes de `await signIn(...)` e `setSubmitting(false)` no `finally`.
3. Trocar o `disabled={isLoading}` e o texto "Entrando…" do botão de **login** (linhas 365-381) para usar `submitting` em vez de `isLoading`.
4. Mesma troca para os botões de **forgot password** (linhas 282, 289-298) — usar `submitting` local (mesma flag ou outra dedicada).
5. Mesma troca para o **signup** (handleSignUp) — usar `submitting` local.
6. **Não alterar** o `useEffect` de redirect (linhas 93-98): esse continua dependendo de `isLoading + companyReady` (correto, é o estado real do contexto pós-login).

## Não tocar

- `AuthContext.tsx` (Sprint 1 já estabilizou)
- `ProtectedRoute.tsx`
- `useAuth.ts`
- RPC `get_my_profile_status` / migração
- Banco, RLS, policies, rotas, layout
- Módulos de Móveis / Madeiras
- Lógica de redirect pós-login

## Validação

1. Abrir `/auth/moveis` em aba anônima → botão deve aparecer "Entrar" (não "Entrando…").
2. Abrir `/auth/madeiras` → idem.
3. Digitar email/senha e clicar → botão vira "Entrando…" só após o clique e volta ao normal em caso de erro.
4. Login bem-sucedido → redirect para `/home` mantém o comportamento da Sprint 1 (espera `companyReady`).
5. Refresh logado → sem regressão.

## Riscos

Praticamente nulos: mudança isolada de UI, sem impacto em auth/banco/rotas. Se o `signIn` lançar exceção, o `finally` garante que o botão volta ao estado normal.

## Rollback

Reverter o único arquivo `src/core/pages/Auth.tsx`.
