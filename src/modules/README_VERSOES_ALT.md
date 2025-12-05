# 🔄 VERSÕES ALTERNATIVAS DE PÁGINAS

**Status**: ✅ Migração concluída + Fase 5 (Reorganização) em 05/12/2025

---

## 📋 O QUE SÃO OS ARQUIVOS `*Alt.tsx`?

São **versões alternativas** das páginas que estavam em `src/pages/`.

Foram **preservadas** para que você possa:
- 🔍 Comparar implementações
- 🔄 Alternar entre versões
- 📝 Migrar features específicas
- 🧪 Testar diferenças

---

## 🎯 VERSÕES ATIVAS vs ALTERNATIVAS

### ✅ Em Uso (nome limpo)
Estas são as versões **atualmente ativas** no App.tsx:

```
src/modules/
├── financeiro/pages/Financeiro.tsx               ← ✅ EM USO (movido na Fase 5)
├── erp-lumber/fornecedores/pages/Fornecedores.tsx ← ✅ EM USO (movido na Fase 5)
├── erp-lumber/producao/pages/Producao.tsx         ← ✅ EM USO (movido na Fase 5)
├── erp-lumber/logistica/pages/Logistica.tsx       ← ✅ EM USO (movido na Fase 5)
├── erp-lumber/rh/pages/RH.tsx                     ← ✅ EM USO (movido na Fase 5)
├── marketing/pages/Marketing.tsx                  ← ✅ EM USO
└── ...
```

### 📦 Alternativas (sufixo Alt)
Versões antigas de `src/pages/` preservadas:

```
src/modules/
├── financeiro/pages/FinanceiroAlt.tsx             ← 📦 ALTERNATIVA (movido na Fase 5)
├── erp-lumber/fornecedores/pages/FornecedoresAlt.tsx ← 📦 ALTERNATIVA (movido na Fase 5)
├── erp-lumber/producao/pages/ProducaoAlt.tsx       ← 📦 ALTERNATIVA (movido na Fase 5)
├── erp-lumber/logistica/pages/LogisticaAlt.tsx     ← 📦 ALTERNATIVA (movido na Fase 5)
├── erp-lumber/rh/pages/RHAlt.tsx                   ← 📦 ALTERNATIVA (movido na Fase 5)
├── marketing/pages/MarketingAlt.tsx                ← 📦 ALTERNATIVA
└── ...
```

---

## 🔧 COMO USAR AS VERSÕES ALTERNATIVAS

### Opção 1: Trocar no App.tsx

```typescript
// src/App.tsx

// ANTES (versão atual após Fase 5)
const Financeiro = lazy(() => import("@/modules/financeiro/pages/Financeiro.tsx"));

// DEPOIS (testar alternativa)
const Financeiro = lazy(() => import("@/modules/financeiro/pages/FinanceiroAlt.tsx"));
```

### Opção 2: Criar rota separada

```typescript
// Ambas as versões disponíveis
<Route path="/financeiro" element={<Financeiro />} />
<Route path="/financeiro-alt" element={<FinanceiroAlt />} />
```

### Opção 3: Comparar lado a lado

Abra ambos arquivos no editor e compare:
- `Financeiro.tsx` (versão atual)
- `FinanceiroAlt.tsx` (versão antiga)

---

## ⚠️ DIFERENÇAS IMPORTANTES

### Cliente Supabase

**Versões atuais** (sem Alt):
```typescript
import { supabase } from "@/core/lib/supabase"; // ✅ Cliente interno
```

**Versões alternativas** (com Alt):
```typescript
import { supabase } from "@/integrations/supabase/client"; // ❌ Cliente externo
```

**ATENÇÃO**: Se usar uma versão Alt, pode precisar atualizar os imports!

---

## 🗂️ LISTA COMPLETA DE ALTERNATIVAS

| Módulo | Versão Ativa | Versão Alternativa |
|--------|--------------|-------------------|
| **Financeiro** | `Financeiro.tsx` | `FinanceiroAlt.tsx` |
| **Fornecedores** | `Fornecedores.tsx` | `FornecedoresAlt.tsx` |
| **Produção** | `Producao.tsx` | `ProducaoAlt.tsx` |
| **Logística** | `Logistica.tsx` | `LogisticaAlt.tsx` |
| **RH** | `RH.tsx` | `RHAlt.tsx` |
| **Marketing** | `Marketing.tsx` | `MarketingAlt.tsx` |
| **Configurações** | `Configuracoes.tsx` | `ConfiguracoesAlt.tsx` |
| **Gestão Interna** | `GestaoInterna.tsx` | `GestaoInternaAlt.tsx` |
| **Precificação Móveis** | `PrecificacaoMoveis.tsx` | `PrecificacaoMoveisAlt.tsx` |
| **Precificação** | `Precificacao.tsx` | `PrecificacaoAlt.tsx` |
| **Comercial** | `Comercial.tsx` | `ComercialAlt.tsx` |
| **Config Comercial** | - | `ConfiguracoesComercialAlt.tsx` |
| **Config Refactored** | `ConfiguracoesRefactored.tsx` | `ConfiguracoesRefactoredAlt.tsx` |

---

## 🧹 QUANDO DELETAR AS VERSÕES ALT?

Pode deletar os arquivos `*Alt.tsx` quando:

1. ✅ Tiver testado as versões atuais completamente
2. ✅ Tiver migrado qualquer feature necessária das versões antigas
3. ✅ Não precisar mais das alternativas para referência

### Como deletar:

```bash
# Deletar uma específica (após Fase 5)
Remove-Item "src/modules/financeiro/pages/FinanceiroAlt.tsx"

# Ou deletar todas de uma vez
Get-ChildItem -Path "src/modules" -Recurse -Filter "*Alt.tsx" | Remove-Item
```

---

## 📚 DOCUMENTAÇÃO COMPLETA

Para mais detalhes sobre a migração, consulte:
- **`MIGRACAO_PAGES_BACKUP.md`** (na raiz) - Documentação completa e rollback

---

## 🔙 REVERTER TUDO

Se precisar voltar completamente:

```bash
# Via Git
git checkout HEAD -- src/pages/

# Ou restaurar manualmente renomeando Alt → original
```

---

**Criado em**: 04/12/2025  
**Atualizado em**: 05/12/2025 (Pós Fase 5 - Reorganização)  
**Status**: ✅ Pronto para uso

---

## 📝 NOTA: FASE 5 - REORGANIZAÇÃO

Em 05/12/2025, o projeto passou pela **Fase 5 de Reorganização**:

- ✅ Estrutura flat implementada (módulos na raiz)
- ✅ Módulos lumber agrupados em `erp-lumber/`
- ✅ Paths atualizados neste documento

**Mudanças principais:**
- `erp/financeiro` → `financeiro` (flat)
- `erp/fornecedores` → `erp-lumber/fornecedores` (lumber)
- `hr/rh` → `erp-lumber/rh` (lumber)
- E outros conforme documentação da Fase 5

