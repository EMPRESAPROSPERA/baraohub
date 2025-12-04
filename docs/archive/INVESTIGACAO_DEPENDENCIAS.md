# Investigação de Dependências Externas - Módulos

**Data**: 06/11/2025  
**Status**: Em andamento

## 1. Tipos Globais

### Negocio e Stage
- **Origem**: Tipos Supabase em `src/integrations/supabase/types.ts`
- **Tabelas**: `mod_comercial_crm_negocios`, `mod_comercial_crm_funnel_stages`
- **Uso atual**: Re-exportados em `src/types/index.ts` (não encontrado ainda)
- **Módulos que usam**: 
  - `modules/comercial/crm/`
  - `modules/comercial/atendimento/`
  - `modules/comercial/disparo/`
  - `modules/comercial/indicadores/`
  - `modules/integracoes/`

**Estratégia**: Criar tipos locais nos módulos re-exportando de Supabase types

## 2. Hooks Compartilhados

### Hooks Core (mover para `src/core/hooks/`)
- `useCompanyScope` - usado por múltiplos módulos
- `useCurrentCompany` - usado por múltiplos módulos
- `useUserCompany` - usado por múltiplos módulos
- `useScopes` - usado por múltiplos módulos
- `useScopeOptions` - usado por múltiplos módulos

### Hooks UI (manter em `@/hooks/`)
- `use-toast` - utilitário UI compartilhado
- `use-mobile` - utilitário UI compartilhado

### Hooks Específicos (mover para módulos)
- `useWoodCalibers` → `modules/estoque/hooks/`
- `useCompanyProducts` → verificar qual módulo usa
- `useCostProfiles` → verificar qual módulo usa
- `usePriceLists` → verificar qual módulo usa
- `usePricingCalculation` → verificar qual módulo usa
- `useSalesMetrics` → verificar qual módulo usa
- `useNegocios` → `modules/comercial/crm/hooks/` ou `modules/comercial/shared/hooks/`
- `useConversations` → já está em `modules/comercial/atendimento/hooks/`

## 3. Constantes Compartilhadas

### Constantes Core (mover para `src/core/constants/`)
- `COMPANY_CODES`, `COMPANY_IDS`, `COMPANY_NAMES` de `src/lib/constants/companies.ts`

### Constantes Específicas (mover para módulos)
- `WOOD_ESSENCES`, `WOOD_TYPES`, `WOOD_CALIBERS` → `modules/estoque/constants/`
- `UNITS_OF_MEASURE` → verificar quais módulos usam

## 4. Imports Proibidos Encontrados

### Imports de `@/hooks/useCompanyScope`
- `modules/comercial/crm/hooks/useAvailableFunnels.ts`
- `modules/comercial/atendimento/components/evolution-setup/N8nWebhookConfig.tsx`
- `modules/integracoes/components/whatsapp/WhatsAppIntegrationConfig.tsx`

### Imports de `@/types` (Negocio, Stage)
- Múltiplos arquivos em módulos comerciais

### Imports de `@/components/{area}/*`
- Verificar se há componentes em `src/components/` que devem estar nos módulos

## 5. Próximos Passos

1. Criar estrutura `src/core/hooks/` e mover hooks core
2. Criar estrutura `src/core/constants/` e mover constantes core
3. Criar tipos locais nos módulos para Negocio e Stage
4. Mover componentes específicos para dentro dos módulos
5. Atualizar todos os imports





