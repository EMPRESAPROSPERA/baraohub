# 📦 PLANO DE MOVIMENTAÇÃO DE COMPONENTES PARA MÓDULOS

**Data**: 06/11/2025  
**Objetivo**: Mover todos os componentes específicos de módulos para dentro de seus módulos auto-contidos

---

## 🎯 PRINCÍPIO

**Regra**: Se um componente é usado APENAS por um módulo específico, ele DEVE estar dentro desse módulo.

**Exceções** (podem ficar em `components/`):
- `components/ui/*` - Componentes shadcn/ui compartilhados ✅
- `components/common/*` - Componentes realmente compartilhados ✅
- `components/layout/*` - Layout compartilhado ✅
- `components/forms/*` - Formulários base compartilhados ✅
- `components/integrations/*` - Integrações compartilhadas ✅

---

## 📋 MAPEAMENTO DE MOVIMENTAÇÃO

### 1. ✅ RH → `modules/rh/components/`

**Mover de**: `src/components/hr/*`  
**Mover para**: `src/modules/rh/components/`

**Arquivos**:
- `CandidateDetails.tsx`
- `CandidateForm.tsx`
- `EmployeeDetails.tsx`
- `EmployeeForm.tsx`
- `HRReports.tsx`
- `InterviewEvaluation.tsx`
- `InterviewForm.tsx`
- `InterviewManager.tsx`
- `InterviewPipeline.tsx`
- `PipelineStats.tsx`
- `ResumeUpload.tsx`
- `SelectionProcess.tsx`
- `TalentPool.tsx`

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/rh/components/index.ts` exportando todos
3. Atualizar imports em `src/pages/RH.tsx` (quando mover a página)

---

### 2. ✅ Estoque → `modules/estoque/components/`

**Mover de**: `src/components/estoque/*`  
**Mover para**: `src/modules/estoque/components/`

**Arquivos**:
- `QRCodeScanner.tsx`
- `StockDeductionForm.tsx`
- `StockImportExport.tsx`
- `WoodStockByLengthTable.tsx`

**Arquivos adicionais** (usados apenas por Estoque):
- `ProductForm.tsx` → `modules/estoque/components/ProductForm.tsx`
- `CategoryManager.tsx` → `modules/estoque/components/CategoryManager.tsx` (versão de produtos)

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/estoque/components/index.ts`
3. Atualizar imports em `ProductForm.tsx` (ex: `./estoque/WoodStockByLengthTable` → `./WoodStockByLengthTable`)
4. Atualizar imports em `src/pages/Estoque.tsx` (quando mover a página)

---

### 3. ✅ Produção → `modules/producao/components/`

**Mover de**: `src/components/producao/*`  
**Mover para**: `src/modules/producao/components/`

**Arquivos**:
- `ProductionHistoryTimeline.tsx`
- `ProductionOrderCard.tsx`
- `ProductionPauseDialog.tsx`
- `QualityControlCard.tsx`
- `WorkOrderDialog.tsx`

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/producao/components/index.ts`
3. Atualizar imports em `src/pages/Producao.tsx` (quando mover a página)

---

### 4. ✅ Fornecedores → `modules/fornecedores/components/`

**Mover de**: `src/components/suppliers/*`  
**Mover para**: `src/modules/fornecedores/components/`

**Arquivos**:
- `ImageUpload.tsx`
- `PurchaseOrderForm.tsx`
- `SupplierDetailsDialog.tsx`
- `index.ts` (atualizar exports)

**Ações**:
1. Mover todos os arquivos
2. Atualizar `src/modules/fornecedores/components/index.ts`
3. Atualizar imports em `src/pages/Fornecedores.tsx` (quando mover a página)

---

### 5. ✅ Logística → `modules/logistica/components/`

**Mover de**: `src/components/logistica/*`  
**Mover para**: `src/modules/logistica/components/`

**Arquivos**:
- `DeliveryCard.tsx`
- `SignaturePad.tsx`

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/logistica/components/index.ts`
3. Atualizar imports em `src/pages/Logistica.tsx` (quando mover a página)

---

### 6. ✅ Precificação → `modules/precificacao/components/`

**Mover de**: `src/components/precificacao/*`  
**Mover para**: `src/modules/precificacao/components/`

**Arquivos**:
- `BreakEvenAnalysis.tsx`
- `CostBreakdownChart.tsx`
- `CostProfilesManager.tsx`
- `DiscountCalculator.tsx`
- `GradesManager.tsx`
- `OperationsManager.tsx`
- `PriceListsManager.tsx`
- `PricingCalculator.tsx`
- `PricingGuide.tsx`
- `PricingProductsManager.tsx`
- `PricingScenarios.tsx`
- `RoutingsManager.tsx`
- `SpeciesManager.tsx`
- `WorkCentersManager.tsx`

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/precificacao/components/index.ts`
3. Atualizar imports em `src/pages/Precificacao.tsx` (quando mover a página)

---

### 7. ✅ Precificação Móveis → `modules/precificacao-moveis/components/`

**Mover de**: `src/components/precificacao-moveis/*`  
**Mover para**: `src/modules/precificacao-moveis/components/`

**Arquivos**:
- `BOMManager.tsx`
- `FurnitureModelsManager.tsx`
- `FurnitureOperationsManager.tsx`
- `FurniturePriceListsManager.tsx`
- `FurniturePricingCalculator.tsx`
- `FurniturePricingPoliciesManager.tsx`
- `FurnitureRoutingsManager.tsx`
- `FurnitureWorkCentersManager.tsx`
- `MaintenanceCalculator.tsx`
- `MaterialsManager.tsx`
- `ServiceCatalogManager.tsx`

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/precificacao-moveis/components/index.ts`
3. Atualizar imports em `src/pages/PrecificacaoMoveis.tsx` (quando mover a página)

---

### 8. ✅ Gestão Interna → `modules/gestao-interna/components/`

**Mover de**: `src/components/gestao-interna/*`  
**Mover para**: `src/modules/gestao-interna/components/`

**Arquivos**:
- `AtasTab.tsx`
- `PlanoAcaoTab.tsx`
- `RelatoriosGestaoTab.tsx`
- `ReunioesTab.tsx`

**Ações**:
1. Mover todos os arquivos
2. Criar `src/modules/gestao-interna/components/index.ts`
3. Atualizar imports em `src/pages/GestaoInterna.tsx` (quando mover a página)

---

### 9. ✅ Comercial → `modules/comercial/*/components/`

**Mover de**: `src/components/comercial/*`  
**Mover para**: `src/modules/comercial/{submodulo}/components/`

**Arquivos e destinos**:
- `BulkSendInterface.tsx` → `modules/comercial/disparo/components/`
- `CommercialIndicators.tsx` → `modules/comercial/indicadores/components/`
- `CRMKanban.tsx` → `modules/comercial/crm/components/`
- `CustomerManager.tsx` → `modules/comercial/crm/components/`
- `FunnelManager.tsx` → `modules/comercial/crm/components/`
- `FurnitureInventoryModal.tsx` → `modules/comercial/vendas/components/`
- `hooks/useSendMessage.ts` → `modules/comercial/disparo/hooks/`
- `hooks/useWoodStockByLength.ts` → `modules/comercial/vendas/hooks/`
- `LeadTransferModal.tsx` → `modules/comercial/crm/components/`
- `LiveChatInterface.tsx` → `modules/comercial/atendimento/components/`
- `modals/CustomProductForm.tsx` → `modules/comercial/vendas/components/modals/`
- `modals/ProductSourceModal.tsx` → `modules/comercial/vendas/components/modals/`
- `modals/StockProductSearch.tsx` → `modules/comercial/vendas/components/modals/`
- `PaymentTermsSelect.tsx` → `modules/comercial/vendas/components/`
- `QuotationModule.tsx` → `modules/comercial/vendas/components/`
- `QuotationPDFGenerator.tsx` → `modules/comercial/vendas/components/`
- `QuotationViewDialog.tsx` → `modules/comercial/vendas/components/`
- `WoodQuotationModule.tsx` → `modules/comercial/vendas/components/`
- `WoodQuotationPDFGenerator.tsx` → `modules/comercial/vendas/components/`

**Ações**:
1. Mover cada arquivo para seu submódulo correspondente
2. Criar `index.ts` em cada pasta `components/`
3. Atualizar imports nas páginas dos submódulos

---

## 🔍 COMPONENTES A ANALISAR

### ❓ Financeiro → `modules/financeiro/components/`

**Mover de**: `src/components/financeiro/*`  
**Mover para**: `src/modules/financeiro/components/`

**Arquivos**:
- `AssistenteFinanceiro.tsx`
- `CommissionRulesManager.tsx`
- `ConfiguracoesFinanceiras.tsx`
- `DashboardGerencial.tsx`
- `DREGerencial.tsx`
- `DREProjetada.tsx`
- `FinancialImporter.tsx`
- `FluxoCaixaVisualizado.tsx`
- `ImportadorFinanceiroCompleto.tsx`
- `PlanejamentoFinanceiro.tsx`

**Nota**: Verificar se o módulo financeiro já existe e se já tem componentes próprios.

---

### ❓ Marketing → `modules/marketing/components/`

**Mover de**: `src/components/marketing/*`  
**Mover para**: `src/modules/marketing/components/`

**Arquivos**:
- `AdsIntegrationManager.tsx`
- `AICopywriter.tsx`
- `AICreatives.tsx`
- `ContentMiningAI.tsx`
- `CreativeEditor.tsx`
- `LeadsManager.tsx`
- `LiveCampaigns.tsx`
- `LoadingFallback.tsx`
- `MarketingDashboard.tsx`
- `MarketingKPIs.tsx`
- `MktPlanner.tsx`
- `PostCalendar.tsx`
- `TrackingDashboard.tsx`
- `TrackingSettings.tsx`

**Nota**: Verificar se o módulo marketing já existe.

---

### ❓ Configurações → `modules/configuracoes/components/`

**Mover de**: `src/components/configuracoes/*`  
**Mover para**: `src/modules/configuracoes/components/`

**Arquivos**:
- `CompanySettingsTab.tsx`
- `EvolutionApiIntegration.tsx`
- `IntegrationsTab.tsx`
- `N8nIntegration.tsx`
- `ThemeSettingsTab.tsx`
- `UserSettingsTab.tsx`

**Nota**: Verificar se o módulo configuracoes já existe.

---

### ❓ Admin → `modules/sistema/components/` ou `core/modules/admin/`

**Mover de**: `src/components/admin/*`  
**Mover para**: `src/modules/sistema/components/admin/` ou `src/core/modules/admin/components/`

**Arquivos**:
- `CompanyUserManager.tsx`
- `SecurityAuditDashboard.tsx`

**Nota**: Decidir se admin é parte do core ou um módulo do sistema.

---

## 📝 COMPONENTES QUE FICAM EM `components/`

### ✅ UI Components (shadcn)
- `components/ui/*` - **PERMANECE** ✅

### ✅ Common Components
- `components/common/*` - **PERMANECE** ✅
  - `ScopeSelector.tsx` - usado por múltiplos módulos

### ✅ Layout Components
- `components/layout/*` - **PERMANECE** ✅
  - `PageLayout.tsx` - layout compartilhado

### ✅ Form Components
- `components/forms/*` - **PERMANECE** ✅
  - `BaseForm.tsx` - formulário base compartilhado

### ✅ Integration Components
- `components/integrations/*` - **PERMANECE** ✅
  - `GoogleAdsIntegration.tsx`
  - `MetaAdsIntegration.tsx`
  - `ZapierIntegration.tsx`

### ✅ Protected Route
- `components/ProtectedRoute.tsx` - **PERMANECE** ✅
  - Componente de segurança compartilhado

---

## 🔄 ATUALIZAÇÕES NECESSÁRIAS

### 1. Atualizar `src/components/index.ts`

**Remover exports de componentes movidos**:
```typescript
// REMOVER estas linhas:
export * from './hr/*';
export * from './estoque/*';
export * from './producao/*';
export * from './suppliers/*';
export * from './logistica/*';
export * from './precificacao/*';
export * from './precificacao-moveis/*';
export * from './gestao-interna/*';
export * from './comercial/*';
```

**Manter apenas**:
```typescript
// Layout Components
export * from './layout/PageLayout';

// Form Components  
export * from './forms/BaseForm';

// Protected Route
export * from './ProtectedRoute';

// Common Components
export * from './common/ScopeSelector';

// Integration Components
export * from './integrations/GoogleAdsIntegration';
export * from './integrations/MetaAdsIntegration';
export * from './integrations/ZapierIntegration';
```

---

### 2. Criar `index.ts` em cada módulo

**Template** (`src/modules/{nome}/components/index.ts`):
```typescript
// Exportar todos os componentes do módulo
export * from './Componente1';
export * from './Componente2';
// ... todos os componentes
```

---

### 3. Atualizar Imports nas Páginas

**ANTES** (quando páginas estiverem em `src/pages/`):
```typescript
import { TalentPool } from "@/components/hr/TalentPool";
```

**DEPOIS** (quando páginas estiverem em `src/modules/{nome}/pages/`):
```typescript
import { TalentPool } from "../components";
```

---

## ✅ CHECKLIST DE EXECUÇÃO

Para cada módulo:

- [ ] Criar pasta `src/modules/{nome}/components/` (se não existir)
- [ ] Mover arquivos de `src/components/{area}/*` para `src/modules/{nome}/components/`
- [ ] Criar `src/modules/{nome}/components/index.ts` exportando todos
- [ ] Atualizar imports nos componentes movidos (imports relativos)
- [ ] Atualizar imports na página do módulo (quando mover a página)
- [ ] Remover exports de `src/components/index.ts`
- [ ] Testar que o módulo ainda funciona

---

## 🎯 ORDEM RECOMENDADA

1. **RH** (mais simples, componentes isolados)
2. **Estoque** (inclui ProductForm e CategoryManager)
3. **Produção** (similar a estoque)
4. **Fornecedores** (suppliers)
5. **Logística** (poucos componentes)
6. **Precificação** (muitos componentes)
7. **Precificação Móveis** (muitos componentes)
8. **Gestão Interna** (poucos componentes)
9. **Comercial** (mais complexo - submódulos)

---

## ⚠️ IMPORTANTE

### Auto-Contenção

Após mover os componentes:
- ✅ Cada módulo deve ser 100% auto-contido
- ✅ Nenhum componente deve importar de outro módulo
- ✅ Componentes podem importar de `@/core/*`, `@/components/ui/*`, `@/components/common/*`
- ❌ Componentes NÃO podem importar de `@/components/{outro-modulo}/*`

### Imports Permitidos

```typescript
// ✅ PERMITIDO
import { Button } from "@/components/ui/button";
import { useAuth } from "@/core/systems/auth";
import { ScopeSelector } from "@/components/common/ScopeSelector";

// ❌ PROIBIDO
import { TalentPool } from "@/components/hr/TalentPool"; // Deve ser relativo
import { ProductForm } from "@/components/ProductForm"; // Deve estar no módulo
```

---

**Boa sorte na modularização! 🚀**





