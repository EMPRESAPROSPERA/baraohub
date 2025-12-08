# Sistema Híbrido Completo WhatsApp Live

## 🎯 **Visão Geral**

O sistema híbrido completo combina **Evolution API** (dados frescos), **Supabase** (persistência) e **IndexedDB** (cache local) para oferecer a melhor experiência possível: velocidade, confiabilidade e persistência.

## 🔄 **Arquitetura Híbrida Completa**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Evolution API  │    │   Supabase      │    │   IndexedDB     │
│   (Dados Frescos) │◄──►│   (Persistência) │◄──►│   (Cache Local)  │
│                  │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                ▲                        ▲
                                │                        │
                                └──────── Frontend ──────┘
```

## 🎯 **Prioridades das Fontes**

1. **🥇 Evolution API**: Dados mais frescos e atualizados
2. **🥈 Supabase**: Persistência confiável e backup
3. **🥉 IndexedDB**: Cache local para performance

## 🚀 **Como Usar**

### **1. Importar o Componente**

```tsx
import { HybridLiveView } from '@/modules/whatsapp-live/components/HybridLiveView';

function MyComponent() {
  return (
    <HybridLiveView 
      conversationId="5521999999999@s.whatsapp.net"
      instanceName="ANNAMP"
    />
  );
}
```

### **2. Usar o Hook Diretamente**

```tsx
import { useHybridMessages } from '@/modules/whatsapp-live/hooks/useHybridMessages';

function MyComponent() {
  const {
    messages,
    loading,
    error,
    loadMore,
    refresh,
    sync,
    addMessage,
    stats,
    isOnline
  } = useHybridMessages(
    "5521999999999@s.whatsapp.net", // conversationId
    "ANNAMP"                        // instanceName
  );

  return (
    <div>
      {messages.map(msg => (
        <div key={msg.id}>{msg.message}</div>
      ))}
    </div>
  );
}
```

## 📊 **Funcionalidades**

### **✅ Carregamento Híbrido Completo**

- **IndexedDB** para carregamento instantâneo
- **Evolution API** para dados mais frescos
- **Supabase** para persistência confiável
- **Mesclagem inteligente** com prioridades

### **🔄 Sincronização Tripla**

- **Evolution API** como fonte primária
- **Supabase** como backup e persistência
- **IndexedDB** como cache local
- **Sincronização automática** a cada 30 segundos

### **📱 Modo Offline Inteligente**

- Funciona com cache local quando offline
- Fallback para Supabase se Evolution API falhar
- Sincronização automática quando volta online
- Indicadores visuais de todas as fontes

### **📈 Estatísticas Avançadas**

- Total de mensagens por fonte
- Mensagens não lidas
- Mídias descriptografadas
- Taxa de cache hit
- Status de sincronização de cada fonte
- Indicadores de fonte (evolution/supabase/indexeddb/hybrid)

## 🎨 **Componentes Disponíveis**

### **HybridLiveView**

Interface completa com lista de mensagens, controles e estatísticas.

### **HybridStatus**

Indicador de status de conexão e sincronização.

### **HybridPerformanceIndicator**

Métricas de performance do cache e mídias.

### **HybridControls**

Botões para atualizar e sincronizar manualmente.

## 🔧 **Configuração**

### **1. Configurar Instância**

Certifique-se de que a instância está configurada na tabela `whatsapp_instances`:

```sql
INSERT INTO whatsapp_instances (
  instance_name,
  api_url,
  api_key,
  is_active
) VALUES (
  'ANNAMP',
  'https://api.chatprospero.com.br',
  'A969C474910B-432B-9CA8-90D85AD29FD8',
  true
);
```

### **2. Configurar Debug**

Ative o debug para monitorar o funcionamento:

```tsx
import { debug } from '@/core/debug-control';

// Ativar debug específico
debug.whatsappMessages.enabled = true;
```

## 📋 **API do Hook**

### **useHybridMessages(conversationId, instanceName, limit?)**

**Parâmetros:**

- `conversationId`: ID da conversa (ex: "<5521999999999@s.whatsapp.net>")
- `instanceName`: Nome da instância (ex: "ANNAMP")
- `limit`: Limite de mensagens por página (padrão: 50)

**Retorno:**

```tsx
{
  messages: WhatsAppMessage[];           // Lista de mensagens
  loading: boolean;                      // Estado de carregamento
  error: string | null;                 // Erro atual
  loadMore: () => Promise<void>;        // Carregar mais mensagens
  refresh: () => Promise<void>;         // Atualizar mensagens
  sync: () => Promise<void>;            // Sincronizar com Evolution API
  addMessage: (msg) => Promise<void>;    // Adicionar nova mensagem
  markAsRead: (id) => Promise<void>;    // Marcar como lida
  stats: {                              // Estatísticas
    total: number;
    unread: number;
    withMedia: number;
    decrypted: number;
    localCount: number;
    needsSync: boolean;
  } | null;
  isOnline: boolean;                     // Status de conexão
}
```

## 🔍 **Monitoramento**

### **Logs de Debug**

O sistema gera logs detalhados para monitoramento:

```
🔄 Carregando mensagens híbridas
📡 Buscando mensagens da Evolution API
✅ Mensagens carregadas do cache local
🔄 Sincronizando mensagens
✅ Sincronização concluída
```

### **Indicadores Visuais de Fonte**

- **🟠 Evolution**: Dados frescos da Evolution API
- **🟢 Supabase**: Dados persistidos no Supabase
- **🔵 IndexedDB**: Cache local
- **🟣 Hybrid-Evolution**: Mesclado (Evolution + outras fontes)
- **🟦 Hybrid-Supabase**: Mesclado (Supabase + outras fontes)

## 🚨 **Tratamento de Erros**

### **Erros Comuns**

1. **Instância não encontrada**: Verificar configuração na tabela `whatsapp_instances`
2. **Evolution API indisponível**: Sistema usa cache local automaticamente
3. **IndexedDB não suportado**: Fallback para Evolution API direto

### **Recuperação Automática**

- Tentativas automáticas de reconexão
- Fallback para cache local
- Sincronização quando volta online

## 📱 **Exemplo Completo**

```tsx
import React, { useEffect } from 'react';
import { HybridLiveView, useMessageSimulator } from '@/modules/whatsapp-live';

function WhatsAppLivePage() {
  const conversationId = "5521999999999@s.whatsapp.net";
  const instanceName = "ANNAMP";
  
  const { simulateMessage } = useMessageSimulator(conversationId, instanceName);

  // Simular recebimento de mensagem
  useEffect(() => {
    const timer = setInterval(() => {
      simulateMessage("Mensagem de teste", false);
    }, 30000);

    return () => clearInterval(timer);
  }, [simulateMessage]);

  return (
    <div className="h-screen">
      <HybridLiveView 
        conversationId={conversationId}
        instanceName={instanceName}
      />
    </div>
  );
}

export default WhatsAppLivePage;
```

## 🎯 **Benefícios do Híbrido Completo**

- ⚡ **Performance**: Carregamento instantâneo do cache
- 🔄 **Confiabilidade**: Múltiplas fontes de dados
- 📱 **Offline**: Funciona sem conexão
- 💾 **Persistência**: Dados sempre salvos no Supabase
- 📊 **Monitoramento**: Estatísticas de todas as fontes
- 🛠️ **Flexibilidade**: Fácil integração e customização
- 🎯 **Dados Frescos**: Evolution API como fonte primária
- 🔒 **Backup**: Supabase como segurança

---

**Sistema híbrido pronto para uso!** 🎉
