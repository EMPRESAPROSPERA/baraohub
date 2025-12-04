# 📊 Importação em Lotes - N8N Progress Updates

## 🎯 Visão Geral

A importação de mensagens do WhatsApp NÃO vem em um único retorno. O N8N processa as mensagens em **lotes (batches)** e envia múltiplas atualizações de progresso para o Supabase.

## 🔄 Fluxo de Importação em Lotes

### 1. **Início da Importação**

```typescript
// Frontend inicia importação
const result = await executeSetupStep(
  setupData.id,
  'import_messages',
  setupData.n8n_webhook_url,
  {
    instance_id: instanceId,
    instance_name: setupData.step_create_data?.instance_name,
    company_id: setupData.company_id,
    data: {
      instance_name: setupData.step_create_data?.instance_name,
      company_id: setupData.company_id,
      import_media: true,
    },
  },
  userId
);
```

**Status atualizado para:** `processing`

### 2. **N8N Processa em Lotes**

O N8N faz chamadas de **callback** para o Supabase a cada lote processado:

```javascript
// Exemplo de lotes do N8N
Lote 1: 100 mensagens (0-100)
Lote 2: 100 mensagens (100-200)
Lote 3: 100 mensagens (200-300)
...
Lote N: Restantes
```

Para cada lote, o N8N atualiza:

```sql
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET 
  import_progress = 35,                    -- Progresso em %
  import_progress_current = 350,           -- Mensagens processadas até agora
  import_progress_total = 1000,            -- Total de mensagens
  step_messages_imported = 350,            -- Mensagens salvas no banco
  step_messages_total = 1000,              -- Total de mensagens
  updated_at = NOW()
WHERE id = 'setup_id';
```

### 3. **Frontend Atualiza em Tempo Real**

O React monitora mudanças no `setupData` via `useEffect`:

```typescript
useEffect(() => {
  if (setupData?.step_messages_total && setupData?.step_messages_imported) {
    const calc = Math.round((setupData.step_messages_imported / setupData.step_messages_total) * 100);
    setProgress(calc);
  }
}, [setupData]);
```

**Como funciona:**
- ✅ Supabase Realtime envia updates automaticamente
- ✅ `setupData` é atualizado pelo subscription
- ✅ `useEffect` recalcula o progresso
- ✅ UI atualiza a barra de progresso

### 4. **Finalização**

Quando todos os lotes forem processados:

```sql
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET 
  step_messages_status = 'completed',
  step_messages_completed_at = NOW(),
  import_progress = 100,
  import_progress_current = 1000,
  import_progress_total = 1000
WHERE id = 'setup_id';
```

## 📁 Campos da Tabela

### `mod_comercial_atendimento_whatsapp_n8n_setup`

| Campo | Tipo | Descrição | Exemplo |
|-------|------|-----------|---------|
| `step_messages_status` | TEXT | Status atual | `'processing'` |
| `step_messages_total` | INTEGER | Total de mensagens | `1000` |
| `step_messages_imported` | INTEGER | Mensagens já importadas | `350` |
| `import_progress` | INTEGER | Progresso em % (0-100) | `35` |
| `import_progress_current` | INTEGER | Itens processados agora | `350` |
| `import_progress_total` | INTEGER | Total de itens | `1000` |

## 🔍 Monitoramento em Tempo Real

### Frontend (React)

```tsx
<StepImportMessages
  setupData={setupData}  // Atualizado automaticamente via Realtime
  onRefresh={loadSetup}
  instanceId={instanceId}
  onCompleted={() => console.log('Importação concluída!')}
/>
```

### Barra de Progresso

```tsx
{(isProcessing || isImporting) && (
  <div className="space-y-2">
    <div className="flex justify-between text-sm">
      <span>Importando mensagens...</span>
      <span>{progress}%</span>
    </div>
    <Progress value={progress} />
    <p className="text-xs text-muted-foreground text-center">
      {setupData.step_messages_imported || 0} de {setupData.step_messages_total || 0} mensagens
    </p>
  </div>
)}
```

## 🚀 Exemplo de Fluxo Completo

```
┌─────────────────────────────────────────────────────────┐
│ FRONTEND: Clica em "Importar Mensagens"                │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ SUPABASE: step_messages_status = 'processing'           │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ N8N: Busca todas as mensagens da Evolution API          │
│      Total: 1000 mensagens                              │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ N8N: Lote 1 (0-100)                                     │
│ → Callback para Supabase                                │
│   UPDATE: imported=100, total=1000, progress=10%        │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ REALTIME: Frontend recebe update                        │
│ UI: Mostra "100 de 1000 mensagens (10%)"               │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ N8N: Lote 2 (100-200)                                   │
│ → Callback para Supabase                                │
│   UPDATE: imported=200, total=1000, progress=20%        │
└─────────────────────────────────────────────────────────┘
                          ↓
                         ...
                          ↓
┌─────────────────────────────────────────────────────────┐
│ N8N: Lote 10 (900-1000)                                 │
│ → Callback para Supabase                                │
│   UPDATE: imported=1000, total=1000, progress=100%      │
│   STATUS: 'completed'                                   │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ FRONTEND: Recebe update final                           │
│ UI: "✓ 1000 de 1000 mensagens (100%)"                  │
│ Botão: "Mensagens Importadas" (disabled)               │
└─────────────────────────────────────────────────────────┘
```

## ⚙️ Configuração do N8N

O N8N precisa fazer **callbacks HTTP** para o Supabase a cada lote:

### Endpoint de Callback (Edge Function)

```typescript
// supabase/functions/n8n-progress-update/index.ts
serve(async (req) => {
  const { setup_id, step, progress_data } = await req.json();
  
  const { error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_setup')
    .update({
      import_progress: progress_data.percentage,
      import_progress_current: progress_data.current,
      import_progress_total: progress_data.total,
      [`step_${step}_imported`]: progress_data.current,
      [`step_${step}_total`]: progress_data.total,
    })
    .eq('id', setup_id);
    
  return new Response(JSON.stringify({ success: !error }));
});
```

### Workflow N8N

```yaml
Nodes:
  1. HTTP Request: Buscar mensagens da Evolution API
  2. Split in Batches: Dividir em lotes de 100
  3. Loop: Para cada lote
     3.1. Processar mensagens
     3.2. Salvar no Supabase
     3.3. HTTP Request: Callback de progresso
  4. HTTP Request: Finalizar (status='completed')
```

## 📊 Dados Salvos no Final

```json
{
  "step_messages_status": "completed",
  "step_messages_total": 1000,
  "step_messages_imported": 1000,
  "step_messages_completed_at": "2025-11-05T14:30:00Z",
  "step_messages_data": {
    "import_started_at": "2025-11-05T14:25:00Z",
    "import_completed_at": "2025-11-05T14:30:00Z",
    "total_messages": 1000,
    "imported_messages": 1000,
    "failed_messages": 0,
    "media_imported": true,
    "batches_processed": 10,
    "duration_seconds": 300
  },
  "import_progress": 100,
  "import_progress_current": 1000,
  "import_progress_total": 1000
}
```

## ✅ Vantagens do Processamento em Lotes

1. **Performance**: Não sobrecarrega a API nem o banco
2. **Feedback**: Usuário vê progresso em tempo real
3. **Resiliente**: Se falhar um lote, pode continuar dos outros
4. **Escalável**: Funciona com 100 ou 100.000 mensagens
5. **UX**: Usuário sabe exatamente quanto falta

## 🔒 Segurança

- ✅ RLS garante que apenas o usuário correto veja o progresso
- ✅ Webhook N8N deve ter autenticação
- ✅ Validação de `setup_id` antes de atualizar

---

**Última atualização:** 05/11/2025  
**Status:** ✅ Implementado e funcionando

