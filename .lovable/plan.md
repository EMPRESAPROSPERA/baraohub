## Correção P0 — Erro inesperado para usuários não-admin (Madeiras)

Escopo estritamente seguro: **somente código frontend**. Sem RLS, sem RPC, sem migration, sem vincular usuários, sem promover roles, sem tocar em Móveis.

### Arquivos a alterar

**1. Novo: `src/core/ui/components/NoCompanyAccess.tsx`**
Card amigável (verde Madeiras) exibido quando `effectiveCompanyId == null`.

**2. `src/core/modules/users/types/accessLevels.ts`**
Adicionar mapeamento das roles que existem no banco mas faltam no frontend:
- `'user'` → `LEVEL_4` (operacional)
- `'manager'` → `LEVEL_2` (gerencial)

Sem isso, ambos caem em LEVEL_7 (bloqueado).

**3. `src/core/hooks/useCompanyScopeCache.ts`**
Trocar `throw rpcError` por log + retorno `{ companies: [], defaultCompanyId: null }`. Hook deixa de derrubar o React tree quando RPC falha ou usuário não tem empresa.

**4. `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`**
- Guard: se `!isLoading && !effectiveCompanyId` → renderizar `<NoCompanyAccess/>`.
- Null-safety em `loadSavedColumns`: `Array.isArray(cols) ? cols.filter(...) : []`.

**5. `src/modules/operacional/estoque/nicho/madereira/pages/Estoque.tsx`**
- Guard: se `!companyData?.companyId` (após carregamento via `useCompanyScope`) → renderizar `<NoCompanyAccess/>` dentro do `ModularLayout`.

**6. `src/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx`**
- Já trata loading; trocar o spinner permanente por `<NoCompanyAccess/>` quando não está carregando e ainda assim não tem `companyId`.

**7. `src/modules/plataforma/home/_base/pages/Home.tsx`**
- Guard no topo do return: se `!scopeLoading && !companyId` → `<NoCompanyAccess/>`.

### Garantias

- ❌ Sem `INSERT` em `core.core_user_companies` (8 usuários de teste ignorados)
- ❌ Sem alterar RLS / RPC / migration
- ❌ Sem promover usuário
- ❌ Sem tocar em Móveis (alterações só em `nicho/madereira/*`, `home/_base` e core compartilhado com guards null-safe que beneficiam ambos os nichos sem mudar comportamento)

### Validação obrigatória pós-deploy

1. superadmin — todas as telas funcionam
2. admin — todas as telas funcionam
3. user com empresa — telas funcionam (sem tela de erro)
4. manager com empresa — telas funcionam
5. usuário sem empresa — vê card amigável, nunca crash
6. Móveis (`/moveis/*`) — sem regressão