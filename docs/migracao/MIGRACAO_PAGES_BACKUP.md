# 🔄 MIGRAÇÃO DE PÁGINAS - BACKUP E ROLLBACK

**Data**: 04/12/2025  
**Ação**: Reorganização de src/pages/ para src/modules/

---

## 📋 PÁGINAS MOVIDAS

### ✅ Mantidas no Core (EM USO - NÃO TOCAR)
- `src/core/pages/Auth.tsx` (24.7 KB) - ✅ Versão atualizada com `@/core/lib/supabase`
- `src/core/pages/Login.tsx` (7.8 KB)
- `src/core/pages/ResetPassword.tsx` (8 KB)
- `src/core/pages/Index.tsx` (5.8 KB)

### 📦 Páginas Copiadas como Alternativas

| Origem (src/pages/) | Destino (src/modules/) | Tamanho | Status |
|---------------------|------------------------|---------|--------|
| `Financeiro.tsx` | `erp/financeiro/pages/FinanceiroAlt.tsx` | 62.3 KB | ✅ Copiado |
| `Fornecedores.tsx` | `erp/fornecedores/pages/FornecedoresAlt.tsx` | 26 KB | ✅ Copiado |
| `Producao.tsx` | `erp/producao/pages/ProducaoAlt.tsx` | 16.9 KB | ✅ Copiado |
| `Logistica.tsx` | `erp/logistica/pages/LogisticaAlt.tsx` | 5.7 KB | ✅ Copiado |
| `RH.tsx` | `hr/rh/pages/RHAlt.tsx` | 32.2 KB | ✅ Copiado |
| `Marketing.tsx` | `marketing/pages/MarketingAlt.tsx` | 5.6 KB | ✅ Copiado |
| `Configuracoes.tsx` | `sistema/configuracoes/pages/ConfiguracoesAlt.tsx` | 52.5 KB | ✅ Copiado |
| `GestaoInterna.tsx` | `gestao/gestao-interna/pages/GestaoInternaAlt.tsx` | 4.5 KB | ✅ Copiado |
| `PrecificacaoMoveis.tsx` | `precificacao/precificacao-moveis/pages/PrecificacaoMoveisAlt.tsx` | 4.3 KB | ✅ Copiado |
| `ComercialNew.tsx` | `crm/comercial/pages/ComercialAlt.tsx` | 7.6 KB | ✅ Copiado |
| `ConfiguracoesComercial.tsx` | `crm/comercial/pages/ConfiguracoesComercialAlt.tsx` | 16.2 KB | ✅ Copiado |
| `ConfiguracoesRefactored.tsx` | `sistema/configuracoes/pages/ConfiguracoesRefactoredAlt.tsx` | 3.1 KB | ✅ Copiado |
| `Precificacao.tsx` | `precificacao/precificacao-madeiras/pages/PrecificacaoAlt.tsx` | 1.7 KB | ✅ Copiado |

### ❌ Páginas Deletadas (desatualizadas)
- `src/pages/Auth.tsx` - ❌ Desatualizado (usava `@/integrations/supabase/client`)
- `src/pages/Login.tsx` - ❌ Desatualizado
- `src/pages/ResetPassword.tsx` - ❌ Desatualizado
- `src/pages/Index.tsx` - ❌ Desatualizado

---

## 🔙 COMO REVERTER (ROLLBACK)

Se precisar voltar as páginas de `src/pages/`:

### Opção 1: Via Git (Recomendado)
```bash
# Restaurar apenas a pasta src/pages/
git checkout HEAD -- src/pages/

# Ou restaurar commit específico
git checkout <commit-hash> -- src/pages/
```

### Opção 2: Recriar manualmente
As páginas estão salvas como `*Alt.tsx` nos módulos. Para restaurar:

```bash
# Criar pasta
mkdir src/pages

# Copiar de volta (exemplo)
Copy-Item "src/modules/erp/financeiro/pages/FinanceiroAlt.tsx" "src/pages/Financeiro.tsx"
```

### Opção 3: Usar as versões Alt
Os arquivos `*Alt.tsx` são as cópias exatas de `src/pages/`. 
Basta renomear removendo o sufixo `Alt`.

---

## ⚠️ DIFERENÇAS IMPORTANTES

### Cliente Supabase

**Páginas antigas (src/pages/):**
```typescript
import { supabase } from "@/integrations/supabase/client"; // ❌ Cliente externo
```

**Páginas do core (src/core/pages/):**
```typescript
import { supabase } from "@/core/lib/supabase"; // ✅ Cliente interno portável
```

### Funcionalidades Adicionais (Core)

**src/core/pages/Auth.tsx** tem extras:
```typescript
import { syncUserCompany, notifyCompanyChange } from "@/core/utils/companySync";
```

---

## 📊 VERSÕES EM USO (App.tsx)

Todas importam de `src/modules/` ou `src/core/pages/`:

```typescript
// ✅ EM USO - Core
const Index = lazy(() => import("@/core/pages/Index.tsx"));
const Auth = lazy(() => import("@/core/pages/Auth.tsx"));
const ResetPassword = lazy(() => import("@/core/pages/ResetPassword.tsx"));

// ✅ EM USO - Módulos
const Financeiro = lazy(() => import("@/modules/erp/financeiro/pages/Financeiro.tsx"));
const Fornecedores = lazy(() => import("@/modules/erp/fornecedores/pages/Fornecedores.tsx"));
// ... etc
```

**NENHUM import de `src/pages/`!** = Pasta estava completamente inativa.

---

## 🎯 COMO USAR AS VERSÕES ALTERNATIVAS

Para testar uma versão Alt no App.tsx:

```typescript
// Versão atual (ativa)
const Financeiro = lazy(() => import("@/modules/erp/financeiro/pages/Financeiro.tsx"));

// Para testar versão alternativa
const Financeiro = lazy(() => import("@/modules/erp/financeiro/pages/FinanceiroAlt.tsx"));
```

Ou criar uma rota específica para comparar:

```typescript
<Route path="/financeiro" element={<Financeiro />} />
<Route path="/financeiro-alt" element={<FinanceiroAlt />} />
```

---

## ✅ VANTAGENS DA NOVA ESTRUTURA

1. **Zero redundância**: Não há mais duplicação de páginas
2. **Organização clara**: Tudo está nos módulos corretos
3. **Versões preservadas**: Alternativas salvas como `*Alt.tsx`
4. **Core portável**: `src/core/pages/` mantém páginas base
5. **Fácil comparação**: Pode abrir versão atual vs Alt lado a lado

---

## 📝 NOTAS ADICIONAIS

- Pasta `src/pages/` estava **completamente inativa** (nenhum import no App.tsx)
- Versões do `src/core/pages/` são **mais atualizadas** (cliente Supabase interno)
- Versões `*Alt.tsx` são **cópias exatas** de `src/pages/` para preservação
- Se não precisar das alternativas, pode deletar os arquivos `*Alt.tsx` depois

---

**Criado em**: 04/12/2025  
**Status**: ✅ Documentado e pronto para execução

