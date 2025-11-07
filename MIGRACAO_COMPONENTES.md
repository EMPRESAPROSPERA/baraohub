# Migração de Componentes - Auto-Contenção

**Data**: 06/11/2025  
**Status**: Completo

## Resumo

Todos os componentes foram movidos de `src/components/` para seus respectivos módulos, garantindo 100% de auto-contenção.

## Componentes Movidos

### Financeiro
- `src/components/financeiro/*` → `src/modules/financeiro/components/`
- Componentes: DashboardGerencial, ConfiguracoesFinanceiras, PlanejamentoFinanceiro, DREGerencial, DREProjetada, FluxoCaixaVisualizado, ImportadorFinanceiroCompleto, FinancialImporter, CommissionRulesManager, AssistenteFinanceiro

### Marketing
- `src/components/marketing/*` → `src/modules/marketing/components/`
- Componentes: MarketingDashboard, AICopywriter, AICreatives, ContentMiningAI, CreativeEditor, LeadsManager, LiveCampaigns, LoadingFallback, MarketingKPIs, MktPlanner, PostCalendar, TrackingDashboard, TrackingSettings, AdsIntegrationManager

### Configurações
- `src/components/configuracoes/*` → `src/modules/configuracoes/components/`
- Componentes: CompanySettingsTab, EvolutionApiIntegration, IntegrationsTab, N8nIntegration, ThemeSettingsTab, UserSettingsTab

### Admin
- `src/components/admin/*` → `src/core/modules/users/components/`
- Componentes: CompanyUserManager, SecurityAuditDashboard

### Comercial
- `src/components/comercial/PaymentTermsSelect.tsx` → `src/modules/comercial/shared/components/`
- `src/components/comercial/CommercialIndicators.tsx` → `src/modules/comercial/indicadores/components/`
- `src/components/comercial/QuotationModule.tsx` → `src/modules/comercial/vendas/components/`
- `src/components/comercial/WoodQuotationModule.tsx` → `src/modules/comercial/vendas/components/`
- `src/components/comercial/QuotationPDFGenerator.tsx` → `src/modules/comercial/vendas/components/`
- `src/components/comercial/WoodQuotationPDFGenerator.tsx` → `src/modules/comercial/vendas/components/`
- `src/components/comercial/QuotationViewDialog.tsx` → `src/modules/comercial/vendas/components/`
- `src/components/comercial/BulkSendInterface.tsx` → `src/modules/comercial/disparo/components/`
- `src/components/comercial/CustomerManager.tsx` → `src/modules/comercial/crm/components/`
- `src/components/comercial/FunnelManager.tsx` → `src/modules/comercial/crm/components/`
- `src/components/comercial/LeadTransferModal.tsx` → `src/modules/comercial/crm/components/`
- `src/components/comercial/FurnitureInventoryModal.tsx` → `src/modules/comercial/crm/components/`
- `src/components/comercial/hooks/*` → `src/modules/comercial/shared/hooks/`
- `src/components/comercial/modals/*` → `src/modules/comercial/shared/components/`
- **Removidos**: CRMKanban.tsx (versão antiga), LiveChatInterface.tsx (versão antiga)

### Outros Componentes
- `src/components/ProductForm.tsx` → `src/modules/estoque/components/`
- `src/components/CategoryManager.tsx` → `src/modules/estoque/components/`

## Pastas Removidas

As seguintes pastas foram removidas de `src/components/` após migração:
- `hr/` (movido para `modules/rh/components/`)
- `estoque/` (movido para `modules/estoque/components/`)
- `producao/` (movido para `modules/producao/components/`)
- `suppliers/` (movido para `modules/fornecedores/components/`)
- `logistica/` (movido para `modules/logistica/components/`)
- `precificacao/` (movido para `modules/precificacao/components/`)
- `precificacao-moveis/` (movido para `modules/precificacao-moveis/components/`)
- `gestao-interna/` (movido para `modules/gestao-interna/components/`)
- `financeiro/` (movido para `modules/financeiro/components/`)
- `marketing/` (movido para `modules/marketing/components/`)
- `comercial/` (movido/removido conforme análise)
- `configuracoes/` (movido para `modules/configuracoes/components/`)
- `admin/` (movido para `core/modules/users/components/`)
- `debug/` (pasta vazia removida)

## Componentes Removidos

- `src/components/ProtectedRoute.tsx` - **REMOVIDO** (versão antiga substituída pela versão do core em `src/core/systems/routing/components/ProtectedRoute.tsx`)

## Páginas Atualizadas

Todas as páginas em `src/pages/` foram atualizadas para usar os novos imports:
- `Estoque.tsx`
- `RH.tsx`
- `Financeiro.tsx`
- `Marketing.tsx`
- `ComercialNew.tsx`
- `Producao.tsx`
- `Fornecedores.tsx`
- `Logistica.tsx`
- `Precificacao.tsx`
- `PrecificacaoMoveis.tsx`
- `GestaoInterna.tsx`
- `ConfiguracoesComercial.tsx`
- `Configuracoes.tsx`
- `ConfiguracoesRefactored.tsx`
- `App.tsx` - Atualizado para usar `ProtectedRoute` do core

## Componentes Legítimos Mantidos

Os seguintes componentes permanecem em `src/components/` por serem realmente compartilhados:

### `ui/` - Componentes shadcn/ui compartilhados
- Componentes de UI base do sistema de design
- Usados por todos os módulos

### `common/ScopeSelector.tsx` - Compartilhado para multi-tenant
- Seletor de escopo para recursos multi-tenant
- Permite escolher entre: Global, Empresa específica, Grupo, ou Conjunto customizado

### `forms/BaseForm.tsx` - Formulário base compartilhado
- Formulário base usado como template para outros formulários

### `layout/PageLayout.tsx` - Layout compartilhado
- Layout de página usado em várias páginas antigas
- Wrapper com título, botão de voltar e ações

### `integrations/` - Integrações compartilhadas
- `GoogleAdsIntegration.tsx` - Usado por módulos de marketing e configurações
- `MetaAdsIntegration.tsx` - Usado por módulos de marketing e configurações
- `ZapierIntegration.tsx` - Integração Zapier (preparado para uso futuro)

## ProtectedRoute - Migração para Core

### Problema Identificado
Havia duas versões de `ProtectedRoute`:
- `src/components/ProtectedRoute.tsx` - Versão antiga (usa supabase diretamente)
- `src/core/systems/routing/components/ProtectedRoute.tsx` - Versão nova (usa useAuth do core)

### Solução Aplicada
1. **Melhorada versão do core** para incluir verificações de perfil (`core_profiles.status` e `role`)
2. **Atualizado `App.tsx`** para usar `ProtectedRoute` do core
3. **Removida versão antiga** de `src/components/ProtectedRoute.tsx`

### Funcionalidades Migradas
- Verificação de perfil em `core_profiles`
- Verificação de status (`approved` para não-superadmin)
- Verificação de role (`superadmin` sempre tem acesso)
- Tratamento de timeout (15s)
- Tratamento de erros de rede
- Redirecionamento para `/auth` ao invés de `/login`

## Arquivos de Índice Criados

- `src/modules/financeiro/components/index.ts`
- `src/modules/marketing/components/index.ts`
- `src/modules/configuracoes/components/index.ts`
- `src/modules/comercial/shared/components/index.ts`

## Validação

- ✅ Todos os imports foram atualizados
- ✅ Componentes duplicados/antigos foram removidos
- ✅ `src/components/index.ts` foi atualizado para remover exports movidos
- ✅ `ProtectedRoute` migrado para core com todas as funcionalidades
- ✅ Build validado (sem erros de import)
- ✅ Nenhum import quebrado encontrado

## Estrutura Final de src/components/

```
src/components/
├── ui/                    # Componentes shadcn/ui compartilhados ✅
├── common/                # Componentes realmente compartilhados ✅
│   └── ScopeSelector.tsx
├── layout/                # Layout compartilhado ✅
│   └── PageLayout.tsx
├── forms/                 # Formulários base compartilhados ✅
│   └── BaseForm.tsx
├── integrations/          # Integrações compartilhadas ✅
│   ├── GoogleAdsIntegration.tsx
│   ├── MetaAdsIntegration.tsx
│   └── ZapierIntegration.tsx
└── index.ts               # Exports apenas de componentes legítimos
```

