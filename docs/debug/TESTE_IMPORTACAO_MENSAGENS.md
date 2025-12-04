# Teste - Importação de Mensagens com Progresso em Tempo Real

## 📋 Pré-requisitos

✅ Itens já implementados:
- [x] Migration 017 aplicada no banco
- [x] Service `messageImportService.ts` criado
- [x] Component `StepImportMessages.tsx` atualizado
- [x] Aplicação rodando em desenvolvimento

⏳ Pendente de configuração:
- [ ] Workflow N8N configurado para retornar mensagens

## 🎯 Objetivo do Teste

Validar que:
1. Frontend chama N8N corretamente
2. N8N retorna mensagens no formato esperado
3. Mensagens são salvas em lotes no banco
4. Progresso atualiza em tempo real na UI
5. Não há duplicatas
6. Tratamento de erros funciona

## 📝 Roteiro de Teste

### Teste 1: Verificar Estrutura do Banco

```sql
-- 1. Verificar se migration foi aplicada
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_chat_conversations_messages'
  AND column_name IN ('wa_key_id', 'instance_id', 'wa_timestamp', 'sender_type');
```

**Resultado esperado**: 4 colunas encontradas

### Teste 2: Verificar Constraint de Duplicatas

```sql
-- 2. Verificar constraint único
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'mod_comercial_atendimento_chat_conversations_messages'
  AND constraint_name = 'uq_messages_wa_key_id';
```

**Resultado esperado**: Constraint `uq_messages_wa_key_id` do tipo `UNIQUE`

### Teste 3: Configurar Workflow N8N

1. Abra o N8N
2. Crie/edite o workflow de importação de mensagens
3. Configure o node "Respond to Webhook" para retornar:

```json
{
  "success": true,
  "data": {
    "messages": [
      // Array de mensagens aqui
    ]
  }
}
```

### Teste 4: Importar Mensagens pela UI

#### Passos:

1. **Abrir aplicação**: `http://localhost:5173` (ou porta configurada)

2. **Navegar para Evolution Setup**:
   - Acessar módulo Atendimento
   - Clicar em "Configurar WhatsApp"
   - Selecionar instância existente

3. **Clicar em "Importar Mensagens"**

#### O que observar:

1. **Toast inicial**: "Buscando mensagens..."
2. **Loading**: Botão deve ficar desabilitado com spinner
3. **Toast de contagem**: "X mensagens encontradas!"
4. **Barra de progresso**: Deve aparecer e atualizar em tempo real
5. **Contador**: "X de Y mensagens" atualizando
6. **Porcentagem**: 0% → 100%
7. **Toast final**: "Importação concluída! X mensagens foram importadas"

### Teste 5: Validar Dados no Banco

```sql
-- 3. Verificar mensagens importadas
SELECT 
  instance_id,
  COUNT(*) as total,
  COUNT(DISTINCT wa_key_id) as unique_messages,
  MIN(ts_message) as primeira_mensagem,
  MAX(ts_message) as ultima_mensagem,
  SUM(CASE WHEN from_me THEN 1 ELSE 0 END) as enviadas,
  SUM(CASE WHEN NOT from_me THEN 1 ELSE 0 END) as recebidas,
  SUM(CASE WHEN is_group THEN 1 ELSE 0 END) as grupos,
  SUM(CASE WHEN NOT is_group THEN 1 ELSE 0 END) as individuais
FROM mod_comercial_atendimento_chat_conversations_messages
GROUP BY instance_id;
```

**Validar**:
- ✅ Total de mensagens = Total esperado do N8N
- ✅ `unique_messages` = `total` (sem duplicatas)
- ✅ `primeira_mensagem` e `ultima_mensagem` fazem sentido
- ✅ Distribuição entre enviadas/recebidas parece correta
- ✅ Distribuição entre grupos/individuais parece correta

### Teste 6: Verificar Progresso no Setup

```sql
-- 4. Verificar registro de progresso
SELECT 
  id,
  step_messages_status,
  step_messages_total,
  step_messages_imported,
  import_progress,
  step_messages_error,
  step_messages_completed_at
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE id = 'SETUP_ID_AQUI'
ORDER BY updated_at DESC
LIMIT 1;
```

**Validar**:
- ✅ `step_messages_status` = 'completed'
- ✅ `step_messages_total` = Total de mensagens
- ✅ `step_messages_imported` = Total de mensagens
- ✅ `import_progress` = 100
- ✅ `step_messages_error` IS NULL
- ✅ `step_messages_completed_at` tem timestamp

### Teste 7: Testar Duplicatas (Reimportar)

1. **Clicar novamente** em "Importar Mensagens"
2. **Aguardar** conclusão

```sql
-- 5. Verificar se duplicatas foram evitadas
SELECT 
  COUNT(*) as total_mensagens,
  COUNT(DISTINCT wa_key_id) as mensagens_unicas
FROM mod_comercial_atendimento_chat_conversations_messages
WHERE instance_id = 'INSTANCE_ID_AQUI';
```

**Resultado esperado**: `total_mensagens` = `mensagens_unicas` (mesmo após 2 importações)

### Teste 8: Testar Tratamento de Erros

#### Cenário 1: N8N retorna erro
Simule um erro no N8N (ex: desligar o workflow)

**Resultado esperado**:
- ✅ Toast vermelho: "Erro ao importar mensagens"
- ✅ Status no banco: `step_messages_status` = 'failed'
- ✅ Erro registrado: `step_messages_error` tem mensagem

#### Cenário 2: N8N retorna array vazio
Configure N8N para retornar `{ success: true, data: { messages: [] } }`

**Resultado esperado**:
- ✅ Toast: "Nenhuma mensagem encontrada"
- ✅ Status no banco: `step_messages_status` = 'completed'
- ✅ Totais zerados

### Teste 9: Verificar Performance

Para 32.805 mensagens (1215 páginas):

**Tempo esperado**:
- Lotes de 100 mensagens
- 328 lotes no total
- ~100ms por lote
- **Total estimado**: ~33 segundos

```sql
-- 6. Verificar timestamp de início e fim
SELECT 
  step_messages_started_at,
  step_messages_completed_at,
  EXTRACT(EPOCH FROM (step_messages_completed_at - step_messages_started_at)) as duracao_segundos
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE id = 'SETUP_ID_AQUI';
```

## ✅ Checklist de Validação

### Banco de Dados
- [ ] Migration 017 aplicada
- [ ] Campos criados corretamente
- [ ] Constraint único `wa_key_id` existe
- [ ] Índice `instance_id + wa_timestamp` existe

### Frontend
- [ ] Service importado corretamente
- [ ] Component renderiza sem erros
- [ ] Botão "Importar Mensagens" visível
- [ ] Realtime subscription ativa

### Workflow N8N
- [ ] Busca todas as páginas
- [ ] Retorna array de mensagens
- [ ] Formato correto (key, messageTimestamp, message)
- [ ] Responde ao webhook

### Importação
- [ ] Toast inicial exibido
- [ ] N8N retorna mensagens
- [ ] Normalização funciona
- [ ] Salvamento em lotes funciona
- [ ] Progresso atualiza em tempo real
- [ ] Toast de conclusão exibido

### Dados
- [ ] Mensagens salvas corretamente
- [ ] Sem duplicatas
- [ ] Campos preenchidos corretamente
- [ ] Totais batem

### Erros
- [ ] Tratamento de erro do N8N
- [ ] Tratamento de array vazio
- [ ] Tratamento de erro do banco
- [ ] Mensagens de erro claras

## 🐛 Problemas Comuns

### Problema: "Nenhuma mensagem encontrada"
**Possíveis causas**:
1. N8N não configurado
2. N8N retornando formato errado
3. Array de mensagens vazio

**Como debugar**:
```typescript
// Adicionar console.log temporário em StepImportMessages.tsx
console.log('N8N Response:', result);
console.log('Raw Messages:', rawMessages);
```

### Problema: Progresso não atualiza
**Possíveis causas**:
1. Realtime não subscrito
2. Canal com nome errado
3. Atualização no banco falhou

**Como debugar**:
```typescript
// Verificar se canal está ativo
console.log('Channel status:', channel.state);
```

### Problema: Mensagens duplicadas
**Possíveis causas**:
1. Constraint não criada
2. `wa_key_id` null/vazio

**Como resolver**:
```sql
-- Recriar constraint
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages
  DROP CONSTRAINT IF EXISTS uq_messages_wa_key_id;

ALTER TABLE mod_comercial_atendimento_chat_conversations_messages
  ADD CONSTRAINT uq_messages_wa_key_id UNIQUE (wa_key_id);
```

## 📊 Resultados Esperados

### Para ~32.805 mensagens:

| Métrica | Valor Esperado |
|---------|----------------|
| Total de mensagens | ~32.805 |
| Mensagens únicas | ~32.805 (sem duplicatas) |
| Tempo de importação | 30-60 segundos |
| Lotes processados | ~328 |
| Status final | 'completed' |
| Progresso final | 100% |
| Erros | 0 |

## 🎉 Critérios de Sucesso

O teste é considerado **APROVADO** se:

✅ Todas as mensagens foram importadas  
✅ Nenhuma duplicata foi criada  
✅ Progresso atualizou em tempo real  
✅ Status final é 'completed'  
✅ Nenhum erro foi registrado  
✅ Performance está dentro do esperado  
✅ UI respondeu corretamente  

---

**Última atualização**: 2024-11-05  
**Status**: Aguardando configuração do workflow N8N para iniciar testes

