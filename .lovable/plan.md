
Plano: diagnosticar e corrigir o login no preview do Barão dos Móveis (`/auth/moveis`).

1. O que sei até agora
- O fluxo de login está em `src/core/pages/Auth.tsx`.
- Após `signInWithPassword`, o código faz, em sequência:
  1) SELECT em `vw_core_profiles` por `user_id` com `.single()` → se der erro, faz `signOut`
  2) Verifica `status === 'approved'` ou `role === 'superadmin'` → senão faz `signOut`
  3) Chama `syncUserCompany()` → se `!isValid`, faz `signOut`
  4) Chama RPC `get_user_accessible_companies` → se erro, `signOut`
  5) Se `selected_company === 'MOVEIS'` e não houver match em `core_companies.code`, faz `signOut`
- Na rota `/auth/moveis`, `localStorage.selected_company = 'MOVEIS'` é forçado. Qualquer falha em qualquer um dos passos acima derruba a sessão silenciosamente, dando a impressão de “não entra”.
- Não há logs de erro disponíveis (console e network estão vazios neste snapshot), então preciso instrumentar para identificar exatamente em qual etapa o login está caindo.

2. Hipóteses prováveis (em ordem)
- H1: o usuário usado no preview não está vinculado à empresa de código `MOVEIS` em `core_user_companies`/`vw_core_profiles`, então cai no bloco “Acesso não autorizado” e é deslogado.
- H2: `vw_core_profiles` não devolve linha para o `user_id` (perfil não criado) → cai no `profileError` e é deslogado.
- H3: `syncUserCompany()` retorna `isValid=false` para esse usuário no contexto MOVEIS.
- H4: RPC `get_user_accessible_companies` falhando por permissão/erro de schema.
- H5: caso menos provável — bundle do preview ainda em estado inconsistente (já tratado em mensagens anteriores), mas hoje o login chega a renderizar, então o problema é na lógica pós-`signInWithPassword`, não no boot.

3. Correção / abordagem
- Passo A — Diagnóstico cirúrgico (não invasivo):
  - Adicionar `console.log` detalhados em cada etapa do `handleLogin` em `src/core/pages/Auth.tsx`:
    - resultado do `signInWithPassword`
    - resultado do SELECT em `vw_core_profiles`
    - resultado de `syncUserCompany`
    - resultado de `get_user_accessible_companies` (lista de códigos)
    - valor de `selected_company` e match
  - Trocar os `toast` genéricos por toasts mais específicos por etapa, para o usuário ver onde travou em vez de ser deslogado em silêncio.
- Passo B — Correção pela causa raiz, dependendo do log:
  - Se H1: verificar no banco se o usuário tem vínculo com a empresa MOVEIS em `core_user_companies` e, se não tiver, criar o vínculo via migração específica para esse usuário (sem alterar regra global).
  - Se H2: verificar/criar o registro em `core_profiles` com `status='approved'` ou ajustar `vw_core_profiles` para devolver o usuário corretamente.
  - Se H3/H4: corrigir `syncUserCompany` ou a RPC `get_user_accessible_companies` apenas no que estiver retornando inválido — sem refatoração ampla.
- Passo C — Não alterar:
  - Não tocar em `/auth/madeiras`, no fluxo de Madeiras, no bootstrap, nem em outros módulos.
  - Não alterar RLS de tabelas multi-tenant sem análise específica (proteção da camada compartilhada).
  - Não mexer em providers de autenticação do Supabase pelo lado do app — se o login funcionar no published e falhar só no preview, é configuração de ambiente, não código.

4. Verificação obrigatória após implementar
- Abrir `/auth/moveis` no preview
- Tentar login e observar:
  - qual etapa loga sucesso/erro no console
  - qual toast específico aparece (se houver)
- Confirmar redirecionamento para `/dashboard` quando o usuário tem acesso à MOVEIS
- Confirmar mensagem clara “Acesso não autorizado a Barão dos Móveis” quando o usuário realmente não tem o vínculo (em vez de só “não entra”)
- Validar que o login em `/auth/madeiras` continua funcionando (não-regressão)

5. Escopo
- Alterar somente `src/core/pages/Auth.tsx` (logs + toasts específicos)
- Possível ajuste pontual em `companySync.ts` ou migração de vínculo do usuário, dependendo do diagnóstico — sem refatoração global, sem mexer em outros módulos.

6. Pergunta única que pode acelerar a correção
- Confirme: o e-mail que está tentando logar no `/auth/moveis` já consegue logar no `/auth/madeiras` no mesmo preview? Isso isola se é “usuário sem vínculo com MOVEIS” (H1) versus “problema geral de auth” (H2/H3/H4).
