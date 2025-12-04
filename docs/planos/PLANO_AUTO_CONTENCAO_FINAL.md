# Plano de Auto-Contenção Final - Componentes Compartilhados

## Objetivo
Garantir que cada módulo seja 100% auto-contido, movendo todos os componentes compartilhados para dentro dos módulos que os usam.

## Mapeamento de Uso

### PageLayout
- ✅ `pages/Precificacao.tsx` → `modules/precificacao/components/PageLayout.tsx`
- ✅ `pages/PrecificacaoMoveis.tsx` → `modules/precificacao-moveis/components/PageLayout.tsx`
- ✅ `pages/ComercialNew.tsx` → `modules/comercial/shared/components/PageLayout.tsx`
- ✅ `pages/ConfiguracoesComercial.tsx` → `modules/comercial/shared/components/PageLayout.tsx`
- ✅ `pages/ConfiguracoesRefactored.tsx` → `modules/configuracoes/components/PageLayout.tsx`

### GoogleAdsIntegration e MetaAdsIntegration
- ✅ `modules/marketing/components/AdsIntegrationManager.tsx` → `modules/marketing/components/integrations/`
- ✅ `modules/configuracoes/components/IntegrationsTab.tsx` → `modules/configuracoes/components/integrations/`
- ✅ `pages/Configuracoes.tsx` → `modules/configuracoes/components/integrations/`

### ScopeSelector
- ⚠️ Não está sendo usado em nenhum lugar → **REMOVER**

### BaseForm
- ⚠️ Não está sendo usado em nenhum lugar → **REMOVER**

## Estrutura Final Esperada

```
src/components/
└── ui/                    # Apenas componentes shadcn/ui ✅
```

Cada módulo terá seus próprios componentes:
- `modules/precificacao/components/PageLayout.tsx`
- `modules/precificacao-moveis/components/PageLayout.tsx`
- `modules/comercial/shared/components/PageLayout.tsx`
- `modules/configuracoes/components/PageLayout.tsx`
- `modules/marketing/components/integrations/GoogleAdsIntegration.tsx`
- `modules/marketing/components/integrations/MetaAdsIntegration.tsx`
- `modules/configuracoes/components/integrations/GoogleAdsIntegration.tsx`
- `modules/configuracoes/components/integrations/MetaAdsIntegration.tsx`





