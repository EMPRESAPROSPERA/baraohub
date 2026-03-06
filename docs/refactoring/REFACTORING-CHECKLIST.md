# ✅ Refactoring Checklist — SRP & Code Quality

**Status:** Template ativo desde 6 de Março de 2026
**Propósito:** Validar refactorings antes de fazer commit (previne erros como missing imports)

---

## 📋 **Checklist Completa — Execute em Ordem**

### **ANTES de começar o refactoring**

- [ ] **Story marcada como Ready** — Verificar PO validou?
- [ ] **Dependências mapeadas** — Quais arquivos serão afetados?
- [ ] **Backup mental** — Você sabe como reverter se quebrar?
- [ ] **Feature branch criada** — Não trabalhar em main

### **DURANTE o refactoring**

- [ ] **Não quebrar estrutura existente** — NUNCA delete arquivos, extraia
- [ ] **Extract → Apply → Verify**:
  1. Extract tipos/utilities para novos arquivos
  2. Atualizar imports no arquivo original
  3. Verificar build passa localmente
- [ ] **Imports sempre com alias `@/`** — NUNCA `../../../`
- [ ] **Barrel exports criados** — `index.ts` com todos os exports
- [ ] **Nenhuma duplicação** — Se código se repete, consolidar
- [ ] **Type safety mantida** — NUNCA adicionar `any` types

### **APÓS o refactoring — OBRIGATÓRIO ✅**

#### ✅ **Fase 1: Validação Local (5-10 min)**

```bash
# 1. Limpar e reconstruir
npm run build          # Deve PASSAR (sem warnings críticos)
npm run lint           # Deve PASSAR (sem errors)

# 2. Verificar tipos
npm run typecheck      # Deve PASSAR (zero errors)

# 3. Testar no browser
npm run dev            # Iniciar servidor
# → Navegar para páginas afetadas
# → Verificar no console: SEM ERRORS
# → Testar funcionalidade: DEVE FUNCIONAR
```

**Resultado esperado:**
- ✅ Build completa em <2 min
- ✅ Sem erros TypeScript
- ✅ Sem warnings no console (dev server)
- ✅ Funcionalidade original intacta

#### ✅ **Fase 2: Auditoria de Imports**

Use este checklist para verificar **TODOS os arquivos** refatorados:

```bash
# Template para cada arquivo refatorado:
```

**Para HOOKS:**
```typescript
// ✅ Deve ter:
import { useQuery } from "@tanstack/react-query";      // Data fetching
import { useCompanyScope } from "@/core/hooks/...";    // Company context
import { [Repository] } from "@/modules/.../...";      // Repository import

// ❌ NUNCA deve ter:
// import { api } from "@/services/api";  // Direto em hooks NÃO!
// Hooks não chamam API diretamente, chamam repositories
```

**Para REPOSITORIES:**
```typescript
// ✅ Deve ter:
import { api } from "@/services/api";                  // API client
import { [Types] } from "@/core/types/api";            // Type definitions

// ❌ NUNCA deve ter:
// const api = axios...                   // Não redefinir api
// import { useQuery }...                 // Repositories não usam hooks
```

**Para COMPONENTES:**
```typescript
// ✅ Deve ter:
import { useWoodQuotes } from "@/modules/.../hooks";   // Hook imports
import { [Component] } from "@/modules/.../components"; // Component imports
import { cn } from "@/core/lib/utils";                  // Utility imports

// ❌ NUNCA deve ter:
import { api } from "@/services/api";  // Componentes não chamam API direto
```

#### ✅ **Fase 3: Search & Replace Validation**

Se você fez find-and-replace durante refactoring:

- [ ] Executou com **Preview** primeiro?
- [ ] Revisou TODAS as ocorrências propostas?
- [ ] Nenhuma substituição errada (ex: string literals)?
- [ ] Build continua passando após replace?

#### ✅ **Fase 4: Consolidação de Duplicação**

Se encontrou código duplicado:

- [ ] Criado 1 arquivo "canonical" (o mais completo)
- [ ] Outros arquivos importam do canonical?
- [ ] NUNCA deixar 2+ cópias do mesmo código
- [ ] Teste manual que consolidação funciona (mesmo comportamento)

#### ✅ **Fase 5: Commit & Push**

Antes de fazer commit:

```bash
# 1. Verificar files changed
git status              # Review o que será committed

# 2. Criar commit descritivo
git add src/...         # Adicionar APENAS arquivos refatorados
git commit -m "refactor: [module] - [o que foi feito] (SRP)"

# 3. Push (husky vai rodar pre-commit hooks automaticamente)
git push origin feature-branch

# 4. Se husky bloquear, FIX E RE-COMMIT
# → Não use git commit --no-verify (quebra a segurança!)
```

---

## 🚨 **Red Flags — Se Ver Isso, STOP**

- 🚨 **Mensagem de erro `api is not defined`** → Missing import!
- 🚨 **Build falha com "Cannot find module '@/...'"** → Import path errada
- 🚨 **Console mostra `Cannot read property 'get' of undefined`** → Arquivo refatorado falta import
- 🚨 **Funcionalidade anterior quebrou** → Você quebrou algo durante refactoring
- 🚨 **Código duplicado em 2+ arquivos** → Consolidar antes de commitar

**Ação:** Se ver qualquer red flag:
1. PARE o commit
2. Investigate root cause
3. FIX o problema
4. Re-run full checklist
5. DEPOIS commit

---

## 📊 **Exemplo Real — O Erro de SalesRepository**

**O que faltou:**

```typescript
// ❌ SalesRepository.ts ANTES (commit onde quebrou)
import { PaginatedResponse, PaginationParams } from "@/core/types/api";
// ❌ FALTAVA: import { api } from "@/services/api";

export class SalesRepository {
  static async list(params): Promise<PaginatedResponse<Quotation>> {
    const { data } = await api.get(...);  // ❌ api não definido!
  }
}
```

**Como a checklist teria pego:**

1. ✅ **Build**: `npm run build` → PASSARIA (build não compila method body)
2. ✅ **Lint**: `npm run lint` → PASSARIA (não é syntax error)
3. ✅ **Typecheck**: `npm run typecheck` → PASSARIA (TypeScript strict mode pode não pegar)
4. ✅ **Runtime test**: `npm run dev` + abrir `/comercial/orcamentos` → **QUEBRAVA** ❌
   - Erro: `Uncaught ReferenceError: api is not defined`
   - Tela vazia de orçamentos

**O Que Teria Salvado:**

```bash
# Fase 1, step 3: TESTAR NO BROWSER após refactoring
npm run dev
# → Navegar para /comercial/orcamentos
# → Verificar console: SEM ERRORS ✅
# → Se tiver erro "api is not defined", ENCONTROU!
```

**Fix Aplicado:**
```typescript
// ✅ SalesRepository.ts DEPOIS (commit dadecdd8)
import { PaginatedResponse, PaginationParams } from "@/core/types/api";
import { api } from "@/services/api";  // ← ADICIONADO

export class SalesRepository {
  static async list(params): Promise<PaginatedResponse<Quotation>> {
    const { data } = await api.get(...);  // ✅ api importado e definido
  }
}
```

---

## 🎯 **Quick Reference — Copy & Paste**

### Para cada arquivo refatorado, executar:

```bash
# 1. Clean build
npm run build && npm run lint && npm run typecheck

# 2. Visual check no browser
npm run dev
# (navigate to affected pages)
# (check console for errors)

# 3. If all green, commit
git add src/modules/[system]/[area]/[area]
git commit -m "refactor(area): extract [what] to follow SRP"
```

### Imports Template Rápido:

**Hooks:**
```typescript
import { useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";
```

**Repositories:**
```typescript
import { PaginatedResponse, PaginationParams } from "@/core/types/api";
import { api } from "@/services/api";

export class SalesRepository {
  // ...
}
```

**Components:**
```typescript
import { useWoodQuotes } from "@/modules/comercial/vendas/nicho/madereira/hooks/useWoodQuotes";
import { QuotationTable } from "@/modules/comercial/vendas/nicho/madereira/components/QuotationTable";
```

---

## 📝 **Documentação Referência**

Após refactoring, atualizar:

- [ ] `docs/refactoring/REFACTORING-EXECUTION-COMPLETE.md` — Timeline + commits
- [ ] `docs/architecture/MODULE-STRUCTURE-STANDARD.md` — Se estrutura mudou
- [ ] Story file (File List) — Todos os arquivos tocados
- [ ] PR description — Explicar o refactoring para outros devs

---

## ✅ **Status Pós-Fix (Março 2026)**

| Checklist Item | Status | Nota |
|---|---|---|
| SalesRepository import | ✅ FIXED | commit dadecdd8 |
| Auditoria de imports | ✅ COMPLETA | 40+ arquivos verificados |
| Pre-commit hooks | ✅ ENHANCED | Build + Lint validação |
| Documentação | ✅ CRIADA | Este arquivo + root cause doc |
| Futuro refactorings | ✅ PROTEGIDO | Checklist previne erro similar |

---

## 🚀 **Próximos Passos**

Se você vai fazer outro refactoring:

1. **Copiar esta checklist** para sua story
2. **Executar cada passo** antes de commitar
3. **Documentar qualquer desvio** no story comments
4. **Compartilhar aprendizados** com o time

**Commit da implementação desta checklist:**
```
docs: add refactoring-checklist to prevent import/SRP errors
```

---

**Criado:** 6 de Março de 2026
**Por:** Processo de investigation + fix de SalesRepository
**Validado por:** Auditoria de 40+ arquivos refatorados
**Status:** Ativo e pronto para usar
