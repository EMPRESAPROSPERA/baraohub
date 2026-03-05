# Plano de Refactoring: Estrutura de Pastas (SEGURO)

**Status:** 📋 Planejado
**Data:** 2026-03-05
**Estratégia:** Incremental, com validação após cada passo
**Risco:** BAIXO (mudanças bem mapeadas)

---

## 📊 Análise de Impacto

### Arquivos a Refatorar
```
comercial/comercial/          — 3 arquivos que importam
financeiro/financeiro/        — 20+ imports encontrados
gestao/gestao/                — 15+ imports encontrados
crm/comercial/                — 12+ imports encontrados
```

### Total de Imports a Atualizar
```
≈ 50+ linhas de código em ≈ 20 arquivos
Estimativa: 2-3 horas de refactoring seguro
```

---

## 🎯 Plano em 4 Fases

### FASE 1: Backup & Análise Detalhada (30 min)

**Passo 1.1:** Criar branch de refactoring
```bash
git checkout -b refactor/folder-structure-normalization
```

**Passo 1.2:** Audit completo de imports
```bash
# Todos os imports de comercial/comercial
grep -r "@/modules/comercial/comercial" src/ > audit-comercial.txt

# Todos os imports de financeiro/financeiro
grep -r "@/modules/financeiro/financeiro" src/ > audit-financeiro.txt

# Todos os imports de gestao/gestao
grep -r "@/modules/gestao/gestao" src/ > audit-gestao.txt

# Todos os imports de crm/comercial
grep -r "@/modules/comercial/crm/nicho.*comercial" src/ > audit-crm-comercial.txt
```

---

### FASE 2: Refactoring Incremental (2 horas)

#### ETAPA 2.1: Comercial → Home (20 min)

**Objetivo:** Renomear `comercial/comercial/` → `comercial/home/`

**Arquivos afetados:**
- `src/modules/comercial/comercial/pages/ComercialSettings.tsx` — import interno
- `src/modules/comercial/crm/nicho/madereira/comercial/pages/Comercial.tsx` — import externo
- `src/modules/comercial/vendas/nicho/madereira/components/SalesSettingsTab.tsx` — import externo
- `src/moduleRegistry.ts` — config

**Passos:**
```bash
# 1. Rename pasta
mv src/modules/comercial/comercial src/modules/comercial/home

# 2. Atualizar moduleRegistry.ts
# OLD: import comercialConfig from '@/modules/comercial/comercial/config'
# NEW: import comercialConfig from '@/modules/comercial/home/config'

# 3. Atualizar imports em 2 arquivos
# OLD: from '@/modules/comercial/comercial/...'
# NEW: from '@/modules/comercial/home/...'

# 4. Validar imports
grep -r "@/modules/comercial/comercial" src/ # Should return 0

# 5. Testar
npm run typecheck
```

---

#### ETAPA 2.2: CRM → Remover /comercial (40 min)

**Objetivo:** Remover subfolder `/comercial/` dentro de CRM

**Estrutura antes:**
```
crm/nicho/madereira/
├── comercial/
│   ├── components/
│   ├── config/
│   ├── pages/
│   └── shared/
├── components/
├── config/
└── hooks/
```

**Estrutura depois:**
```
crm/nicho/madereira/
├── components/
├── config/
├── hooks/
├── pages/
├── shared/
└── types/
```

**Passos:**
```bash
# 1. Copiar files de comercial/ para raiz
cp -r src/modules/comercial/crm/nicho/madereira/comercial/* \
      src/modules/comercial/crm/nicho/madereira/

# 2. Atualizar path em moduleRegistry.ts
# OLD: '@/modules/comercial/crm/nicho/madereira/comercial/config'
# NEW: '@/modules/comercial/crm/nicho/madereira/config'

# 3. Atualizar imports em 9 arquivos:
#    - src/modules/comercial/crm/nicho/madereira/comercial/pages/Comercial.tsx
#    - src/modules/comercial/crm/nicho/madereira/comercial/pages/ComercialAlt.tsx
#    - src/modules/comercial/crm/nicho/madereira/comercial/pages/ConfiguracoesComercialAlt.tsx
#    - src/modules/comercial/crm/nicho/madereira/comercial/shared/... (4 files)
#    - e outros que importam de comercial/

# 4. Atualizar imports em 9 arquivos que USAM comercial/:
# OLD: from '@/modules/comercial/crm/nicho/madereira/comercial/...'
# NEW: from '@/modules/comercial/crm/nicho/madereira/...'

# Arquivos:
#   - src/modules/comercial/comercial/pages/ComercialSettings.tsx
#   - src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule.tsx
#   - src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts
#   - src/modules/comercial/vendas/nicho/madereira/types/index.ts
#   - src/modules/gestao/indicadores/nicho/madereira/types/index.ts
#   - src/modules/operacional/estoque/nicho/madereira/components/WoodStockByLengthTable.tsx
#   - src/modules/plataforma/... (3 arquivos)

# 5. Remover pasta antiga
rm -rf src/modules/comercial/crm/nicho/madereira/comercial

# 6. Validar
grep -r "@/modules/comercial/crm/nicho.*comercial" src/
# Should return 0

# 7. Testar
npm run typecheck
```

---

#### ETAPA 2.3: Financeiro → Renomear (40 min)

**Objetivo:** Renomear `financeiro/financeiro/` → `financeiro/contas/`

**Passos:**
```bash
# 1. Rename pasta
mv src/modules/financeiro/financeiro src/modules/financeiro/contas

# 2. Atualizar moduleRegistry.ts
# OLD: import financeiroConfig from '@/modules/financeiro/financeiro/config'
# NEW: import financeiroConfig from '@/modules/financeiro/contas/config'

# 3. Atualizar imports em 20+ arquivos
# OLD: from '@/modules/financeiro/financeiro/...'
# NEW: from '@/modules/financeiro/contas/...'

# Arquivos principais:
#   - src/modules/comercial/marketing/.../MarketingCampaignForm.tsx
#   - src/modules/comercial/vendas/.../QuotationModule.tsx
#   - src/modules/financeiro/contas/... (12 files internos)
#   - src/modules/financeiro/financeiro/index.tsx (atualizar imports para niche)

# 4. ESPECIAL: Atualizar imports internos em /contas/
# OLD: from '@/modules/financeiro/financeiro/...'
# NEW: from '@/modules/financeiro/contas/...'

# 5. Atualizar imports de niche em /contas/index.tsx
# OLD: from '@/modules/financeiro/financeiro/financeiro/nicho/...'
# NEW: from '@/modules/financeiro/contas/nicho/...'

# 6. Validar
grep -r "@/modules/financeiro/financeiro" src/
# Should return 0

# 7. Testar
npm run typecheck
```

---

#### ETAPA 2.4: Gestao → Renomear (40 min)

**Objetivo:** Renomear `gestao/gestao/` → `gestao/direcionamento/`

**Passos:**
```bash
# 1. Rename pasta
mv src/modules/gestao/gestao src/modules/gestao/direcionamento

# 2. Atualizar moduleRegistry.ts
# OLD: import gestaoConfig from '@/modules/gestao/gestao/...'
# NEW: import gestaoConfig from '@/modules/gestao/direcionamento/...'

# 3. Atualizar imports em 15+ arquivos
# OLD: from '@/modules/gestao/gestao/...'
# NEW: from '@/modules/gestao/direcionamento/...'

# Arquivos que chamam:
#   - src/modules/comercial/indicacoes/_base/hooks/useImportedLeads.ts
#   - src/modules/comercial/marketing/nicho/.../hooks/useImportedLeads.ts
#   - src/modules/comercial/pos-venda/nicho/.../hooks/useUpdateCancellationRequest.ts
#   - src/modules/comercial/vendas/nicho/.../hooks/useImportedLeads.ts
#   - src/modules/financeiro/financeiro/hooks/useImportedLeads.ts (agora contas!)
#   - src/modules/gestao/indicadores/.../types/index.ts

# 4. ESPECIAL: Atualizar imports INTERNOS em /direcionamento/
# OLD: from '@/modules/gestao/gestao/...'
# NEW: from '@/modules/gestao/direcionamento/...'

# Arquivos internos (15+):
#   - gestao-interna/pages/GestaoInterna.tsx
#   - gestao-interna/pages/GestaoInternaAlt.tsx
#   - components/management/BIOverview.tsx
#   - components/security/SecurityAudit.tsx
#   - components/SystemHealthDashboard.tsx
#   - hooks/useImportedLeads.ts

# 5. Validar
grep -r "@/modules/gestao/gestao" src/
# Should return 0

# 6. Testar
npm run typecheck
```

---

### FASE 3: Validação (30 min)

**Passo 3.1:** Validação de imports
```bash
# Verificar que NENHUM import errado restou
grep -r "comercial/comercial" src/  # 0 results
grep -r "financeiro/financeiro" src/  # 0 results
grep -r "gestao/gestao" src/  # 0 results
grep -r "crm/nicho.*comercial" src/  # 0 results
```

**Passo 3.2:** TypeScript check
```bash
npm run typecheck
# Expected: 0 errors
```

**Passo 3.3:** Build frontend
```bash
npm run build
# Expected: SUCCESS
```

**Passo 3.4:** Lint check
```bash
npm run lint
# Expected: 0 errors related to refactoring
```

---

### FASE 4: Commit & Cleanup (30 min)

**Passo 4.1:** Commit segmentado
```bash
# Commit 1: Renomear comercial → home
git add src/modules/comercial/home/
git add src/moduleRegistry.ts
git add src/modules/comercial/crm/...
git add src/modules/comercial/vendas/...
git commit -m "refactor(comercial): rename comercial → home [Step 1/4]"

# Commit 2: Remover CRM subfolder
git add src/modules/comercial/crm/nicho/madereira/
git commit -m "refactor(crm): remove extra comercial subfolder [Step 2/4]"

# Commit 3: Financeiro
git add src/modules/financeiro/
git add src/moduleRegistry.ts
git add src/modules/comercial/...
git commit -m "refactor(financeiro): rename financeiro → contas [Step 3/4]"

# Commit 4: Gestao
git add src/modules/gestao/
git add src/moduleRegistry.ts
git add src/modules/comercial/...
git commit -m "refactor(gestao): rename gestao → direcionamento [Step 4/4]"
```

**Passo 4.2:** Merge para main
```bash
git checkout main
git merge refactor/folder-structure-normalization
git push origin main
```

---

## ⚠️ Riscos & Mitigações

| Risco | Mitigação |
|-------|-----------|
| **Imports quebrados** | Grep searches + TypeScript check |
| **Ciclos de compilação longos** | Fazer após validação cada etapa |
| **Arquivos duplicados** | cp com destino cuidadoso, depois rm |
| **Merge conflicts** | Branch exclusivo, ninguém committa nesse meio tempo |

---

## 📋 Checklist de Execução

### Pré-Execução
- [ ] Backup local (`git stash` antes de começar)
- [ ] Criar branch `refactor/folder-structure-normalization`
- [ ] Gerar audit files (grep outputs)

### Execução
- [ ] ETAPA 2.1: comercial → home (20 min)
  - [ ] Rename pasta
  - [ ] Atualizar moduleRegistry.ts
  - [ ] Atualizar imports (2 arquivos)
  - [ ] grep check (0 results)
  - [ ] npm run typecheck (0 errors)
  - [ ] COMMIT
- [ ] ETAPA 2.2: CRM remover /comercial (40 min)
  - [ ] Copiar files
  - [ ] Atualizar moduleRegistry.ts
  - [ ] Atualizar imports (9 arquivos internos)
  - [ ] Atualizar imports (9 arquivos externos)
  - [ ] rm -rf comercial
  - [ ] grep check (0 results)
  - [ ] npm run typecheck (0 errors)
  - [ ] COMMIT
- [ ] ETAPA 2.3: financeiro → contas (40 min)
  - [ ] Rename pasta
  - [ ] Atualizar moduleRegistry.ts
  - [ ] Atualizar imports (20+ arquivos)
  - [ ] Atualizar imports internos
  - [ ] Atualizar niche imports
  - [ ] grep check (0 results)
  - [ ] npm run typecheck (0 errors)
  - [ ] COMMIT
- [ ] ETAPA 2.4: gestao → direcionamento (40 min)
  - [ ] Rename pasta
  - [ ] Atualizar moduleRegistry.ts
  - [ ] Atualizar imports (15+ arquivos)
  - [ ] Atualizar imports internos
  - [ ] grep check (0 results)
  - [ ] npm run typecheck (0 errors)
  - [ ] COMMIT

### Pós-Execução
- [ ] npm run typecheck (0 errors)
- [ ] npm run build (SUCCESS)
- [ ] npm run lint (0 refactoring-related errors)
- [ ] Merge para main
- [ ] Deploy validation

---

## 🚀 Próximos Passos

1. **Confirmação:** User aprova plano?
2. **Execução:** Executar etapa por etapa
3. **Validação:** Testar após cada etapa
4. **Documentação:** Atualizar CLAUDE.md com novo padrão

---

*Plano de Refactoring Seguro — v1.0*
