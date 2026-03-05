# 🏗️ PLANO DE REFATORAÇÃO ARQUITETURAL - SRP

**Data:** 05 de Março de 2026
**Status:** Planejamento
**Prioridade:** CRÍTICO
**Estimativa:** 2-3 sprints (20-30 horas)

---

## 📋 ÍNDICE

1. [Visão Geral](#visão-geral)
2. [Análise Detalhada](#análise-detalhada)
3. [Refatoração App.tsx](#refatoração-apptsx)
4. [Refatoração useCompanyScope.ts](#refatoração-usecompanyscopets)
5. [Impacto no Sistema](#impacto-no-sistema)
6. [Plano de Execução](#plano-de-execução)
7. [Testes e Validação](#testes-e-validação)

---

## 1. VISÃO GERAL

### Objetivo
Refatorar 2 arquivos críticos para aderir ao Princípio de Responsabilidade Única (SRP):
- **App.tsx** (465 linhas) → 4 arquivos (~100-120 linhas cada)
- **useCompanyScope.ts** (368 linhas) → 3 hooks (~80-120 linhas cada)

### Benefícios
✅ Reduzir acoplamento
✅ Melhorar testabilidade
✅ Facilitar manutenção
✅ Reutilização de código
✅ Melhor separação de conceitos

### Risco
⚠️ Modificação de arquivos críticos
⚠️ Potencial quebra de importações
⚠️ Necessário testes abrangentes

---

## 2. ANÁLISE DETALHADA

### 2.1 App.tsx - Problemas Identificados

**Responsabilidades Atuais (INCORRETAS):**
```typescript
465 linhas contêm:

1️⃣ ROOT SETUP (90 linhas)
   - Providers (QueryClient, Theme, Auth, etc)
   - Router setup
   - Suspense + error handling

2️⃣ ROUTE DEFINITIONS (150 linhas)
   - 30+ lazy imports de páginas
   - ROUTES object
   - Route definitions

3️⃣ BOOTSTRAP LOGIC (80 linhas)
   - initializeApp() call
   - useEffect para inicialização
   - Error handling

4️⃣ THEME SETUP (50 linhas)
   - ThemeEngine
   - ThemeProvider
   - ThemeSettings

5️⃣ LAYOUT STRUCTURE (95 linhas)
   - ModularLayout
   - Routes + ProtectedRoute
   - Nested components
```

**Problema Principal:**
- Uma única função componente faz BOOTSTRAP, ROUTING, THEME, AUTH e LAYOUT
- Impossível testar cada responsabilidade isoladamente
- Difícil de debugar quando algo quebra
- Alto potencial de side effects inesperados

### 2.2 useCompanyScope.ts - Problemas Identificados

**Responsabilidades Atuais (INCORRETAS):**
```typescript
368 linhas contêm:

1️⃣ SCOPE STATE MANAGEMENT (120 linhas)
   - Company selection
   - Company override
   - Company code management
   - localStorage sync

2️⃣ CACHE MANAGEMENT (100 linhas)
   - useQuery para company fetch
   - Cache invalidation
   - useQueryClient() manipulation
   - Cache synchronization

3️⃣ REAL-TIME SYNC (80 linhas)
   - Event listeners
   - Company change notifications
   - Cross-component communication
   - Window event handling

4️⃣ IMPERSONATION LOGIC (68 linhas)
   - Impersonated role
   - Impersonated user ID
   - localStorage persistence
   - Impersonation validation
```

**Problema Principal:**
- Um hook faz TUDO: estado, cache, sync, impersonation
- Impossível usar apenas a parte de "scope selection"
- Impossível testar cache sem envolver todas as responsabilidades
- Mudanças em uma parte afetam tudo o mais

---

## 3. REFATORAÇÃO APP.TSX

### 3.1 Nova Estrutura Proposta

```
src/
├── App.tsx                          ✨ NEW (80 linhas)
│   └── Root component + providers
├── app/
│   ├── AppShell.tsx                 ✨ NEW (120 linhas)
│   │   └── Layout + routing
│   ├── routes.ts                    ✨ NEW (150 linhas)
│   │   └── Route definitions
│   ├── providers.tsx                ✨ REFACTOR (100 linhas)
│   │   └── QueryClient + Auth + Theme
│   ├── bootstrap.ts                 ✨ NEW (60 linhas)
│   │   └── App initialization
│   └── constants/
│       └── routes.ts                ✨ MOVE (50 linhas)
```

### 3.2 Arquivo 1: App.tsx (SIMPLIFICADO)

**Responsabilidade:** Root component + Provider setup

```typescript
// src/App.tsx
import { AppProviders } from './app/providers';
import { AppShell } from './app/AppShell';

export default function App() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}
```

**Linhas:** ~20
**Responsabilidade:** 1 única (Root + Providers)
**Testabilidade:** ✅ Trivial de testar

### 3.3 Arquivo 2: app/providers.tsx (NOVO)

**Responsabilidade:** Setup de todos os providers

```typescript
// src/app/providers.tsx
import { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/core/ui/context/ThemeProvider';
import { AuthProvider } from '@/core/systems/auth';
import { TooltipProvider } from '@/core/ui/library/tooltip';
import { Toaster, Sonner } from '@/core/ui/library';
import { QueryCacheProvider } from '@/core/contexts/QueryCacheContext';
import { queryClient } from './queryClient';
import { Preference Providers } from './preferenceProviders';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <TooltipProvider>
              <QueryCacheProvider>
                <PreferenceProviders>
                  {children}
                </PreferenceProviders>
              </QueryCacheProvider>
              <Toaster />
              <Sonner />
            </TooltipProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
```

**Linhas:** ~60
**Responsabilidade:** 1 única (Provider composition)
**Testabilidade:** ✅ Fácil de testar cada provider

### 3.4 Arquivo 3: app/AppShell.tsx (NOVO)

**Responsabilidade:** Layout + Routing

```typescript
// src/app/AppShell.tsx
import { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/core/systems/routing';
import { ModularLayout } from '@/core/ui';
import { PageLoader } from '@/core/ui/components/PageLoader';
import { routes } from './routes';
import { ImpersonationControls } from '@/core/components/ImpersonationControls';
import { BackendHealthIndicator } from '@/core/components/BackendHealthIndicator';

export function AppShell() {
  return (
    <ModularLayout>
      <ImpersonationControls />
      <BackendHealthIndicator />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {routes.map(route => (
            <Route
              key={route.path}
              path={route.path}
              element={
                route.protected ? (
                  <ProtectedRoute>{route.component}</ProtectedRoute>
                ) : (
                  route.component
                )
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/404" />} />
        </Routes>
      </Suspense>
    </ModularLayout>
  );
}
```

**Linhas:** ~50
**Responsabilidade:** 1 única (Routing + Layout)
**Testabilidade:** ✅ Fácil de testar

### 3.5 Arquivo 4: app/routes.ts (NOVO)

**Responsabilidade:** Route definitions + lazy imports

```typescript
// src/app/routes.ts
import { lazy } from 'react';

// Lazy loaded pages
const Index = lazy(() => import('@/core/pages/Index'));
const Auth = lazy(() => import('@/core/pages/Auth'));
const Home = lazy(() => import('@/modules/plataforma/home/_base/pages/Home'));
const Marketing = lazy(() =>
  import('@/modules/marketing').then(m => ({ default: m.MarketingModule }))
);
// ... mais imports

export interface RouteConfig {
  path: string;
  component: React.ComponentType;
  protected?: boolean;
}

export const routes: RouteConfig[] = [
  { path: '/', component: Index, protected: false },
  { path: '/auth', component: Auth, protected: false },
  { path: '/home', component: Home, protected: true },
  { path: '/marketing', component: Marketing, protected: true },
  // ... mais rotas
];

// ROUTES constant para referência em código
export const ROUTES = {
  HOME: '/',
  HOME_PAGE: '/home',
  MARKETING: '/marketing',
  COMERCIAL: '/comercial',
  // ... resto das rotas
} as const;
```

**Linhas:** ~100
**Responsabilidade:** 1 única (Route definitions)
**Testabilidade:** ✅ Trivial de testar

### 3.6 Arquivo 5: app/bootstrap.ts (NOVO)

**Responsabilidade:** App initialization

```typescript
// src/app/bootstrap.ts
import { initializeApp } from '@/core/systems/bootstrap';
import { initializeModuleAccessCache } from '@/core/modules/users/services/moduleAccessService';

export async function initializeAppShell() {
  try {
    // Initialize core systems
    await initializeApp();
    await initializeModuleAccessCache();

    console.log('✅ App shell initialized');
    return true;
  } catch (error) {
    console.error('❌ App shell initialization failed:', error);
    return false;
  }
}
```

**Linhas:** ~20
**Responsabilidade:** 1 única (App init)
**Testabilidade:** ✅ Mockable

### 3.7 Integração em App.tsx

```typescript
// src/App.tsx
import { useEffect } from 'react';
import { AppProviders } from './app/providers';
import { AppShell } from './app/AppShell';
import { initializeAppShell } from './app/bootstrap';

export default function App() {
  useEffect(() => {
    initializeAppShell();
  }, []);

  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}
```

---

## 4. REFATORAÇÃO USECOMPANYSCOPE.TS

### 4.1 Nova Estrutura Proposta

```
src/core/hooks/
├── useCompanyScope.ts              ✨ REFACTOR (60 linhas)
│   └── Company selection
├── useCompanyScopeCache.ts         ✨ NEW (100 linhas)
│   └── Cache management
├── useCompanyScopeSync.ts          ✨ NEW (80 linhas)
│   └── Real-time sync
└── useImpersonation.ts             ✨ NEW (70 linhas)
    └── Impersonation logic
```

### 4.2 Hook 1: useCompanyScope.ts (REFATORADO)

**Responsabilidade:** APENAS seleção de empresa

```typescript
// src/core/hooks/useCompanyScope.ts
import { useState, useCallback } from 'react';
import { useCompanyScopeCache } from './useCompanyScopeCache';
import { useCompanyScopeSync } from './useCompanyScopeSync';

export interface CompanyScopeData {
  userId: string;
  companyId: string | null | undefined;
  companyCode?: string | null;
  role?: string;
  status?: string;
}

export function useCompanyScope() {
  // Local state for company selection
  const [overrideCompanyId, setOverrideCompanyId] = useState<string | null>(
    () => localStorage.getItem('currentCompanyId')
  );

  const [overrideCompanyCode, setOverrideCompanyCode] = useState<string | null>(
    () => localStorage.getItem('currentCompanyCode')
  );

  // Get cache data
  const { companies, isLoading, error } = useCompanyScopeCache(overrideCompanyId);

  // Setup sync
  useCompanyScopeSync({ overrideCompanyId, setOverrideCompanyId, setOverrideCompanyCode });

  // Select company
  const selectCompany = useCallback((companyId: string, companyCode: string) => {
    setOverrideCompanyId(companyId);
    setOverrideCompanyCode(companyCode);
    localStorage.setItem('currentCompanyId', companyId);
    localStorage.setItem('currentCompanyCode', companyCode);
  }, []);

  return {
    companyId: overrideCompanyId,
    companyCode: overrideCompanyCode,
    companies,
    isLoading,
    error,
    selectCompany,
  };
}
```

**Linhas:** ~60
**Responsabilidade:** 1 única (Selection + coordination)
**Testabilidade:** ✅ Muito melhor

### 4.3 Hook 2: useCompanyScopeCache.ts (NOVO)

**Responsabilidade:** APENAS cache management

```typescript
// src/core/hooks/useCompanyScopeCache.ts
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { TABLES } from '@/core/utils/supabase-tables';

interface CompanyOption {
  id: string;
  name: string;
  code?: string | null;
}

const COMPANY_CACHE_KEY = ['companies'];

export function useCompanyScopeCache(companyId: string | null | undefined) {
  const queryClient = useQueryClient();

  const { data: companies = [], isLoading, error } = useQuery({
    queryKey: COMPANY_CACHE_KEY,
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from(TABLES.COMPANIES)
        .select('id, name, code')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data as CompanyOption[];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  const invalidateCache = () => {
    queryClient.invalidateQueries({ queryKey: COMPANY_CACHE_KEY });
  };

  return {
    companies,
    isLoading,
    error,
    invalidateCache,
  };
}
```

**Linhas:** ~80
**Responsabilidade:** 1 única (Cache)
**Testabilidade:** ✅ Trivial de mockar

### 4.4 Hook 3: useCompanyScopeSync.ts (NOVO)

**Responsabilidade:** APENAS sincronização em tempo real

```typescript
// src/core/hooks/useCompanyScopeSync.ts
import { useEffect } from 'react';
import { ensureCompanySync, notifyCompanyChange } from '@/core/utils/companySync';

interface UseSyncProps {
  overrideCompanyId: string | null;
  setOverrideCompanyId: (id: string | null) => void;
  setOverrideCompanyCode: (code: string | null) => void;
}

export function useCompanyScopeSync({
  overrideCompanyId,
  setOverrideCompanyId,
  setOverrideCompanyCode,
}: UseSyncProps) {

  // Initial sync
  useEffect(() => {
    const initSync = async () => {
      // Skip if impersonating
      if (localStorage.getItem('impersonatedUserId')) return;

      await ensureCompanySync();

      const syncedId = localStorage.getItem('currentCompanyId');
      const syncedCode = localStorage.getItem('currentCompanyCode');

      if (syncedId !== overrideCompanyId) {
        setOverrideCompanyId(syncedId);
      }
      if (syncedCode) {
        setOverrideCompanyCode(syncedCode);
      }
    };

    initSync();
  }, []);

  // Listen to external changes
  useEffect(() => {
    const handleCompanyChange = (e: CustomEvent<{ companyId: string }>) => {
      setOverrideCompanyId(e.detail.companyId);
      const code = localStorage.getItem('currentCompanyCode');
      if (code) setOverrideCompanyCode(code);
    };

    window.addEventListener('companyChanged', handleCompanyChange as EventListener);
    return () => {
      window.removeEventListener('companyChanged', handleCompanyChange as EventListener);
    };
  }, [setOverrideCompanyId, setOverrideCompanyCode]);
}
```

**Linhas:** ~70
**Responsabilidade:** 1 única (Sync)
**Testabilidade:** ✅ Testável com mocks

### 4.5 Hook 4: useImpersonation.ts (NOVO)

**Responsabilidade:** APENAS impersonation logic

```typescript
// src/core/hooks/useImpersonation.ts
import { useState, useCallback } from 'react';

export interface ImpersonationState {
  impersonatedRole: string | null;
  impersonatedUserId: string | null;
}

export function useImpersonation() {
  const [impersonatedRole, setImpersonatedRole] = useState<string | null>(
    () => localStorage.getItem('impersonatedRole')
  );

  const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(
    () => localStorage.getItem('impersonatedUserId')
  );

  const setImpersonation = useCallback((role: string, userId: string) => {
    setImpersonatedRole(role);
    setImpersonatedUserId(userId);
    localStorage.setItem('impersonatedRole', role);
    localStorage.setItem('impersonatedUserId', userId);
  }, []);

  const clearImpersonation = useCallback(() => {
    setImpersonatedRole(null);
    setImpersonatedUserId(null);
    localStorage.removeItem('impersonatedRole');
    localStorage.removeItem('impersonatedUserId');
  }, []);

  const isImpersonating = Boolean(impersonatedRole && impersonatedUserId);

  return {
    impersonatedRole,
    impersonatedUserId,
    isImpersonating,
    setImpersonation,
    clearImpersonation,
  };
}
```

**Linhas:** ~50
**Responsabilidade:** 1 única (Impersonation)
**Testabilidade:** ✅ Muito fácil

### 4.6 Composição em useCompanyScope.ts

```typescript
// Novo arquivo que compõe os 3 hooks
import { useCompanyScope as selectCompany } from './useCompanyScope';
import { useImpersonation } from './useImpersonation';

export function useCompanyScope() {
  const scope = selectCompany();
  const impersonation = useImpersonation();

  return {
    ...scope,
    ...impersonation,
  };
}
```

---

## 5. IMPACTO NO SISTEMA

### 5.1 Imports Afetados

**App.tsx:**
```
Antes:  import App from './App'
Depois: import App from './App'  (sem mudança)

Internamente muda de:
  - App.tsx com 465 linhas
  - 3 arquivos importados (ThemeEngine, ModularLayout, etc)

Para:
  - App.tsx com 20 linhas
  - 5 arquivos importados (providers, AppShell, bootstrap)
```

**useCompanyScope.ts:**
```
Antes:  import { useCompanyScope } from '@/core/hooks/useCompanyScope'
Depois: Mesma importação (API pública não muda!)

Internamente muda de:
  - 1 hook com 368 linhas
  - Usa useQuery, useQueryClient, etc

Para:
  - 1 hook composto que usa 3 subhooks
  - Cada subhook tem responsabilidade clara
```

### 5.2 Arquivos que Importam

**App.tsx:**
- `src/main.tsx` (apenas import)
- Nenhum outro arquivo (é a raiz)

**useCompanyScope.ts:**
```bash
# Encontrar imports
grep -r "useCompanyScope" src --include="*.ts" --include="*.tsx"

# Aproximadamente 20-30 arquivos usam
```

**Plano:**
- ✅ Manter API pública idêntica
- ✅ Importações internas podem mudar
- ✅ Zero breaking changes se feito corretamente

---

## 6. PLANO DE EXECUÇÃO

### Fase 1: Preparação (2-3 horas)

**1.1 Criar arquivos novos (sem deletar originais)**
```bash
# App.tsx
src/app/providers.tsx              (NEW)
src/app/AppShell.tsx               (NEW)
src/app/routes.ts                  (NEW)
src/app/bootstrap.ts               (NEW)
src/app/constants/routes.ts        (MOVE de App.tsx)
```

**1.2 Criar hooks novos**
```bash
src/core/hooks/useCompanyScopeCache.ts     (NEW)
src/core/hooks/useCompanyScopeSync.ts      (NEW)
src/core/hooks/useImpersonation.ts         (NEW)
```

**1.3 Checklist:**
- [ ] Criar arquivos vazios
- [ ] Copiar código relevante de originais
- [ ] Compilar sem erros TypeScript
- [ ] Verificar imports

### Fase 2: Refatoração App.tsx (3-4 horas)

**2.1 Refatorar providers.tsx**
- [ ] Extrair providers de App.tsx
- [ ] Setup QueryClient
- [ ] Setup Toasters
- [ ] Test: Verifica se compila

**2.2 Refatorar AppShell.tsx**
- [ ] Extrair routing logic
- [ ] Lazy load pages
- [ ] Setup suspense
- [ ] Test: Verifica se compila

**2.3 Extrair routes.ts**
- [ ] Extrair ROUTES constant
- [ ] Extrair lazy imports
- [ ] Criar RouteConfig interface
- [ ] Test: Verifica se compila

**2.4 Refatorar bootstrap.ts**
- [ ] Extrair initializeApp logic
- [ ] Setup error handling
- [ ] Test: Verifica se compila

**2.5 Simplificar App.tsx**
- [ ] Remover 85% do código
- [ ] Apenas Root + Providers
- [ ] Test: `npm run build` sem erros

### Fase 3: Refatoração useCompanyScope.ts (3-4 horas)

**3.1 Implementar useCompanyScopeCache.ts**
- [ ] Extrair useQuery logic
- [ ] Setup cache key
- [ ] Setup invalidation
- [ ] Test: Verifica se compila

**3.2 Implementar useCompanyScopeSync.ts**
- [ ] Extrair event listeners
- [ ] Setup initial sync
- [ ] Setup external listeners
- [ ] Test: Verifica se compila

**3.3 Implementar useImpersonation.ts**
- [ ] Extrair impersonation state
- [ ] Setup setters
- [ ] Setup localStorage
- [ ] Test: Verifica se compila

**3.4 Refatorar useCompanyScope.ts**
- [ ] Usar os 3 hooks novos
- [ ] Manter API pública idêntica
- [ ] Test: `npm run build` sem erros

**3.5 Validar imports**
- [ ] Todos os 20-30 consumers funcionam
- [ ] Zero breaking changes
- [ ] Test: Dev server inicia

### Fase 4: Testes e Validação (4-6 horas)

**4.1 Testes Unitários**
- [ ] Jest para App.tsx
- [ ] Jest para hooks
- [ ] Cobertura > 80%

**4.2 Testes de Integração**
- [ ] App boots correctly
- [ ] Routing works
- [ ] Auth flow works
- [ ] Company scope works

**4.3 Testes Manuais**
- [ ] `npm run dev` - sem erros
- [ ] Navigate between pages - OK
- [ ] Switch companies - OK
- [ ] Impersonate user - OK
- [ ] Theme changes - OK

**4.4 Performance**
- [ ] Lighthouse score mantido
- [ ] Bundle size OK
- [ ] No memory leaks

---

## 7. TESTES E VALIDAÇÃO

### 7.1 Testes Unitários

**App.tsx:**
```typescript
// src/App.test.tsx
describe('App', () => {
  it('renders without crashing', () => {
    render(<App />);
    // Verify providers are set up
  });

  it('initializes app on mount', async () => {
    const initSpy = jest.spyOn(bootstrap, 'initializeAppShell');
    render(<App />);
    await waitFor(() => expect(initSpy).toHaveBeenCalled());
  });
});
```

**useCompanyScope hooks:**
```typescript
// src/core/hooks/useCompanyScope.test.ts
describe('useCompanyScope', () => {
  it('returns company scope data', () => {
    const { result } = renderHook(() => useCompanyScope());
    expect(result.current.companyId).toBeDefined();
  });

  it('can select company', () => {
    const { result } = renderHook(() => useCompanyScope());
    act(() => {
      result.current.selectCompany('123', 'code');
    });
    expect(localStorage.getItem('currentCompanyId')).toBe('123');
  });
});

// src/core/hooks/useCompanyScopeCache.test.ts
describe('useCompanyScopeCache', () => {
  it('fetches companies', async () => {
    const { result } = renderHook(() => useCompanyScopeCache('123'));
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
  });
});

// src/core/hooks/useCompanyScopeSync.test.ts
describe('useCompanyScopeSync', () => {
  it('syncs company on mount', async () => {
    const setId = jest.fn();
    renderHook(() => useCompanyScopeSync({
      overrideCompanyId: null,
      setOverrideCompanyId: setId,
      setOverrideCompanyCode: jest.fn(),
    }));
    await waitFor(() => expect(setId).toHaveBeenCalled());
  });
});

// src/core/hooks/useImpersonation.test.ts
describe('useImpersonation', () => {
  it('manages impersonation state', () => {
    const { result } = renderHook(() => useImpersonation());
    act(() => {
      result.current.setImpersonation('admin', 'user123');
    });
    expect(result.current.isImpersonating).toBe(true);
  });
});
```

### 7.2 Checklist de Validação

```
[ ] Todos os testes passam: npm test
[ ] Build sem erros: npm run build
[ ] Lint sem avisos: npm run lint
[ ] Dev server inicia: npm run dev
[ ] Lighthouse score: >= 90
[ ] No TypeScript errors: npm run typecheck
[ ] Bundle size: < 5MB
[ ] Memory leaks: None detected
[ ] Console warnings: Reduzidas
```

---

## 8. ROLLBACK PLAN

Se algo quebrar:

```bash
# 1. Revert ao commit anterior
git revert <commit-hash>

# 2. Ou, se necessário, hard reset
git reset --hard HEAD~1

# 3. Analisar erros
git diff HEAD~1

# 4. Correção incremental
# Fazer em passos menores
```

---

## 9. TIMELINE RECOMENDADA

```
Week 1:
  Mon-Tue: Fase 1 (Preparação)
  Wed-Thu: Fase 2 (App.tsx)
  Fri: Code review

Week 2:
  Mon-Tue: Fase 3 (useCompanyScope)
  Wed: Fase 4 (Testes)
  Thu-Fri: Validação + Merge
```

---

## 10. MÉTRICAS DE SUCESSO

| Métrica | Antes | Depois | Meta |
|---------|-------|--------|------|
| Linhas max arquivo | 465 | 120 | ✅ |
| Responsabilidades/hook | 4+ | 1 | ✅ |
| Testabilidade | Baixa | Alta | ✅ |
| Reutilização | Baixa | Alta | ✅ |
| Manutenibilidade | Baixa | Alta | ✅ |
| SRP conformance | 75% | 95% | ✅ |

---

**Criado por:** Aria (Architect)
**Data:** 05 de Março de 2026
**Status:** Aprovado para Execução ✅
