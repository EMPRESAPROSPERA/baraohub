# 📍 Onde os Contatos WhatsApp são Salvos

**Data:** 2025-01-10  
**Tabela:** `mod_comercial_atendimento_whatsapp_contacts`

---

## 🗄️ Tabela de Destino

### Nome da Tabela
```
mod_comercial_atendimento_whatsapp_contacts
```

### Localização no Banco de Dados
- **Schema:** `public`
- **Database:** Supabase PostgreSQL
- **Tabela completa:** `public.mod_comercial_atendimento_whatsapp_contacts`

---

## 📋 Campos Preenchidos pela Função `processAndSaveContacts`

Quando os contatos são importados do N8N, os seguintes campos são preenchidos:

| Campo | Origem | Exemplo | Obrigatório |
|-------|--------|---------|-------------|
| `instance_id` | Parâmetro da função | `UUID da instância` | ✅ Sim |
| `ev_id` | `contact.id` | `"cmhbc1ddphu64ox4xg0vekasx"` | ❌ Não |
| `ev_remote_jid` | `contact.remoteJid` | `"5524999068490@s.whatsapp.net"` | ✅ Sim |
| `ev_push_name` | `contact.pushName` | `"Renata Gerhardt"` | ❌ Não |
| `ev_profile_pic_url` | `contact.profilePicUrl` | URL ou `null` | ❌ Não |
| `ev_is_group` | `contact.isGroup` | `false` | ❌ Não |
| `ev_is_saved` | `contact.isSaved` | `true` | ❌ Não |
| `ev_type` | `contact.type` | `"contact"` | ❌ Não |
| `ev_instance_id` | `contact.instanceId` | UUID ou `null` | ❌ Não |
| `ev_created_at` | `contact.createdAt` | Timestamp ou `null` | ❌ Não |
| `ev_updated_at` | `contact.updatedAt` | Timestamp ou `null` | ❌ Não |
| `is_active` | Sistema | `true` | ❌ Não |
| `last_seen_at` | Sistema | `NOW()` | ❌ Não |
| `import_source` | Sistema | `"evolution_api"` | ❌ Não |
| `metadata` | Sistema | `{ original_data: {...}, imported_at: "..." }` | ❌ Não |

---

## 🔍 Como Verificar se os Contatos Estão Sendo Salvos

### 1. Via SQL (Supabase Dashboard)

```sql
-- Ver todos os contatos de uma instância
SELECT 
  id,
  instance_id,
  ev_remote_jid,
  ev_push_name,
  ev_is_group,
  is_active,
  import_source,
  created_at,
  last_seen_at
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE instance_id = 'SEU_INSTANCE_ID_AQUI'
ORDER BY created_at DESC
LIMIT 100;

-- Contar contatos por instância
SELECT 
  instance_id,
  COUNT(*) as total_contatos,
  COUNT(*) FILTER (WHERE is_active = true) as ativos,
  COUNT(*) FILTER (WHERE ev_is_group = true) as grupos,
  COUNT(*) FILTER (WHERE ev_is_group = false) as individuais
FROM mod_comercial_atendimento_whatsapp_contacts
GROUP BY instance_id;

-- Ver últimos contatos importados
SELECT 
  ev_remote_jid,
  ev_push_name,
  import_source,
  created_at
FROM mod_comercial_atendimento_whatsapp_contacts
ORDER BY created_at DESC
LIMIT 50;
```

### 2. Via Código (Frontend)

```typescript
// Função já existe em WhatsAppIntegrationConfig.tsx
const contactsResult = await getContactsByInstance(selectedId, {
  activeOnly: true,
  limit: 1000,
});

console.log('Contatos encontrados:', contactsResult.data);
console.log('Total:', contactsResult.count);
```

### 3. Verificar Logs no Console

Quando a importação acontece, você verá logs como:

```
[n8nSetupService] 📥 Processando contatos recebidos do N8N...
[n8nSetupService] 📊 Processando 150 contatos...
[n8nSetupService] 💾 Salvando 150 contatos na tabela...
[n8nSetupService] ✅ Contatos processados: 120 adicionados, 30 atualizados, 0 erros de 150 total
```

---

## 🔗 Relacionamentos

### Foreign Keys

1. **`instance_id`** → `mod_comercial_atendimento_whatsapp_instances(id)`
   - CASCADE DELETE: Se a instância for deletada, os contatos também são deletados

2. **`hub_company_id`** → `core_hub_companies(id)` (se existir)
   - Para multi-tenancy

### Índices

- `idx_mod_comercial_contacts_ev_remote_jid` - Para busca rápida por JID
- `idx_mod_comercial_contacts_ev_id` - Para busca por ID da Evolution API
- `idx_mod_comercial_contacts_instance_id` - Para busca por instância

---

## 📊 Estrutura Completa da Tabela

Baseado nos tipos TypeScript e migrações:

```sql
CREATE TABLE mod_comercial_atendimento_whatsapp_contacts (
  -- Identificação
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  instance_id UUID NOT NULL REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  hub_company_id UUID REFERENCES core_hub_companies(id),
  
  -- Dados do Contato (Evolution API)
  ev_id TEXT,
  ev_remote_jid TEXT NOT NULL,
  ev_push_name TEXT,
  ev_profile_pic_url TEXT,
  ev_is_group BOOLEAN DEFAULT false,
  ev_is_saved BOOLEAN DEFAULT false,
  ev_type TEXT,
  ev_instance_id UUID,
  ev_created_at TIMESTAMPTZ,
  ev_updated_at TIMESTAMPTZ,
  
  -- Controle do Sistema
  is_active BOOLEAN DEFAULT true,
  last_seen_at TIMESTAMPTZ,
  import_source TEXT DEFAULT 'evolution_api',
  
  -- Relacionamentos (opcionais)
  client_id UUID,
  conversation_id UUID,
  
  -- Metadados
  metadata JSONB DEFAULT '{}'::jsonb,
  notes TEXT,
  tags TEXT[],
  
  -- Auditoria
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

---

## ⚠️ Importante

1. **Chave Única:** A combinação `instance_id` + `ev_remote_jid` identifica unicamente um contato
2. **Multi-tenancy:** O `hub_company_id` é herdado da instância (não precisa ser passado explicitamente)
3. **Cascade Delete:** Se a instância for deletada, todos os contatos são deletados automaticamente
4. **Upsert:** Contatos existentes são atualizados, novos são inseridos

---

## 🧪 Teste Rápido

Para verificar se está funcionando, execute no console do navegador após importar:

```javascript
// No console do navegador (após importar contatos)
const { data, error } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .select('*')
  .eq('instance_id', 'SEU_INSTANCE_ID')
  .limit(10);

console.log('Contatos salvos:', data);
```

---

## 📝 Resumo

✅ **Tabela:** `mod_comercial_atendimento_whatsapp_contacts`  
✅ **Schema:** `public`  
✅ **Função:** `processAndSaveContacts()` em `n8nSetupService.ts`  
✅ **Chamada:** Automática quando `import_contacts` ou `find_contacts` retorna sucesso  
✅ **Formato:** Cada contato = 1 registro na tabela

