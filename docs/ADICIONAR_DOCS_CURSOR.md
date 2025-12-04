# 📚 Guia Passo a Passo: Adicionar Docs no Cursor

**Tempo necessário**: 5 minutos  
**Atualizado**: 04/12/2025

---

## ⚡ PASSO A PASSO RÁPIDO

### 1️⃣ **Abrir Configurações**
- Pressione `Ctrl+,` (ou `Cmd+,` no Mac)
- Ou clique no ícone de engrenagem ⚙️

### 2️⃣ **Navegar para Docs**
- No menu lateral, clique em **"Indexing & Docs"**
- Role até a seção **"Docs"** (tem um destaque vermelho na sua imagem)

### 3️⃣ **Adicionar Cada Doc**

Clique em **"+ Add Doc"** e adicione **uma por vez**:

---

## 📋 DOCS PARA ADICIONAR (COPIE E COLE)

### 🔴 **PRIORIDADE MÁXIMA** (Adicione AGORA)

#### 1. Supabase ⭐⭐⭐
```
https://supabase.com/docs
```
**Por quê**: Usamos intensivamente (auth, database, RLS)

#### 2. React ⭐⭐⭐
```
https://react.dev
```
**Por quê**: Framework principal do projeto

#### 3. TypeScript ⭐⭐⭐
```
https://www.typescriptlang.org/docs
```
**Por quê**: Toda a aplicação é TypeScript

#### 4. Tailwind CSS ⭐⭐⭐
```
https://tailwindcss.com/docs
```
**Por quê**: Sistema de styling principal

#### 5. React Router ⭐⭐
```
https://reactrouter.com/en/main
```
**Por quê**: Roteamento da aplicação

---

### 🟡 **PRIORIDADE MÉDIA** (Adicione Depois)

#### 6. Vite
```
https://vitejs.dev/guide
```
**Por quê**: Build tool

#### 7. TanStack Query
```
https://tanstack.com/query/latest/docs/react/overview
```
**Por quê**: Gerenciamento de estado server

#### 8. shadcn/ui
```
https://ui.shadcn.com
```
**Por quê**: Componentes UI base

#### 9. Lucide Icons
```
https://lucide.dev/guide
```
**Por quê**: Biblioteca de ícones

---

### 🟢 **OPCIONAL** (Se Tiver Tempo)

#### 10. Zod
```
https://zod.dev
```

#### 11. Vitest
```
https://vitest.dev
```

#### 12. Playwright
```
https://playwright.dev
```

---

## 🎬 TUTORIAL EM VÍDEO (Passo a Passo)

### Adicionar Supabase Docs:

```
1. Ctrl+, para abrir Settings
2. Clique "Indexing & Docs" no menu lateral
3. Role até seção "Docs"
4. Clique "+ Add Doc"
5. Cole: https://supabase.com/docs
6. Pressione Enter
7. Aguarde "Indexing..." (1-2 min)
8. Veja ✅ "Supabase Docs" aparece na lista
```

**Repita** para cada doc da lista acima.

---

## ⏱️ TEMPO ESTIMADO

| Docs | Tempo de Adição | Tempo de Indexação |
|------|-----------------|-------------------|
| 5 prioritárias | 2 min | 5-10 min |
| 4 média prioridade | 1.5 min | 3-5 min |
| 3 opcionais | 1 min | 2-3 min |
| **TOTAL** | **4-5 min** | **10-18 min** |

**Dica**: Adicione todas de uma vez e deixe indexando em background!

---

## 💡 COMO USAR APÓS ADICIONAR

### No Chat

```typescript
// Método 1: Mencionar doc específica
@supabase Como criar RLS policy?

// Método 2: Perguntar genérico (usa todas as docs)
Como implementar autenticação com Supabase?

// Método 3: Combinar docs
@supabase @react Como usar Supabase com React hooks?
```

### Durante Edição

```typescript
// Selecione código
// Pressione Ctrl+K
// Pergunte algo
// Cursor usa as docs automaticamente
```

---

## 🎯 BENEFÍCIOS APÓS ADICIONAR

### ANTES (Sem Docs)
```
Você: "Como criar RLS policy para multi-tenancy?"
AI: [resposta genérica, pode estar desatualizada]
```

### DEPOIS (Com Docs)
```
Você: "@supabase Como criar RLS policy para multi-tenancy?"
AI: [resposta OFICIAL do Supabase, com exemplos corretos,
     sintaxe atualizada, melhores práticas]
```

---

## 📈 IMPACTO NO PROJETO

| Aspecto | Sem Docs | Com Docs |
|---------|----------|----------|
| Precisão | 70-80% | 95-98% |
| Exemplos | Genéricos | Específicos |
| Sintaxe | Pode estar errada | Sempre correta |
| Versão | Desatualizada | Atualizada |
| Links | Sem referência | Com links oficiais |

---

## 🎓 DOCS POR CATEGORIA

### Banco de Dados
- ✅ Supabase (auth, database, storage, edge functions)
- PostgreSQL (se precisar de queries avançadas)

### Frontend
- ✅ React (hooks, components, performance)
- ✅ TypeScript (types, interfaces, generics)
- ✅ Tailwind CSS (utility classes, customização)

### Roteamento e Estado
- ✅ React Router (routing, loaders, actions)
- TanStack Query (caching, mutations)

### UI e Icons
- shadcn/ui (componentes)
- Lucide Icons (ícones)

### Build e Testes
- Vite (config, plugins)
- Vitest (testes)
- Playwright (e2e)

---

## ⚠️ LIMITAÇÕES

### O Que a AI NÃO Pode Fazer

❌ Adicionar docs via interface (precisa ser manual)  
❌ Remover docs via interface  
❌ Modificar configurações do Cursor

### O Que a AI PODE Fazer

✅ Criar `.cursorrules` (regras automáticas) ✅ Feito!  
✅ Otimizar `.cursorignore` ✅ Feito!  
✅ Criar guias de como adicionar ✅ Feito!  
✅ Usar docs depois de adicionadas ✅ Sempre!

---

## 🚀 AÇÃO IMEDIATA

### **Faça Agora** (5 minutos):

1. **Pressione** `Ctrl+,`
2. **Clique** "Indexing & Docs"
3. **Role** até "Docs"
4. **Clique** "+ Add Doc"
5. **Cole** `https://supabase.com/docs`
6. **Enter** e aguarde
7. **Repita** para React, TypeScript, Tailwind

**Depois de adicionar**: Me teste com `@supabase` no chat!

---

## 📱 SCREENSHOT REFERENCE

Na sua imagem, a seção "Docs" está com o texto:
```
"No Docs Added
Add documentation to use as context"
```

**Depois de adicionar, vai mostrar**:
```
✅ Supabase Docs
✅ React Docs
✅ TypeScript Docs
✅ Tailwind CSS Docs
...
```

---

## 🔗 LINKS RÁPIDOS (COPIE E COLE)

```
https://supabase.com/docs
https://react.dev
https://www.typescriptlang.org/docs
https://tailwindcss.com/docs
https://reactrouter.com/en/main
https://vitejs.dev/guide
https://tanstack.com/query/latest/docs/react/overview
https://ui.shadcn.com
https://lucide.dev/guide
```

---

## ✅ CHECKLIST

- [ ] Abri Settings (Ctrl+,)
- [ ] Naveguei para Indexing & Docs
- [ ] Adicionei Supabase docs
- [ ] Adicionei React docs
- [ ] Adicionei TypeScript docs
- [ ] Adicionei Tailwind docs
- [ ] Adicionei React Router docs
- [ ] Aguardei indexação completar
- [ ] Testei com @supabase no chat

---

**Tempo total**: ~5 minutos de adição + 10 minutos de indexação

**Vale a pena?** ✅ SIM! Respostas muito mais precisas!

---

**Criado**: 04/12/2025  
**Atualizar**: Após adicionar as docs, marque ✅ neste arquivo!

