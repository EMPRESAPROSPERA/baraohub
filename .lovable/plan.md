
# Correção Pontual: Card Indicadores - Período e Detalhes sem Função

## Diagnóstico

O problema identificado é que os **botões de seleção de período** (hoje, ontem, semana, mês, todos) no card de Indicadores não estão funcionando corretamente. A análise técnica revelou:

### Causa Raiz

O arquivo `src/modules/gestao/indicadores/nicho/madereira/pages/Indicadores.tsx` (linha 70) está usando `loading` como propriedade de desestruturação do hook `useIndicadoresData`, mas o React Query v5 retorna `isLoading`, não `loading`.

**Código atual com erro:**
```typescript
const { 
  data, 
  loading,  // ❌ ERRO: 'loading' não existe, retorna undefined
  error, 
  refetch 
} = useIndicadoresData(filters);
```

**Impacto:**
- A variável `loading` é sempre `undefined`
- A verificação `loading && !data` (linha 185) nunca é verdadeira
- O estado de carregamento (skeleton) não aparece
- A UI pode não reagir corretamente às mudanças de filtro

### Dados Confirmados

Verifiquei que **existem dados no banco** para a empresa MOVEIS:
- **951 conversas** (até 03/01/2026)
- **923 mensagens** (até 07/01/2026)
- **13 propostas** (R$ 68.529,99)

Os dados existem, mas a última data é 07/01/2026. Como a data atual é 28/01/2026, os filtros "hoje", "ontem" e "semana" retornam zero (comportamento correto).

No entanto, ao clicar em "Mês" ou "Todos", os dados deveriam aparecer - e o problema é que a reatividade da UI está comprometida.

---

## Correção Necessária

### Arquivo: `src/modules/gestao/indicadores/nicho/madereira/pages/Indicadores.tsx`

**Linha 68-73 - Desestruturação do hook:**

```typescript
// ❌ ANTES (errado)
const { 
  data, 
  loading, 
  error, 
  refetch 
} = useIndicadoresData(filters);

// ✅ DEPOIS (correto)
const { 
  data, 
  isLoading,  // React Query v5 usa isLoading
  error, 
  refetch 
} = useIndicadoresData(filters);
```

**Linha 185 - Condição do skeleton:**

```typescript
// ❌ ANTES
{loading && !data ? (

// ✅ DEPOIS  
{isLoading && !data ? (
```

---

## Resumo

| Item | Valor |
|------|-------|
| **Arquivo afetado** | `src/modules/gestao/indicadores/nicho/madereira/pages/Indicadores.tsx` |
| **Linhas a alterar** | 70 e 185 |
| **Tipo de correção** | Renomear `loading` para `isLoading` |
| **Impacto** | Restaura reatividade da UI ao mudar filtros |
