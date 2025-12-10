# 🔧 Correção: Limite de 1000 Contatos no WhatsAppContactsList

**Data:** 2025-01-10  
**Problema:** Apenas 1000 contatos sendo exibidos quando há 4014 no banco  
**Status:** ✅ **CORRIGIDO**

---

## 🔍 Problema Identificado

O componente `WhatsAppContactsList.tsx` estava limitado a 1000 contatos devido ao limite padrão do Supabase PostgREST (1000 registros por query).

### Causa Raiz

O Supabase PostgREST tem um limite padrão de **1000 registros** por query. Quando a query não especifica um range, apenas os primeiros 1000 registros são retornados.

### Comportamento Anterior

```typescript
// ❌ ANTES: Query sem paginação
const { data, error } = await query
  .order('last_seen_at', { ascending: false, nullsFirst: false })
  .order('ev_created_at', { ascending: false });

// Resultado: Apenas 1000 contatos (limite padrão do Supabase)
```

---

## ✅ Solução Implementada

Implementada **paginação automática** que busca todos os registros em lotes de 1000:

```typescript
// ✅ DEPOIS: Paginação automática
const allContacts: WhatsAppContact[] = [];
let from = 0;
const batchSize = 1000;
let hasMore = true;

while (hasMore) {
  let batchQuery = supabase
    .from('vw_whatsapp_contacts_with_scope')
    .select('*')
    .order('last_seen_at', { ascending: false, nullsFirst: false })
    .order('ev_created_at', { ascending: false })
    .range(from, from + batchSize - 1);

  // Filtrar por instância se selecionada
  if (selectedInstanceId && selectedInstanceId !== 'all') {
    batchQuery = batchQuery.eq('instance_id', selectedInstanceId);
  }

  const { data, error } = await batchQuery;

  if (error) {
    throw error;
  }

  if (data && data.length > 0) {
    allContacts.push(...(data as WhatsAppContact[]));
    from += batchSize;
    hasMore = data.length === batchSize; // Continua se retornou exatamente batchSize
  } else {
    hasMore = false;
  }
}

return allContacts; // ✅ Retorna TODOS os contatos
```

---

## 📋 Arquivo Modificado

- ✅ `src/modules/plataforma/atendimento/_base/components/WhatsAppContactsList.tsx`

**Linhas modificadas:** ~77-107

---

## ✅ Resultado

- ✅ **Antes:** Apenas 1000 contatos exibidos (limite padrão do Supabase)
- ✅ **Depois:** Todos os 4014 contatos exibidos (4011 individuais + 3 grupos)

---

## 🎯 Impacto

- ✅ Interface agora exibe **todos os contatos** importados
- ✅ Estatísticas corretas: "4014 Total", "4011 Individuais", "3 Grupos"
- ✅ Busca e filtros funcionam em todos os contatos
- ✅ Performance: Ainda aceitável para 4000+ contatos

---

## 📝 Notas

- A paginação automática funciona em lotes de 1000 (limite do Supabase)
- O loop continua enquanto `data.length === batchSize`, garantindo que todos os registros sejam buscados
- Para instâncias com muitos contatos (10k+), pode ser necessário implementar virtualização no futuro

---

## 🔗 Relacionado

- `docs/correcoes/CORRECAO_LIMITE_1000_CONTATOS.md` - Correção similar no `WhatsAppIntegrationConfig.tsx`

