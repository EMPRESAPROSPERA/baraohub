## Problema identificado

Do I know what the issue is? Sim.

O pisca-pisca não vem do botão “Entrar”. O botão continua controlado por `submitting` local e só entra em loading após clique.

A causa mais provável, confirmada pelos logs atuais, é uma corrida no boot público de `/auth/madeiras`:

- `ThemeEngine` chama `useCompanyScope` mesmo na tela pública de login.
- `useCompanyScope` chama `ensureCompanySync()` antes de existir sessão Supabase restaurada.
- `ensureCompanySync()` chama `supabase.auth.getUser()` sem sessão e gera `AuthSessionMissingError`.
- Esse erro limpa storage de empresa e força re-renderizações/alternância de estado, causando a tela “piscar”.
- Em paralelo, o `AuthProvider` começa com `loading=true` e só solta pelo safety timeout de 8s quando não há sessão, o que reforça comportamento visual instável.

## Plano de correção cirúrgica

1. Ajustar somente o boot de autenticação/empresa, sem tocar módulos de Móveis/Madeiras:
   - Antes de `useCompanyScope` rodar `ensureCompanySync()`, verificar se existe sessão com `supabase.auth.getSession()`.
   - Se não houver sessão, não chamar `ensureCompanySync()` e não limpar storage nesse momento público de login.
   - Isso evita `AuthSessionMissingError` e elimina o ciclo de re-render no login.

2. Ajustar o estado inicial do `AuthProvider` para rota pública sem sessão:
   - No `INITIAL_SESSION` sem usuário, finalizar `loading` imediatamente.
   - Manter a validação completa quando houver usuário/sessão.
   - Preservar a validação direta no `signIn` que já foi adicionada.

3. Manter intocado:
   - `Auth.tsx` e o botão “Entrar”, salvo se os logs mostrarem necessidade direta.
   - RPCs, RLS, banco, rotas, layouts e módulos de nicho.
   - Fluxos específicos de Loja/Móveis e Madeiras.

## Validação depois da implementação

- Abrir `/auth/madeiras` sem sessão: tela deve ficar estável, sem piscar e sem `AuthSessionMissingError`.
- Abrir `/auth/moveis` sem sessão: mesmo comportamento.
- Digitar usuário/senha: botão continua “Entrar” até clicar.
- Clicar em “Entrar”: botão mostra “Entrando…” somente após clique.
- Login aprovado: valida perfil/empresa e redireciona para `/home`.
- Refresh logado: mantém `/home` sem voltar/piscar para `/auth`.

## Escopo afetado

Somente autenticação/escopo de empresa global no boot. Nenhuma regra de negócio, módulo congelado, layout de Móveis/Madeiras, banco ou RLS será alterado.

<presentation-actions>
<presentation-link url="https://docs.lovable.dev/tips-tricks/troubleshooting">Troubleshooting docs</presentation-link>
</presentation-actions>