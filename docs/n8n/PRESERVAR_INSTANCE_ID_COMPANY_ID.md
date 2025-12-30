# Como Preservar `instance_id` e `company_id` através do Fluxo n8n

## Problema

Os campos `instance_id` e `company_id` são adicionados no node "Edit Fields", mas podem não estar disponíveis no node "Code - Prepare Conversation SQL" porque há vários nodes intermediários no fluxo:

```
Edit Fields → Switch → Find Messages → Set Start Page → Code → Loop Over Items → 
HTTP - Fetch All Pages → Code4 → Code - Prepare Conversation SQL
```

## Solução 1: Busca Automática (Já Implementada)

O código do "Code - Prepare Conversation SQL" já tenta buscar `instance_id` e `company_id` de múltiplas fontes:

1. Node "Edit Fields" usando `$('Edit Fields')`
2. `$input.first()` (dados originais do webhook)
3. Items atuais (podem ter sido preservados)
4. Node "Code4" (anterior imediato)

**Esta solução deve funcionar na maioria dos casos.**

## Solução 2: Preservar nos Nodes Intermediários (Recomendado)

Para garantir que os campos sejam sempre preservados, adicione código nos nodes intermediários para preservar `instance_id` e `company_id`:

### Node "Code" (após Set Start Page)

Adicione no final do código, antes do `return out`:

```javascript
// ✅ PRESERVAR: instance_id e company_id do Edit Fields
let preservedInstanceId = null;
let preservedCompanyId = null;

try {
  const editFieldsNode = $('Edit Fields');
  if (editFieldsNode) {
    const editFieldsData = editFieldsNode.item?.json || editFieldsNode.items?.[0]?.json || null;
    if (editFieldsData) {
      preservedInstanceId = editFieldsData.instance_id || null;
      preservedCompanyId = editFieldsData.company_id || null;
    }
  }
} catch (e) {
  // Silencioso
}

// Adiciona aos items de saída
for (let p = validStartPage; p <= totalPages; p++) {
  out.push({
    json: {
      page: p,
      currentPage: p,
      totalPages: totalPages,
      server_url: server_url || null,
      instance: instance || null,
      api_key_global: api_key_global || null,
      instance_id: preservedInstanceId,  // ✅ PRESERVADO
      company_id: preservedCompanyId,    // ✅ PRESERVADO
      chunk_info: `Página ${p} de ${totalPages}`,
      messages: firstItem.messages
    },
  });
}
```

### Node "Code4" (após HTTP - Fetch All Pages)

Adicione no início do código, após a validação de entrada:

```javascript
// ✅ PRESERVAR: instance_id e company_id do Edit Fields
let preservedInstanceId = null;
let preservedCompanyId = null;

try {
  const editFieldsNode = $('Edit Fields');
  if (editFieldsNode) {
    const editFieldsData = editFieldsNode.item?.json || editFieldsNode.items?.[0]?.json || null;
    if (editFieldsData) {
      preservedInstanceId = editFieldsData.instance_id || null;
      preservedCompanyId = editFieldsData.company_id || null;
    }
  }
} catch (e) {
  // Silencioso
}
```

E adicione aos items de saída, dentro do loop que processa os records:

```javascript
out.push({
  json: {
    // ... todos os campos existentes ...
    instance_id: preservedInstanceId,  // ✅ PRESERVADO
    company_id: preservedCompanyId,    // ✅ PRESERVADO
    // ... resto dos campos ...
  }
});
```

## Verificação

Após implementar, verifique:

1. O output do node "Code" deve conter `instance_id` e `company_id`
2. O output do node "Code4" deve conter `instance_id` e `company_id`
3. O output do node "Code - Prepare Conversation SQL" deve mostrar `_instance_id` e não deve ter `_error` relacionado a `hub_company_id`

## Debug

Se ainda não funcionar, verifique os logs do node "Code - Prepare Conversation SQL". Ele deve mostrar:

```
⚠️ Code - Prepare Conversation SQL: instance_id ou company_id não encontrados
```

Isso indica que a busca automática falhou e você precisa implementar a Solução 2.



























