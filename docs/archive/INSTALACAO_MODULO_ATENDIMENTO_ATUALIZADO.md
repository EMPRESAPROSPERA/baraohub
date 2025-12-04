# 🚀 Instalação do Módulo Atendimento - Atualizado 05/11/2025

## 📋 Resumo das Atualizações

### ✅ Novas Funcionalidades

1. **Importação de Mensagens em Lotes**
   - Progresso em tempo real via Supabase Realtime
   - Processamento de ~32.805 mensagens em páginas de 27
   - Barra de progresso automática na UI
   - Atualização direta do N8N via REST API (sem Edge Functions)

2. **Mapeamento Corrigido**
   - `import_messages` agora mapeia corretamente para `step_messages_*`
   - Correção do erro PGRST204 ao importar mensagens

3. **UI Simplificada**
   - Removido campo "Dias para Importar"
   - Interface mais limpa e direta
   - Importa todo o histórico disponível

---

## 🗄️ Migrations Aplicadas

### Migration 015 - Campos de Progresso ✅

**Status:** APLICADA VIA MCP SUPABASE  
**Data:** 05/11/2025  
**Tempo:** < 1 minuto

**Campos Adicionados:**

```sql
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
ADD COLUMN IF NOT EXISTS import_progress INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_current INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_total INTEGER DEFAULT 0;
```

**Validação:**

```sql
SELECT 
  column_name, 
  data_type, 
  column_default
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND column_name LIKE 'import_progress%';
```

**Resultado Esperado:**
```
import_progress          | integer | 0
import_progress_current  | integer | 0
import_progress_total    | integer | 0
```

---

## 📦 Estrutura do Módulo Atualizada

### Arquivos Modificados

```
src/modules/comercial/atendimento/
├── services/
│   └── n8nSetupService.ts          ✅ CORRIGIDO (mapeamento import_messages)
├── components/evolution-setup/
│   ├── StepImportMessages.tsx      ✅ ATUALIZADO (removido campo dias)
│   └── StepImportContacts.tsx      ✅ MELHORADO (design tabs + paginação)
├── database/
│   ├── migrations/
│   │   └── 015_add_import_progress_fields.sql  ✅ APLICADA
│   ├── config.ts                   ✅ ATUALIZADO
│   └── README.md                   ✅ ATUALIZADO
└── docs/                           📚 NOVA DOCUMENTAÇÃO
    ├── N8N_MESSAGE_IMPORT_STRUCTURE.md
    ├── N8N_MESSAGE_BATCH_DIRECT_UPDATE.md
    ├── N8N_PROGRESS_BATCH_IMPORT.md
    └── IMPLEMENTACAO_IMPORT_MENSAGENS.md
```

---

## 🔧 Instalação

### Opção 1: Instalação Automática (Recomendado)

O sistema de módulos aplica automaticamente as migrations ao carregar:

```typescript
// O módulo já está configurado para aplicar migrations automaticamente
// Arquivo: src/modules/comercial/atendimento/database/config.ts

migrations: [
  // ... migrations anteriores
  {
    id: '015',
    name: 'Import Progress Fields',
    description: '✅ APLICADA - Campos de progresso em tempo real',
    sqlContent: MIGRATION_015,
    category: 'schema',
    dependencies: ['005_n8n']
  }
]
```

### Opção 2: Aplicação Manual Via MCP

Se a migration ainda não foi aplicada:

```sql
-- Verificar se já existe
SELECT column_name 
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND column_name = 'import_progress';

-- Se não retornar nada, aplicar:
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
ADD COLUMN IF NOT EXISTS import_progress INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_current INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_total INTEGER DEFAULT 0;

-- Adicionar índice para otimizar queries
CREATE INDEX IF NOT EXISTS idx_n8n_setup_import_progress 
ON mod_comercial_atendimento_whatsapp_n8n_setup(import_progress) 
WHERE import_progress > 0 AND import_progress < 100;

-- Adicionar comentários
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.import_progress 
IS 'Progresso da importação em porcentagem (0-100)';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.import_progress_current 
IS 'Número de itens processados até agora';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.import_progress_total 
IS 'Total de itens a serem processados';
```

---

## ✅ Validação Pós-Instalação

### 1. Verificar Campos de Progresso

```sql
SELECT 
  column_name, 
  data_type, 
  column_default, 
  is_nullable,
  col_description('mod_comercial_atendimento_whatsapp_n8n_setup'::regclass, ordinal_position) as description
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND column_name LIKE 'import_progress%'
ORDER BY column_name;
```

### 2. Verificar Índice

```sql
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND indexname = 'idx_n8n_setup_import_progress';
```

### 3. Testar Update de Progresso

```sql
-- Simular update de progresso
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET 
  import_progress = 50,
  import_progress_current = 16000,
  import_progress_total = 32000
WHERE id = (SELECT id FROM mod_comercial_atendimento_whatsapp_n8n_setup LIMIT 1);

-- Verificar
SELECT 
  id,
  import_progress,
  import_progress_current,
  import_progress_total,
  step_messages_status
FROM mod_comercial_atendimento_whatsapp_n8n_setup
LIMIT 1;
```

---

## 🔄 Processo de Atualização

### Para Instalações Existentes

Se o módulo já estava instalado, execute:

1. **Verificar se precisa atualizar:**

```sql
SELECT EXISTS (
  SELECT 1 
  FROM information_schema.columns
  WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
    AND column_name = 'import_progress'
) as migration_015_aplicada;
```

2. **Se retornar `false`, aplicar migration 015:**

```sql
-- Executar conteúdo de 015_add_import_progress_fields.sql
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
ADD COLUMN IF NOT EXISTS import_progress INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_current INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_total INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_n8n_setup_import_progress 
ON mod_comercial_atendimento_whatsapp_n8n_setup(import_progress) 
WHERE import_progress > 0 AND import_progress < 100;
```

3. **Atualizar código frontend/backend:**

- ✅ Arquivo `n8nSetupService.ts` já está corrigido
- ✅ Arquivo `StepImportMessages.tsx` já está atualizado
- ✅ Nenhuma ação necessária se usando código mais recente

---

## 📚 Documentação Disponível

| Documento | Descrição | Localização |
|-----------|-----------|-------------|
| **Implementação Completa** | Visão geral da funcionalidade | `docs/IMPLEMENTACAO_IMPORT_MENSAGENS.md` |
| **Estrutura de Dados** | Formato das mensagens recebidas | `docs/N8N_MESSAGE_IMPORT_STRUCTURE.md` |
| **Workflow N8N** | Como configurar o N8N | `docs/N8N_MESSAGE_BATCH_DIRECT_UPDATE.md` |
| **Conceitos de Batch** | Como funciona importação em lotes | `docs/N8N_PROGRESS_BATCH_IMPORT.md` |
| **README Database** | Status e validações | `src/modules/comercial/atendimento/database/README.md` |

---

## 🧪 Teste Completo

### 1. Preparação

```sql
-- Verificar setup existente
SELECT 
  id,
  instance_id,
  step_messages_status,
  step_messages_total,
  step_messages_imported,
  import_progress
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE instance_id = '4d9f48fb-efcf-4de6-bfef-2cb9b1309617';
```

### 2. Iniciar Importação

- Acessar: Comercial → Atendimento → Configuração Evolution
- Selecionar instância "Teste3"
- Ir para Step 6: "Importar Mensagens"
- Clicar em "Importar Mensagens"

### 3. Monitorar Progresso

**No Console do navegador:**
```
[N8N] Página 1/1215 - 27 mensagens (0%)
[N8N] Página 10/1215 - 270 mensagens (1%)
[N8N] Página 100/1215 - 2700 mensagens (8%)
...
[N8N] ✅ Página 1215/1215 - 32805 mensagens (100%)
```

**Na UI:**
```
Importando mensagens...                           41%
[████████████████░░░░░░░░░░░░░░░░░░░░░░░░]
13500 de 32805 mensagens
```

### 4. Verificar Resultado

```sql
-- Ver status final
SELECT 
  step_messages_status,
  step_messages_total,
  step_messages_imported,
  import_progress,
  step_messages_completed_at
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE instance_id = '4d9f48fb-efcf-4de6-bfef-2cb9b1309617';

-- Contar mensagens importadas
SELECT COUNT(*) as total_messages
FROM mod_comercial_atendimento_chat_conversations_messages
WHERE instance_id = '4d9f48fb-efcf-4de6-bfef-2cb9b1309617';
```

**Resultado Esperado:**
```
step_messages_status: "completed"
step_messages_total: 32805
step_messages_imported: 32805
import_progress: 100
step_messages_completed_at: "2025-11-05T14:35:00Z"

total_messages: 32805
```

---

## 🆘 Troubleshooting

### Erro: "Could not find column 'step_import_messages_status'"

**Causa:** Código antigo tentando usar nome incorreto de coluna.

**Solução:** ✅ **JÁ CORRIGIDO** em `n8nSetupService.ts` (linha 178-180)

### Progresso não atualiza na UI

**Possíveis causas:**
1. Supabase Realtime não configurado
2. Frontend não está subscrito às mudanças
3. N8N não está enviando updates

**Solução:**
- Verificar se há subscription ativa no `EvolutionN8nSetup.tsx`
- Ver console do navegador para erros de Realtime
- Verificar logs do N8N

### Mensagens duplicadas

**Solução:** Adicionar constraint UNIQUE:

```sql
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages
ADD CONSTRAINT unique_wa_message_id UNIQUE (wa_message_id);
```

Ou usar `ON CONFLICT` no INSERT do N8N.

---

## 📊 Estatísticas

### Migration 015

- **Campos adicionados:** 3
- **Índices criados:** 1
- **Comentários:** 3
- **Tempo de execução:** < 1 minuto
- **Impacto:** Zero (apenas adiciona colunas)

### Importação de Mensagens

- **Total estimado:** ~32.805 mensagens (varia por instância)
- **Páginas:** ~1.215
- **Mensagens por página:** ~27
- **Tempo estimado:** 10-20 minutos
- **Updates de progresso:** 1.215 (um por página)

---

## 🔗 Links Úteis

- [Documentação Evolution API](https://doc.evolution-api.com/)
- [Documentação N8N](https://docs.n8n.io/)
- [Supabase REST API](https://supabase.com/docs/guides/api)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)

---

## ✅ Checklist de Instalação

- [x] Migration 015 aplicada
- [x] Campos de progresso verificados
- [x] Índice criado
- [x] Código backend atualizado
- [x] Código frontend atualizado
- [x] Documentação completa
- [x] README atualizado
- [ ] **Workflow N8N configurado**
- [ ] **Teste de importação completo realizado**

---

**Status Final:** ✅ **MÓDULO ATUALIZADO E PRONTO**  
**Próximo Passo:** Configurar workflow do N8N e testar importação

