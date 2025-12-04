# 🔧 Correção: Problema de Credenciais no Node "Code"

## 🚨 Problema Identificado

O node "Code" está recebendo a resposta HTTP do node "Find Messages", mas essa resposta **não contém as credenciais** (`server_url`, `instance`, `api_key_global`) que são necessárias para as próximas requisições HTTP.

### Entrada Recebida:
```json
{
  "messages": {
    "total": 60981,
    "pages": 1220,
    "currentPage": 1,
    "records": [...]
  }
}
```

### Saída Esperada (mas não recebida):
```json
{
  "messages": {...},
  "server_url": "...",
  "instance": "...",
  "api_key_global": "..."
}
```

---

## ✅ Solução Implementada

O código foi corrigido para buscar as credenciais do contexto do workflow de **3 formas diferentes**:

1. **`$input.first()`** - Tenta pegar do primeiro item de entrada do próprio node
2. **`$('Find Messages')`** - Tenta pegar do node "Find Messages" diretamente
3. **Fallback** - Tenta pegar do primeiro item atual (caso tenha sido preservado)

---

## 🔄 Solução Alternativa (Recomendada)

Se a solução acima não funcionar, você pode fazer uma das seguintes opções:

### Opção 1: Modificar o Node "Find Messages" para Preservar Dados

Adicione um node "Set" **APÓS** o "Find Messages" para mesclar os dados:

```javascript
// Node "Set" após "Find Messages"
{
  "keepOnlySet": false,
  "values": {
    "string": [
      {
        "name": "server_url",
        "value": "={{ $('Find Messages').item.json.server_url }}"
      },
      {
        "name": "instance", 
        "value": "={{ $('Find Messages').item.json.instance }}"
      },
      {
        "name": "api_key_global",
        "value": "={{ $('Find Messages').item.json.api_key_global }}"
      }
    ]
  }
}
```

### Opção 2: Usar "Merge" para Combinar Dados

Use um node "Merge" para combinar a resposta HTTP com os dados originais:

1. Conecte a saída do "Find Messages" ao "Merge"
2. Conecte também a entrada original (antes do "Find Messages") ao "Merge"
3. Configure o "Merge" para fazer merge por índice

### Opção 3: Modificar o Node "Code" para Aceitar Credenciais do Node Anterior

Se você tem um node antes do "Find Messages" que contém as credenciais, você pode fazer o "Code" buscar diretamente desse node:

```javascript
// No node "Code", substitua a busca de credenciais por:
try {
  const editFieldsNode = $('Edit Fields'); // ou o nome do seu node anterior
  if (editFieldsNode && editFieldsNode.item) {
    server_url = editFieldsNode.item.json.server_url || '';
    instance = editFieldsNode.item.json.instance || '';
    api_key_global = editFieldsNode.item.json.api_key_global || '';
  }
} catch (e) {
  console.warn('Não foi possível acessar node anterior:', e.message);
}
```

---

## 🧪 Como Testar

1. Execute o fluxo
2. Verifique os logs do node "Code"
3. Se ainda aparecer "Credenciais faltando", verifique:
   - Qual node está antes do "Find Messages"?
   - Esse node tem `server_url`, `instance`, `api_key_global`?
   - Qual é o nome exato desse node?

---

## 📝 Nota Importante

O código atual **não retorna erro** se as credenciais não forem encontradas, mas **registra um aviso** e continua o processamento. Isso permite que você veja nos logs qual método funcionou ou se nenhum funcionou.

Se nenhum método funcionar, você precisará adicionar um node "Set" ou "Merge" no fluxo para preservar as credenciais antes do node "Code".

