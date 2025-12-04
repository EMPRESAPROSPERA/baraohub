# 📋 Plano de Modularização - Pastas Restantes

**Data**: 2025-01-XX  
**Status**: Planejamento

## 🎯 Objetivo

Modularizar completamente o conteúdo de:
- `src/contexts/`
- `src/hooks/`
- `src/lib/`
- `src/pages/`
- `src/services/` (se existir)

Seguindo o princípio de **100% auto-contenção**: cada módulo deve ser independente e removível sem quebrar o sistema.

---

## 📊 Análise Atual

### 1. `src/contexts/` (1 arquivo)

#### ✅ Para Core
- `QueryCacheContext.tsx` - Contexto compartilhado para cache de queries
  - **Destino**: `src/core/contexts/QueryCacheContext.tsx`
  - **Motivo**: Infraestrutura compartilhada usada por múltiplos módulos

---

### 2. `src/hooks/` (26 arquivos)

#### ✅ Já Movidos para Core (mas ainda existem duplicatas)
- `useCompanyScope.ts` → `src/core/hooks/useCompanyScope.ts` ✅
- `useScopes.ts` → `src/core/hooks/useScopes.ts` ✅
- `useScopeOptions.ts` → `src/core/hooks/useScopeOptions.ts` ✅
- `useCurrentCompany.ts` → `src/core/hooks/useCurrentCompany.ts` ✅
- `useUserCompany.ts` → `src/core/hooks/useUserCompany.ts` ✅

#### ✅ Para Core (Hooks Compartilhados)
- `use-toast.ts` → `src/core/hooks/useToast.ts` (se não existir)
- `use-mobile.tsx` → `src/core/hooks/useMobile.tsx`
- `useDebounce.ts` → `src/core/hooks/useDebounce.ts`
- `useOptimizedFilter.ts` → `src/core/hooks/useOptimizedFilter.ts`
- `useMultiTenantQuery.ts` → `src/core/hooks/useMultiTenantQuery.ts`

#### 📦 Para Módulos Específicos

**Dashboard:**
- `useDashboardData.ts` → `src/modules/dashboard/hooks/useDashboardData.ts`
- `useSalesMetrics.ts` → `src/modules/dashboard/hooks/useSalesMetrics.ts` (ou comercial/indicadores)

**Financeiro:**
- `useFinancialIntegration.ts` → `src/modules/financeiro/hooks/useFinancialIntegration.ts`
- `useFinancialExpenses.ts` → `src/modules/financeiro/hooks/useFinancialExpenses.ts`

**Precificação:**
- `usePriceLists.ts` → `src/modules/precificacao/hooks/usePriceLists.ts`
- `usePricingCalculation.ts` → `src/modules/precificacao/hooks/usePricingCalculation.ts`
- `useCostProfiles.ts` → `src/modules/precificacao/hooks/useCostProfiles.ts`

**Estoque:**
- `useWoodCalibers.ts` → `src/modules/estoque/hooks/useWoodCalibers.ts` ✅ (já movido)
- `useCompanyProducts.ts` → `src/modules/estoque/hooks/useCompanyProducts.ts`

**Marketing:**
- `useMarketingCampaigns.ts` → `src/modules/marketing/hooks/useMarketingCampaigns.ts`

**Integrações:**
- `useIntegrationConfig.ts` → `src/modules/integracoes/hooks/useIntegrationConfig.ts`
- `useRealtimeConversations.ts` → `src/modules/comercial/atendimento/hooks/useRealtimeConversations.ts`

**Comercial:**
- `useNegocios.ts` → `src/modules/comercial/crm/hooks/useNegocios.ts` (verificar se já existe)
- `useConversations.ts` → `src/modules/comercial/atendimento/hooks/useConversations.ts`

**UI/Shared:**
- `useSidebarPreference.tsx` → `src/core/hooks/useSidebarPreference.tsx` (preferência de UI compartilhada)

---

### 3. `src/lib/` (vários arquivos)

#### ✅ Para Core

**Constantes (já movidas, mas verificar duplicatas):**
- `constants/companies.ts` → `src/core/constants/companies.ts` ✅
- `constants/units.ts` → `src/modules/estoque/constants/units.ts` ✅
- `constants/wood.ts` → `src/modules/estoque/constants/wood.ts` ✅

**Utilitários Compartilhados:**
- `utils.ts` → `src/core/utils.ts` (se não existir) ou manter em `src/core/ui/utils.ts`
- `supabase-helpers.ts` → `src/core/utils/supabase-helpers.ts`
- `supabase-tables.ts` → `src/core/utils/supabase-tables.ts` (ou `src/core/constants/supabase-tables.ts`)

**Segurança:**
- `security/input-sanitizer.ts` → `src/core/utils/security/input-sanitizer.ts`

**Observabilidade:**
- `observability/structured-logger.ts` → `src/core/utils/observability/structured-logger.ts`

**Integrações:**
- `integrations/integration-manager.ts` → `src/core/utils/integrations/integration-manager.ts`
- `integrations/webhook-service.ts` → `src/core/utils/integrations/webhook-service.ts`

**Testes:**
- `__tests__/*` → Manter em `src/lib/__tests__/` ou mover para `src/core/__tests__/`

---

### 4. `src/pages/` (22 arquivos)

#### ✅ Páginas de Autenticação (Core)
- `Auth.tsx` → `src/core/pages/Auth.tsx`
- `Login.tsx` → `src/core/pages/Login.tsx`
- `ResetPassword.tsx` → `src/core/pages/ResetPassword.tsx`
- `Index.tsx` → `src/core/pages/Index.tsx` (seleção de empresa)

#### 📦 Páginas de Módulos (Mover para módulos correspondentes)

**Dashboard:**
- `Dashboard.tsx` → `src/modules/dashboard/pages/Dashboard.tsx`

**Comercial:**
- `ComercialNew.tsx` → `src/modules/comercial/pages/Comercial.tsx`
- `ConfiguracoesComercial.tsx` → `src/modules/comercial/crm/pages/Settings.tsx`

**Financeiro:**
- `Financeiro.tsx` → `src/modules/financeiro/pages/Financeiro.tsx`

**Estoque:**
- `Estoque.tsx` → `src/modules/estoque/pages/Estoque.tsx`

**Produção:**
- `Producao.tsx` → `src/modules/producao/pages/Producao.tsx`

**Fornecedores:**
- `Fornecedores.tsx` → `src/modules/fornecedores/pages/Fornecedores.tsx`

**RH:**
- `RH.tsx` → `src/modules/rh/pages/RH.tsx`

**Logística:**
- `Logistica.tsx` → `src/modules/logistica/pages/Logistica.tsx`

**Relatórios:**
- `Relatorios.tsx` → `src/modules/relatorios/pages/Relatorios.tsx` (se módulo existir)

**Precificação:**
- `Precificacao.tsx` → `src/modules/precificacao/pages/Precificacao.tsx`
- `PrecificacaoMoveis.tsx` → `src/modules/precificacao-moveis/pages/PrecificacaoMoveis.tsx`

**Gestão Interna:**
- `GestaoInterna.tsx` → `src/modules/gestao-interna/pages/GestaoInterna.tsx`

**Marketing:**
- `Marketing.tsx` → `src/modules/marketing/pages/Marketing.tsx`

**Configurações:**
- `Configuracoes.tsx` → `src/modules/configuracoes/pages/Configuracoes.tsx`
- `ConfiguracoesRefactored.tsx` → `src/modules/configuracoes/pages/ConfiguracoesRefactored.tsx` (ou remover se duplicado)

**Outros:**
- `NotFound.tsx` → `src/core/systems/routing/pages/NotFound.tsx` ✅ (já existe)
- `index.ts` → Remover ou mover exports para módulos
- `pages.map.ts` → Remover se não for mais necessário

---

### 5. `src/services/` (verificar se existe)

Se existir, analisar cada serviço e mover para:
- Core: Serviços compartilhados
- Módulos: Serviços específicos de módulos

---

## 📝 Plano de Execução

### Fase 1: Core (Infraestrutura Compartilhada)

1. ✅ Mover `src/contexts/QueryCacheContext.tsx` → `src/core/contexts/`
2. ✅ Mover hooks compartilhados para `src/core/hooks/`
3. ✅ Mover utilitários compartilhados para `src/core/utils/`
4. ✅ Mover páginas de autenticação para `src/core/pages/`
5. ✅ Atualizar imports em todo o projeto

### Fase 2: Módulos Específicos

1. ✅ Mover hooks específicos para seus módulos
2. ✅ Mover páginas para seus módulos
3. ✅ Atualizar imports em todo o projeto
4. ✅ Remover arquivos duplicados

### Fase 3: Limpeza

1. ✅ Remover pastas vazias
2. ✅ Atualizar `src/hooks/index.ts` (ou remover)
3. ✅ Atualizar `src/pages/index.ts` (ou remover)
4. ✅ Validar build e testes

---

## ⚠️ Dependências e Imports

### Verificar antes de mover:

1. **Imports externos**: Verificar se algum arquivo importa de `@/hooks/`, `@/lib/`, `@/pages/`, `@/contexts/`
2. **Duplicatas**: Verificar se já existem versões nos módulos/core
3. **Dependências circulares**: Evitar criar dependências entre módulos
4. **Build**: Garantir que o build não quebra após cada movimento

---

## 🔍 Verificações Necessárias

### Antes de executar:

- [ ] Verificar se `useCompanyScope` em `src/hooks/` é duplicata de `src/core/hooks/`
- [ ] Verificar se `useWoodCalibers` em `src/hooks/` é duplicata de `src/modules/estoque/hooks/`
- [ ] Verificar se constantes em `src/lib/constants/` são duplicatas
- [ ] Verificar se `NotFound.tsx` já existe no core
- [ ] Verificar se `use-toast.ts` já existe no core
- [ ] Verificar se `utils.ts` já existe no core
- [ ] Verificar se `supabase-tables.ts` já existe no core

### Após executar:

- [ ] Build sem erros
- [ ] Nenhum import quebrado
- [ ] Nenhuma duplicata restante
- [ ] Pastas vazias removidas

---

## 📚 Documentação

Após a modularização, atualizar:
- README.md de cada módulo
- Documentação do core
- Guias de migração (se necessário)

---

## 🎯 Resultado Esperado

Após a modularização completa:

```
src/
├── core/                    # Infraestrutura compartilhada
│   ├── contexts/           # Contextos compartilhados
│   ├── hooks/              # Hooks compartilhados
│   ├── utils/              # Utilitários compartilhados
│   └── pages/              # Páginas de autenticação
├── modules/                # Módulos auto-contidos
│   ├── dashboard/
│   │   ├── hooks/         # Hooks específicos
│   │   └── pages/         # Páginas específicas
│   ├── financeiro/
│   │   ├── hooks/
│   │   └── pages/
│   └── ...
├── hooks/                  # ❌ REMOVIDO (vazio)
├── lib/                    # ❌ REMOVIDO (vazio)
├── pages/                  # ❌ REMOVIDO (vazio)
└── contexts/               # ❌ REMOVIDO (vazio)
```

---

## ✅ Checklist de Validação

- [ ] Todos os hooks movidos para core ou módulos
- [ ] Todas as páginas movidas para core ou módulos
- [ ] Todos os utilitários movidos para core
- [ ] Todos os contextos movidos para core
- [ ] Imports atualizados em todo o projeto
- [ ] Build funcionando sem erros
- [ ] Nenhuma duplicata restante
- [ ] Pastas vazias removidas
- [ ] Documentação atualizada





