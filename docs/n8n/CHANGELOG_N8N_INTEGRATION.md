# Changelog - Integração N8N

## 📅 Data: 27/10/2025

### ✅ Implementado

#### 1. Interface de Configuração
- Adicionada nova aba "N8N" em `UnifiedEvolutionConfig`
- Localização: **WhatsApp Evolution API → Configurações → N8N**
- 4 abas disponíveis: Credenciais | Instâncias | Webhooks | **N8N**

#### 2. Campos de Configuração
- **URL do N8N**: URL base da instância N8N
- **API Key**: Chave de autenticação
- **ID do Workflow**: ID do workflow principal (opcional)
- **Nome da Instância**: Seleção da instância WhatsApp
- **Tag da Instância**: Tag única para identificação
- **URL do Webhook**: Gerada automaticamente

#### 3. Service N8N (`src/services/n8nService.ts`)
Funções disponíveis:
- `loadN8nConfig()` - Carrega configuração do banco
- `sendToN8n()` - Envia payload para webhook
- `fetchInstanceData()` - Busca dados da instância
- `processAndSendToN8n()` - Processa e envia para N8N

#### 4. Validações
- URL obrigatória (http/https)
- API Key obrigatória
- Instância WhatsApp obrigatória
- Tag da instância obrigatória
- Webhook URL gerada automaticamente se não informada

#### 5. Integração com Banco de Dados
- Configurações salvas em `integration_configs`
- Busca instâncias de `mod_comercial_atendimento_whatsapp_instances`
- Busca conversas de `mod_comercial_atendimento_chat_conversations`
- Busca mensagens de `mod_comercial_atendimento_chat_conversations_messages`

### 📝 Arquivos Criados
- `src/services/n8nService.ts` - Service principal
- `src/services/n8nService.example.ts` - Exemplos de uso
- `docs/INTEGRACAO_N8N.md` - Documentação completa
- `docs/CHANGELOG_N8N_INTEGRATION.md` - Este arquivo

### 🔧 Arquivos Modificados
- `src/components/configuracoes/N8nIntegration.tsx` - Componente de configuração
- `src/modules/integracoes/components/evolution/UnifiedEvolutionConfig.tsx` - Adicionada aba N8N
- `src/pages/ConfiguracoesComercial.tsx` - Removido N8N (movido para Evolution)

### 🎯 Como Usar

#### Configurar:
```
1. Acesse: WhatsApp Evolution API → Configurações → N8N
2. Preencha URL do N8N e API Key
3. Selecione a instância WhatsApp
4. Defina a tag da instância
5. Salvar
```

#### No Código:
```typescript
import { sendToN8n } from '@/services/n8nService';

await sendToN8n(
  'message_received',
  { message: 'Olá!', phone: '5511999999999' },
  'instancia-principal',
  'atendimento-principal'
);
```

### 🚀 Próximos Passos
- [ ] Testar integração com N8N real
- [ ] Implementar logs de auditoria
- [ ] Adicionar mais tipos de eventos
- [ ] Implementar retry automático em caso de falha
- [ ] Dashboard de métricas N8N

### 📊 Estrutura de Dados

#### Payload Enviado
```json
{
  "instance_name": "instancia-principal",
  "instance_tag": "atendimento-principal",
  "event_type": "message_received",
  "data": {
    "instance": {...},
    "conversations": [...],
    "messages": [...]
  },
  "timestamp": "2025-10-27T12:00:00Z"
}
```

### ⚠️ Observações
- Configurações são específicas por empresa (multi-tenant)
- Webhook é gerado automaticamente se não especificado
- Instância WhatsApp deve estar ativa
- Eventos são enviados de forma assíncrona

### 🔗 Links
- Documentação: `docs/INTEGRACAO_N8N.md`
- Service: `src/services/n8nService.ts`
- Exemplos: `src/services/n8nService.example.ts`
- Componente: `src/components/configuracoes/N8nIntegration.tsx`



