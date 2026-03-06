# 📊 Executive Summary: Orçamentos Não Carregando

**Data:** 5 de Março de 2026
**Urgência:** 🔴 CRÍTICA
**Status:** 🔧 Em Resolução
**Impacto:** Módulo comercial inteiro indisponível

---

## 🎯 O Que Aconteceu (Em Português Simples)

1. **O Problema:** Os orçamentos (móveis e madeira) que estavam aparecendo sumiram do sistema
2. **A Causa:** Um hook chamado `useCompanyScope` parou de retornar o código da empresa ("MOVEIS" ou "MADEIRAS")
3. **Por Quê:** Tentativa de padronizar como buscamos dados das empresas do banco falhou por causa de regras de segurança (RLS)
4. **O Resultado:** O módulo de vendas não sabe qual tipo de empresa é, então mostra lista vazia

---

## 📈 Timeline

```
Antes (funcionava):
  RPC 'get_user_accessible_companies'
  ↓
  companiesList = [{id, name, code: "MOVEIS"}, ...]
  ↓
  SalesModule → Mostra orçamentos ✅

Mudança (quebrou):
  Tentativa: Query Direta em vw_core_companies
  ↓
  Erro 400 (RLS policy bloqueia)
  ↓
  companiesList = []
  ↓
  companyCode = undefined
  ↓
  SalesModule → Mostra lista vazia ❌
```

---

## 🔍 Problemas Identificados

| # | Problema | Severidade | Status |
|---|----------|-----------|--------|
| 1 | RPC vs Query Direta inconsistentes | ALTA | 🔍 Diagnosticado |
| 2 | RLS policy bloqueia .in() filter | CRÍTICA | 🔍 Diagnosticado |
| 3 | companyCode fica undefined | CRÍTICA | 🔍 Diagnosticado |
| 4 | quotations array vira vazio | CRÍTICA | 🔍 Diagnosticado |

---

## 💡 Soluções Disponíveis

### ⭐ Opção 1: Voltar para RPC (RECOMENDADA)

**Risco:** BAIXO
**Tempo:** 5 minutos
**Esforço:** Mínimo

```typescript
// Simplesmente volta a usar RPC (era o padrão original)
const { data: myCompanies } = await supabase.rpc('get_user_accessible_companies');
```

**Pros:**
- ✅ Funcionava antes
- ✅ Sem problemas de RLS
- ✅ Testado

**Cons:**
- ⚠️ Inconsistência com modo impersonação
- ⚠️ Pode falhar silenciosamente (menos explícito que erro)

---

### ⭐⭐ Opção 2: Usar Tabela Base

**Risco:** MÉDIO
**Tempo:** 5 minutos
**Esforço:** Mínimo

```typescript
// Em vez de vw_core_companies (view), usar core_hub_companies (tabela)
.from('core_hub_companies')
.select(...)
.in('id', companyIds);
```

**Pros:**
- ✅ Query direta funciona
- ✅ Sem problemas de RLS
- ✅ Padrão consistente

**Cons:**
- ⚠️ Acesso direto à tabela base
- ⚠️ Pode violar segurança futura

---

### ⭐⭐⭐ Opção 3: Query Sem Filtro + Memory

**Risco:** ALTO
**Tempo:** 15 minutos
**Esforço:** Médio

```typescript
// Carregar todas as empresas, depois filtrar em memory
const { data: allCompanies } = await supabase
  .from('vw_core_companies')
  .select('id, trade_name, code');

const userCompaniesData = allCompanies.filter(c =>
  companyIds.includes(c.id)
);
```

**Pros:**
- ✅ Funciona com qualquer view
- ✅ Contorna RLS

**Cons:**
- ❌ Carrega dados desnecessários
- ❌ Performance ruim com muitas empresas

---

## 📊 Decisão Recomendada

### **Implementar Opção 1: Voltar para RPC**

**Razões:**
1. **Menor risco** - Padrão que já funcionava
2. **Mais rápido** - Apenas revert de algumas linhas
3. **Menos impacto** - Não afeta outras partes
4. **Testado** - Funcionava antes, funcionará agora
5. **Padrão estabelecido** - Vários lugares já usam

---

## 🛠️ Próximos Passos (Prioridade)

### 1️⃣ Imediato (Agora)
- [ ] Decidir entre Opção 1, 2 ou 3
- [ ] Implementar solução escolhida
- [ ] Verificar se compila sem erros

### 2️⃣ Curto Prazo (Próximas horas)
- [ ] Testar carregamento de orçamentos
- [ ] Verificar ambos módulos (moveis + madeiras)
- [ ] Validar sem erros no console

### 3️⃣ Médio Prazo (Este dia)
- [ ] Fazer commit
- [ ] Atualizar documentação
- [ ] Testar em staging/produção

---

## 📋 Checklist de Implementação

```
[ ] 1. Ler documentos completos
      - 2026-03-05-QUOTATIONS-LOADING-DEBUG.md
      - 2026-03-05-FLOW-ANALYSIS.md

[ ] 2. Escolher opção (1, 2 ou 3)

[ ] 3. Implementar em useCompanyScopeCache.ts
      - Linhas 159-185 (modo normal)

[ ] 4. Validar TypeScript
      - npm run typecheck

[ ] 5. Compilar frontend
      - npm run build

[ ] 6. Testar manualmente
      - npm run dev
      - Acessar /comercial/orcamentos
      - Verificar se aparecem dados

[ ] 7. Commit e push
      - git commit -m "fix(company-scope): resolve quotations loading"
      - git push

[ ] 8. Testar em staging
      - Validar deployment

[ ] 9. Documentar decisão
      - Atualizar MEMORY.md
```

---

## 🔗 Documentos Relacionados

**Detalhes Técnicos:**
- [`2026-03-05-QUOTATIONS-LOADING-DEBUG.md`](./2026-03-05-QUOTATIONS-LOADING-DEBUG.md) - Investigação completa
- [`2026-03-05-FLOW-ANALYSIS.md`](./2026-03-05-FLOW-ANALYSIS.md) - Análise de fluxo

**Contexto de Código:**
- `src/core/hooks/useCompanyScope.ts` - Orquestrador
- `src/core/hooks/useCompanyScopeCache.ts` - **ARQUIVO A MODIFICAR**
- `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx` - Consumidor

**Documentação de Dados:**
- `docs/DATABASE_SCHEMA_DIAGRAM.md` - Schema de CORE_COMPANIES
- `docs/MODULES_DATABASE_CONSUMPTION.md` - Como os módulos consomem dados

---

## 📞 Responsabilidades

| Item | Responsável | Status |
|------|-------------|--------|
| Decisão de Opção | Gabriel/PM | ⏳ Aguardando |
| Implementação | Dev | ⏳ Aguardando Decisão |
| Testes | QA | ⏳ Aguardando Implementação |
| Deployment | DevOps | ⏳ Aguardando Testes |

---

## 💰 Impacto de Negócio

| Aspecto | Impacto |
|--------|---------|
| **Usuários Afetados** | Todas as 2+ empresas usando o sistema |
| **Módulos Afetados** | Comercial (Orçamentos) |
| **Funcionalidade** | 100% indisponível (quotations) |
| **Tempo Estimado para Fixar** | 5-15 minutos de implementação |
| **Risco de Regressão** | BAIXO (revert para código anterior) |

---

## ✅ Critérios de Sucesso

A correção é bem-sucedida quando:

1. ✅ `/comercial/orcamentos` carrega dados
2. ✅ Tabela mostra orçamentos (não vazia)
3. ✅ Nenhum erro 400 no console
4. ✅ `companyCode` está preenchido
5. ✅ Ambos módulos funcionam (moveis + madeiras)
6. ✅ Troca de empresa atualiza dados
7. ✅ Build compila sem erros

---

## 🎓 Lições para Futuro

1. **RLS Policies:** Sempre considerar na hora de fazer queries
2. **Padrões:** Manter consistência entre modos (normal vs impersonação)
3. **Testes:** Testar imediatamente após mudanças em hooks críticos
4. **Documentação:** Documentar por quê, não só o quê

---

## 📞 Suporte

**Dúvidas sobre:**
- Opções de solução → Ler `FLOW-ANALYSIS.md`
- Detalhes técnicos → Ler `QUOTATIONS-LOADING-DEBUG.md`
- Implementação → Procurar Gabriel/Dev

---

**Gerado:** 5 Março 2026
**Última Atualização:** 20:30
**Próxima Revisão:** Após implementação da solução

📊 **Status Geral:** 🔴 CRÍTICO | 🔧 EM RESOLUÇÃO | ✅ DOCUMENTADO
