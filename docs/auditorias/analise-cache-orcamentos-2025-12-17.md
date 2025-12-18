# 🔍 Análise: Cache e Inconsistência de Query Keys

**Data**: 17/12/2025  
**Problema**: Investigação se cache pode estar causando problemas de visualização

---

## 🎯 Descoberta Crítica: Inconsistência de Query Keys

### Problema Identificado

**Query Key na busca** (linha 322):
```typescript
queryKey: ['quotations', userCompany, userRole]
```

**Query Key na invalidação** (linha 700):
```typescript
queryClient.invalidateQueries({ queryKey: ['quotations', companyData?.companyId] });
```

### Análise

**Variáveis**:
- `userCompany` vem de `const userCompany = companyData?.companyId` (linha 210)
- `companyData` vem de `useCompanyScope()` (linha 209)

**Teoricamente são iguais**, MAS:
- Se `userCompany` mudar e `companyData?.companyId` não for atualizado no mesmo momento
- Se houver timing issues entre atualizações
- Se houver múltiplas instâncias do componente

**Resultado**: A invalidação pode não funcionar porque a queryKey não bate!

---

## 📊 Configuração de Cache

### React Query (App.tsx)

```typescript
staleTime: 5 * 60 * 1000,  // 5 minutos - dados permanecem "frescos"
gcTime: 10 * 60 * 1000,    // 10 minutos - tempo de cache
refetchOnWindowFocus: false, // ❌ Não recarrega ao focar janela
refetchOnReconnect: false,   // ❌ Não recarrega ao reconectar
refetchOnMount: false,       // ❌ Não recarrega ao montar se cache válido
```

**Implicações**:
- Dados ficam em cache por 5 minutos
- Não recarrega automaticamente ao voltar para a aba
- Se a invalidação falhar, dados ficam desatualizados

### Realtime Subscriptions (QuotationModule.tsx)

**Linhas 297-312**: Há subscriptions para invalidar cache em tempo real

```typescript
.on('postgres_changes', {
  event: '*',
  schema: 'public',
  table: TABLES.ORCAMENTOS_PROPOSTAS,
  filter: `hub_company_id=eq.${userCompany}`
}, () => {
  queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
})
```

**Problema Potencial**:
- Se `userCompany` mudou mas a subscription ainda usa o valor antigo
- Se a subscription não foi atualizada quando empresa mudou
- Pode não invalidar o cache corretamente

---

## 🔍 Verificações Realizadas

### 1. Dados no Banco vs Cache

**Query executada**:
```sql
SELECT id, status, financial_entry_id, updated_at
FROM mod_comercial_orcamentos_propostas
WHERE status = 'won'
```

**Resultado**:
- `5c04068d` → `financial_entry_id = NULL` ❌ (realmente não foi criado)
- `200b313c` → `financial_entry_id = NULL` ❌ (realmente não foi criado)

**Conclusão**: ❌ **NÃO é cache** - Os dados realmente não foram criados no banco!

### 2. Query Keys Inconsistentes

**Busca usa**: `['quotations', userCompany, userRole]`  
**Invalidação usa**: `['quotations', companyData?.companyId]`

**Análise**:
- `userCompany = companyData?.companyId` (mesma origem)
- Mas são variáveis diferentes que podem dessincronizar
- Risco: Invalidação pode não funcionar

**Correção Necessária**: Unificar para usar sempre a mesma variável ou mesma fonte

---

## 🚨 Problemas de Cache Identificados

### Problema 1: Query Keys Inconsistentes ⚠️

**Impacto**: Invalidação pode não funcionar corretamente

**Solução**: Usar sempre `companyData?.companyId` ou criar constante compartilhada

### Problema 2: Cache Muito Agressivo ⚠️

**Configuração atual**:
- `refetchOnWindowFocus: false` - Dados podem ficar desatualizados
- `refetchOnMount: false` - Não recarrega se cache válido

**Impacto**: Se invalidação falhar, usuário pode ver dados antigos por até 5 minutos

### Problema 3: Realtime Subscription pode não atualizar ⚠️

**Subscription usa**: `userCompany` (variável de estado)  
**Pode dessincronizar**: Se empresa mudar mas subscription não atualizar

---

## ✅ Conclusão sobre Cache

### Resposta à Pergunta do Usuário

**"Será que era exibido com alguma forma de cache?"**

**PARCIALMENTE SIM**, mas não é a causa raiz:

1. **Causa raiz**: Erro 403 no financeiro (corrigido agora)
2. **Problema secundário**: Cache pode estar mostrando dados antigos se:
   - Invalidação falha (query keys inconsistentes)
   - Subscription não atualiza
   - Cache muito agressivo

### Evidências

✅ **Dados no banco confirmam**: Não foram criados (não é só cache)  
⚠️ **Mas cache pode piorar**: Se invalidação não funcionar, dados antigos ficam visíveis

---

## 🔧 Correções Adicionais Recomendadas

### Correção 3: Unificar Query Keys

**Problema**: Inconsistência entre busca e invalidação

**Solução**: Criar constante compartilhada ou usar sempre `companyData?.companyId`

**Arquivo**: `QuotationModule.tsx`

```typescript
// Criar constante compartilhada
const quotationsQueryKey = useMemo(() => 
  ['quotations', companyData?.companyId, companyData?.role],
  [companyData?.companyId, companyData?.role]
);

// Usar em todas as queries e invalidações
queryKey: quotationsQueryKey
queryClient.invalidateQueries({ queryKey: quotationsQueryKey });
```

### Correção 4: Melhorar Realtime Subscription

**Problema**: Subscription pode usar `userCompany` desatualizado

**Solução**: Atualizar subscription quando empresa mudar

**Arquivo**: `QuotationModule.tsx` (linhas 297-312)

```typescript
// Adicionar companyData?.companyId nas dependências do useEffect
useEffect(() => {
  if (!companyData?.companyId) return;
  
  // Recriar subscription quando empresa mudar
  const channel = supabase
    .channel('quotation-changes')
    .on('postgres_changes', {
      filter: `hub_company_id=eq.${companyData.companyId}`
    }, () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', companyData.companyId] });
    })
    .subscribe();
    
  return () => supabase.removeChannel(channel);
}, [companyData?.companyId]); // ✅ Adicionar dependência
```

---

## 📋 Checklist de Verificações

- [x] Verificar se dados realmente estão no banco (não é só cache)
- [x] Verificar configuração de cache do React Query
- [x] Verificar query keys inconsistentes
- [x] Verificar realtime subscriptions
- [ ] Aplicar correção de query keys (se necessário)
- [ ] Aplicar correção de subscription (se necessário)

---

## 🎯 Resumo Final

### As Correções Aplicadas São Necessárias? ✅ SIM

Mesmo que cache seja parte do problema, as correções de `hub_company_id` e `mod_customer_id` são **essenciais** porque:

1. **Erro 403 é real** - Não é cache, é bloqueio de RLS
2. **Sem `hub_company_id`** - INSERT sempre falha (não é problema de cache)
3. **Campo errado** - `customer_id` vs `mod_customer_id` causa inconsistência de dados

### Cache É Problema Adicional? ⚠️ SIM

Mas é **secundário**:
- Cache pode mostrar dados antigos se invalidação falhar
- Query keys inconsistentes podem impedir invalidação
- Mas a causa raiz é o erro 403 que impede criação dos dados

---

**Status**: ✅ Correções principais aplicadas  
**Próximo Passo**: Aplicar correções de cache se necessário (opcional, mas recomendado)

