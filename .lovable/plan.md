
# Auditoria de Login — Clientes Travando / Loop / Timeout

## 1. Sintomas confirmados (evidência)

Console em produção (`grupoobarao.com.br`):

```
[AUTH] Fresh login or no cache, full validation start
[AUTH] [1/3] Validating profile for 3952a385-... (foreground)
... (15s de silêncio)
[AUTH] Safety timeout reached (15s), forcing loading=false
[AUTH] AuthProvider initializing   ← REMONTA
[BOOT 26] ThemeEngine start
```

Auth logs Supabase: `/token` retorna **200 OK** em ~100ms.  
Ou seja: **login Supabase funciona**. O travamento é **pós-login**, dentro do `validateAccess` (passo [1/3] → nunca chega em [2/3]).

Além disso:
- AuthProvider aparece **inicializando 2x+** na mesma sessão → remontagem (provavelmente após o `setLoading(false)` forçado do safety timeout, algum boundary/lazy faz unmount).
- `ThemeEngine` mostra `companyId: "f7e8d9c0-1234-5678-9abc-def012345678"` — UUID **placeholder fixo** (não vem do banco). Indica fallback hardcoded sendo aplicado antes do contexto real.
- Cintia (multi-empresa) entra em loop específico em `/auth/moveis`.

## 2. Causa raiz provável (3 frentes)

### A. `validateAccess` trava no passo [1/3]
Query `supabase.from('vw_core_profiles').select('status, role').eq('user_id', ...).maybeSingle()` não responde nem com erro nem com sucesso → nenhum log [2/3]. Hipóteses:
1. **RLS recursiva** em `vw_core_profiles` (view sem `security_invoker` ou tocando `core.profiles` com policy que faz subquery em `core_user_companies` → `profiles` → loop).
2. **Sessão JWT não anexada** ainda quando o `onAuthStateChange` dispara (race do Supabase v2 — token só estabiliza no próximo tick).
3. **Cliente Supabase duplicado** (`src/integrations/supabase/client.ts` re-exporta `@/core/lib/supabase`, mas há também `staticClient.ts` e `dynamicClient.ts`). Se algum hook usa client diferente, a sessão não é compartilhada.

### B. Remontagem do AuthProvider
Quando safety timeout força `loading=false` sem `currentCompany`, o `ProtectedRoute` (Fase 1) ainda mostra spinner; o `Auth.tsx` não redireciona; mas algum effect/route remonta o provider, **reiniciando o `useEffect` e perdendo `lastCheckedUser`** → ciclo.

### C. Multi-empresa (Cintia)
Já mitigado parcialmente na Fase 1, mas depende de `validateAccess` chegar em [3/3] — se trava em [1/3], nada resolve.

## 3. Sprint 1 — Estabilização do login (alta prioridade)

**Objetivo:** garantir que 100% dos usuários completem `validateAccess` e cheguem em `/home` sem timeout.

### Arquivos alterados (máx. 4)
1. `src/core/systems/auth/context/AuthContext.tsx`
2. `src/core/lib/supabase.ts` (apenas se confirmar client duplicado)
3. `src/integrations/supabase/staticClient.ts` / `dynamicClient.ts` (remover/redirecionar se duplicado)
4. Migração SQL **somente leitura/auditoria** de `vw_core_profiles` (sem alterar — apenas verificar `security_invoker` e RLS de `core.profiles`)

### Mudanças
1. **Instrumentar `validateAccess`** com timeout interno por etapa (5s cada) + log de cada `await`. Se passo [1/3] estourar, logar `error` claro em vez de silêncio.
2. **Defer da validação** com `setTimeout(..., 0)` dentro do `onAuthStateChange` (padrão Supabase v2 oficial) — evita race do JWT.
3. **Garantir cliente único**: auditar `staticClient.ts` e `dynamicClient.ts`. Se forem `createClient` separados, remover e re-exportar `@/core/lib/supabase`.
4. **Substituir query da view** por consulta direta à tabela `core.profiles` via RPC `security definer` simples (`get_my_profile_status()`) — elimina risco de RLS recursiva.
5. **Remover safety timeout de 15s** ou reduzir para 8s **com retry** (1 tentativa) antes de forçar `loading=false`.
6. **Identificar fonte do UUID placeholder** `f7e8d9c0-1234-...` no `ThemeEngine` e removê-lo (não é dado real).

### Validação (testes obrigatórios)
- **Teste manual matriz** (planilha em `docs/qa/login-matrix.md`):
  | Usuário | Empresa | Rota entrada | Esperado |
  |---|---|---|---|
  | gutorazevedo@gmail.com | MADEIRAS | /auth/madeiras | /home verde |
  | cintiaberna08@gmail.com | MOVEIS | /auth/moveis | /home azul |
  | cintiaberna08 | MADEIRAS | /auth/madeiras | /home verde |
  | haphaelle | MOVEIS | /auth/moveis | /home azul |
  | usuário pendente | qualquer | qualquer | toast "não aprovado" |
- **Teste automatizado Playwright** (`tests/e2e/login.spec.ts`):
  - login Madeiras + assert URL `/home` em <5s
  - login Móveis + assert URL `/home` em <5s
  - refresh logado mantém empresa
  - logout limpa `localStorage`
- **Logs**: console deve mostrar [1/3] → [2/3] → [3/3] sem timeout.

### Riscos
- Mudança no client Supabase pode invalidar sessões ativas (todos clientes precisam relogar 1x).
- RPC nova exige migração — usuário aprovará antes.

### Rollback
- Reverter os 4 arquivos. Nenhuma alteração destrutiva em banco (RPC nova é apenas SELECT, pode ser dropada).

## 4. Sprint 2 — Robustez multi-empresa + observabilidade (média prioridade)

**Objetivo:** zerar reincidência e dar visibilidade para suporte.

### Arquivos alterados
1. `src/core/systems/auth/context/AuthContext.tsx` (refino)
2. `src/core/pages/Auth.tsx` (UX)
3. `src/core/systems/routing/components/ProtectedRoute.tsx` (refino)
4. Nova página `/diagnostico-login` (rota pública, sem auth) para suporte enviar ao cliente

### Mudanças
1. **Seletor de empresa explícito** após login para multiempresa (Cintia): se `accessibleCompanies.length > 1` e `selected_company` ausente, mostrar modal de escolha antes de redirecionar para `/home`.
2. **Botão "limpar cache e relogar"** visível no `/auth` quando detectar `auth_*_cache` inconsistente.
3. **Página `/diagnostico-login`**: lê `localStorage`, valida sessão, chama RPC de profile, mostra resultado human-readable e botão "copiar relatório".
4. **Telemetria leve**: gravar em `audit_logs` cada login bem-sucedido e cada falha de `validateAccess` (action: `login_success` / `login_validation_failed`) com tempo de cada passo.
5. **Toast específico** quando profile não encontrado vs RLS bloqueada vs RPC falhou (hoje todos caem em "loading=false" silencioso).

### Validação
- Matriz Sprint 1 **repetida**.
- Teste Cintia em `/auth` neutra → deve abrir seletor.
- `/diagnostico-login` testado em sessão válida e sessão expirada.
- Verificar `audit_logs` recebe `login_success` para 3 usuários teste.

### Riscos
- Modal de seleção adiciona 1 clique — UX precisa aprovação.
- `audit_logs` cresce — já tem RLS por empresa, sem risco de vazamento.

### Rollback
- Modal e página de diagnóstico são feature-flag (`VITE_FEATURE_LOGIN_DIAGNOSTICS`).

## 5. Fora de escopo (não tocar)
- Banco de Móveis (FREEZE 26/04/2026)
- Estrutura de rotas global
- Layout visual de outras telas
- Módulos de negócio (CRM, Estoque, RH, etc.)
- Políticas RLS de tabelas que não sejam `core.profiles` / `vw_core_profiles`

## 6. Critério de aceite final
1. 0 ocorrências de `Safety timeout reached` em 48h de produção.
2. Tempo médio login → /home < 3s (p95 < 6s).
3. Matriz de testes 100% verde.
4. Cintia loga em MOVEIS e MADEIRAS sem loop.
5. Suporte consegue diagnosticar falha via `/diagnostico-login` sem pedir F12.

## 7. Entregáveis por sprint
**Sprint 1** (1-2 dias): código + matriz manual + Playwright básico + relatório de auditoria do client Supabase.  
**Sprint 2** (2-3 dias): código + diagnóstico + telemetria + matriz repetida + documento de runbook para suporte.

---
**Aguardando aprovação para iniciar Sprint 1.** Nenhum arquivo será alterado antes do "ok".
