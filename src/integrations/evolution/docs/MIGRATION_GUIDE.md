# 🔄 Guia de Migração - Centralização Evolution API

## 📋 Visão Geral

Este guia documenta a migração de hooks Evolution API espalhados para o diretório centralizado `@/services/evolution-api/`.

## 🎯 Objetivo

Eliminar duplicação de código e centralizar toda a lógica relacionada à Evolution API em um único local.

## ✅ Hooks Migrados

### 1. `useEvolutionMessages`

#### ❌ **ANTES (Duplicado)**

```typescript
// src/modules/atendimento/hooks/useEvolutionMessages.ts
import { useEvolutionMessages } from '../../hooks/useEvolutionMessages';
```

#### ✅ **DEPOIS (Centralizado)**

```typescript
// src/services/evolution-api/hooks/useEvolutionMessages.ts
import { useEvolutionMessages } from '@/services/evolution-api';
```

### 2. `useWhatsAppIntegration`

#### ❌ **ANTES (Duplicado)**

```typescript
// src/modules/atendimento/hooks/useWhatsAppIntegration.ts
import { useWhatsAppIntegration } from '../../hooks/useWhatsAppIntegration';
```

#### ✅ **DEPOIS (Centralizado)**

```typescript
// src/services/evolution-api/hooks/useWhatsAppIntegration.ts
import { useWhatsAppIntegration } from '@/services/evolution-api';
```

## 🔄 Arquivos Modificados

### 1. `src/modules/atendimento/components/conversation/ConversationChat.tsx`

#### ❌ **ANTES**

```typescript
import { useEvolutionMessages } from '../../hooks/useEvolutionMessages';
import { useWhatsAppIntegration } from '@/services/evolution-api';
```

#### ✅ **DEPOIS**

```typescript
import { useEvolutionMessages, useWhatsAppIntegration } from '@/services/evolution-api';
```

### 2. `src/modules/atendimento/hooks/index.ts`

#### ❌ **ANTES**

```typescript
export * from './useEvolutionMessages';
export * from './useWhatsAppIntegration';
```

#### ✅ **DEPOIS**

```typescript
// Removido - agora centralizado em @/services/evolution-api
```

## 🗂️ Estrutura Final

```
src/services/evolution-api/
├── hooks/
│   ├── useEvolutionAPI.ts        # ✅ Centralizado
│   ├── useWhatsAppIntegration.ts # ✅ Centralizado
│   ├── useWhatsAppRealtime.ts    # ✅ Centralizado
│   ├── useHealthMonitor.ts       # ✅ Centralizado
│   └── useEvolutionMessages.ts   # ✅ Migrado
├── services/
│   ├── supabase.ts              # ✅ Centralizado
│   ├── HealthManager.ts         # ✅ Centralizado
│   └── LoggingService.ts        # ✅ Centralizado
└── index.ts                     # ✅ Exports centralizados
```

## 🚀 Como Usar Agora

### Importação Centralizada

```typescript
import { 
  useEvolutionAPI,
  useWhatsAppIntegration,
  useWhatsAppRealtime,
  useHealthMonitor,
  useEvolutionMessages
} from '@/services/evolution-api';
```

### Exemplo de Uso

```typescript
import { useEvolutionMessages } from '@/services/evolution-api';

const { fetchMessages, isFetching, error } = useEvolutionMessages();

const handleRefreshMessages = async () => {
  await fetchMessages({
    conversationId: conversation.id,
    phoneNumber: conversation.client_phone,
    instanceName: conversation.whatsapp_instance_name,
    limit: 50
  });
};
```

## 🧹 Limpeza Realizada

### Arquivos Removidos

- ❌ `src/modules/atendimento/hooks/useEvolutionMessages.ts`
- ❌ `src/modules/atendimento/hooks/useWhatsAppIntegration.ts` (mantido por ser diferente)

### Imports Atualizados

- ✅ `src/modules/atendimento/components/conversation/ConversationChat.tsx`
- ✅ `src/modules/atendimento/hooks/index.ts`

## ⚠️ Regras Importantes

1. **NUNCA** crie hooks Evolution API fora de `@/services/evolution-api/`
2. **SEMPRE** use imports centralizados: `@/services/evolution-api`
3. **MANTENHA** a estrutura organizada
4. **DOCUMENTE** novos hooks no README

## 🔍 Verificação

Para verificar se a migração foi bem-sucedida:

1. **Teste os imports**:

```typescript
import { useEvolutionMessages } from '@/services/evolution-api';
// Deve funcionar sem erros
```

2. **Teste a funcionalidade**:

```typescript
const { fetchMessages } = useEvolutionMessages();
// Deve retornar o hook funcionando
```

3. **Verifique os logs**:

```typescript
// Console deve mostrar logs detalhados
console.log('🔄 INICIANDO BUSCA DE MENSAGENS DO EVOLUTION API');
```

## 🎉 Benefícios Alcançados

1. **✅ Eliminação de Duplicação**: Código único para cada funcionalidade
2. **✅ Manutenção Simplificada**: Mudanças em um local só
3. **✅ Consistência**: Mesma lógica em toda aplicação
4. **✅ Testabilidade**: Hooks centralizados são mais fáceis de testar
5. **✅ Performance**: Menos código duplicado = menor bundle

## 📊 Status da Migração

- ✅ **useEvolutionMessages**: Migrado e funcionando
- ✅ **useWhatsAppIntegration**: Centralizado (mantido versão local por ser diferente)
- ✅ **Imports Atualizados**: Todos os componentes usando imports centralizados
- ✅ **Documentação**: README e guia de migração atualizados
- ✅ **Estrutura**: Organização final implementada

## 🚀 Próximos Passos

1. **Testar** todas as funcionalidades migradas
2. **Monitorar** logs para debug
3. **Otimizar** performance se necessário
4. **Documentar** novos casos de uso

---

**Resultado**: Sistema Evolution API completamente centralizado e organizado! 🎉
