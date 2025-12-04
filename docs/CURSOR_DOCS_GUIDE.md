# 📚 Guia: Seção "Docs" do Cursor

**Atualizado**: 04/12/2025

---

## ❓ O Que É a Seção "Docs" do Cursor?

A seção **"Docs"** no Cursor (Indexing & Docs) permite adicionar **documentação externa** de:
- ✅ Frameworks (React, Vue, Next.js)
- ✅ Bibliotecas (Supabase, TailwindCSS, Zustand)
- ✅ APIs (Stripe, OpenAI, etc)
- ✅ Documentação oficial de tecnologias

**NÃO é** para documentação do seu projeto (já indexada automaticamente nos 3,228 arquivos).

---

## 🎯 Por Que Adicionar Docs Externas?

### Benefícios

✅ **Respostas mais precisas** - AI tem acesso à documentação oficial  
✅ **Menos alucinações** - Informações corretas e atualizadas  
✅ **Exemplos corretos** - Sintaxe e padrões corretos  
✅ **Versões específicas** - Documentação da versão que você usa

### Exemplo Prático

**Sem docs externas:**
```
Você: "Como usar Supabase RLS?"
AI: [resposta genérica, pode estar desatualizada]
```

**Com docs externas:**
```
Você: "Como usar Supabase RLS?"
AI: [resposta baseada na documentação oficial do Supabase, 
     com exemplos corretos e links para referência]
```

---

## 📋 DOCS RECOMENDADAS PARA ESTE PROJETO

### 🔴 ALTA PRIORIDADE (Adicionar Primeiro)

| Tech | URL | Por Quê |
|------|-----|---------|
| **Supabase** | https://supabase.com/docs | Core do projeto, uso intensivo |
| **React** | https://react.dev | Framework principal |
| **TypeScript** | https://www.typescriptlang.org/docs | Linguagem do projeto |
| **TailwindCSS** | https://tailwindcss.com/docs | Sistema de styling |
| **React Router** | https://reactrouter.com/en/main | Roteamento |

### 🟡 MÉDIA PRIORIDADE

| Tech | URL | Por Quê |
|------|-----|---------|
| **Vite** | https://vitejs.dev/guide | Build tool |
| **Tanstack Query** | https://tanstack.com/query/latest/docs/react | Gerenciamento de estado server |
| **shadcn/ui** | https://ui.shadcn.com | Componentes UI base |
| **Lucide Icons** | https://lucide.dev/icons | Ícones usados |
| **Zod** | https://zod.dev | Validação de schemas |

### 🟢 BAIXA PRIORIDADE (Opcional)

| Tech | URL | Por Quê |
|------|-----|---------|
| **Vitest** | https://vitest.dev | Testes (se usar) |
| **Playwright** | https://playwright.dev | E2E tests |
| **PostgreSQL** | https://www.postgresql.org/docs | Banco de dados |

---

## 🚀 COMO ADICIONAR DOCS NO CURSOR

### Método 1: Via Interface (Recomendado)

1. **Abra**: Settings → Indexing & Docs → Docs
2. **Clique**: "+ Add Doc"
3. **Cole a URL**: Ex: `https://supabase.com/docs`
4. **Aguarde**: Cursor crawl e indexa
5. **Use**: `@docs` no chat para referenciar

### Método 2: Via Chat

```
@Add https://supabase.com/docs
```

### Método 3: Durante Edição

No editor, use:
```
@Add https://supabase.com/docs
```

---

## 💡 ORDEM RECOMENDADA DE ADIÇÃO

Para este projeto, adicione nesta ordem:

```
1️⃣ Supabase      → Mais usado, maior impacto
2️⃣ React         → Framework base
3️⃣ TypeScript    → Linguagem principal
4️⃣ TailwindCSS   → Styling system
5️⃣ React Router  → Roteamento

Depois:
6️⃣ Vite
7️⃣ Tanstack Query
8️⃣ shadcn/ui
```

---

## 🎯 COMO USAR DOCS ADICIONADAS

### No Chat

```typescript
// Referenciar doc específica
Você: "@supabase Como criar RLS policy para multi-tenancy?"

// Ou genérico (usa todas as docs)
Você: "Como implementar autenticação com Supabase?"
```

### Durante Edição

```typescript
// Selecione código e pergunte
// Cursor usará as docs automaticamente
```

---

## 📊 CUSTO vs BENEFÍCIO

### ✅ Vale a Pena Adicionar

- Supabase ⭐⭐⭐ (uso intensivo)
- React ⭐⭐⭐ (framework base)
- TypeScript ⭐⭐⭐ (tipagens complexas)
- TailwindCSS ⭐⭐ (styling constante)

### ⚠️ Pode Adicionar Depois

- Bibliotecas menos usadas
- Docs muito grandes (podem ser lentas)
- Tecnologias em avaliação

### ❌ Não Precisa Adicionar

- jQuery (não usamos)
- Angular (não usamos)
- Docs de tecnologias que não usamos

---

## 🔧 OTIMIZAÇÃO DO .cursorignore

### O Que Foi Otimizado

Atualizei o `.cursorignore` para:

✅ **Ignorar arquivos desnecessários:**
- `*Alt.tsx`, `*Refactored.tsx`, `*Legacy.tsx` (versões antigas)
- `*.lovable-original.*` (backups)
- `_excluded_atendimento/` (código excluído)
- `docs/archive/` (histórico)
- `_lab/temp/` (temporários)

✅ **MANTER indexados:**
- ✅ `docs/` (contexto do projeto)
- ✅ `src/core/docs/` (documentação do core)
- ✅ `_lab/` (exceto temp/) para análise de sistemas
- ✅ Todos os `.md` (documentação)
- ✅ Código fonte ativo

### Resultado Esperado

Após otimização:
- 📉 Menos arquivos indexados (~2,800-3,000 em vez de 3,228)
- ⚡ Respostas mais rápidas da AI
- 🎯 Contexto mais relevante
- 💰 Menor uso de tokens

---

## 📋 AÇÕES RECOMENDADAS

### 1️⃣ **Reindexar Codebase** (Após salvar .cursorignore)

1. Volte para: Settings → Indexing & Docs
2. Clique em: **"Sync"**
3. Aguarde: Reindexação (pode levar 1-2 min)

### 2️⃣ **Adicionar Docs Essenciais**

```
Clique "+ Add Doc" e adicione:

1. https://supabase.com/docs
2. https://react.dev
3. https://www.typescriptlang.org/docs
4. https://tailwindcss.com/docs
5. https://reactrouter.com/en/main
```

### 3️⃣ **Testar Melhoria**

```
No chat, teste:
"@supabase Como criar uma RLS policy para multi-tenancy?"

Deve retornar resposta baseada na doc oficial!
```

---

## 🎨 .cursorignore vs .gitignore

| Arquivo | Propósito | Exemplo |
|---------|-----------|---------|
| `.gitignore` | **Não subir** para Git | `node_modules/`, `.env` |
| `.cursorignore` | **Não indexar** para AI | `*Alt.tsx`, `docs/archive/` |

**Podem ser diferentes!**

Exemplo:
```
_lab/ → .gitignore (não sobe pro Git)
_lab/ → NÃO está em .cursorignore (AI pode acessar!)
```

---

## 💡 DICAS AVANÇADAS

### Ignore Seletivamente

```bash
# Ignorar arquivos Alt, mas manter os principais
*Alt.tsx
*Alt.ts

# Ignorar archive, mas manter docs ativos
docs/archive/

# Ignorar logs de debug, mas manter docs
docs/debug/*.txt
docs/debug/*.log
```

### Verificar Impacto

Depois de atualizar `.cursorignore`:

1. Sync no Cursor
2. Veja nova contagem de arquivos
3. Teste respostas da AI
4. Ajuste se necessário

---

## 📈 ANTES vs DEPOIS

### ANTES (Atual)
```
✅ 3,228 arquivos indexados
⚠️ Inclui arquivos Alt, Legacy, Backup
⚠️ Inclui documentação em archive/
⚠️ Inclui _excluded_atendimento/
```

### DEPOIS (Otimizado)
```
✅ ~2,800-3,000 arquivos indexados
✅ Apenas código ativo e relevante
✅ Documentação importante mantida
✅ _lab/ acessível para análise
✅ Menos tokens, respostas mais rápidas
```

---

## 🎯 PRÓXIMOS PASSOS

1. **Salve** o `.cursorignore` atualizado ✅ (já feito)
2. **Sync** no Cursor (Settings → Indexing & Docs → Sync)
3. **Adicione docs externas** (lista acima)
4. **Teste** melhorias no chat

---

## 📝 RESUMO

| Pergunta | Resposta |
|----------|----------|
| **Por que "No Docs Added"?** | Seção é para docs **externas** (React, Supabase), não do projeto |
| **100% é bom?** | ✅ Sim, mas podemos otimizar |
| **Como otimizar?** | Atualizar `.cursorignore` (✅ feito!) |
| **O que adicionar?** | Docs oficiais: Supabase, React, TypeScript, Tailwind |
| **_lab/ é ignorado?** | ❌ Não no Cursor (AI pode acessar), ✅ Sim no Git |

---

**Criado**: 04/12/2025  
**Referência**: Settings → Indexing & Docs

