# Arquitetura Híbrida Completa - Diagrama

## 🎯 **Fluxo de Dados**

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                         │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │  HybridLiveView  │  │  HybridStatus   │  │ HybridControls  │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                ▲
                                │
                                │ useHybridMessages Hook
                                │
┌─────────────────────────────────────────────────────────────────┐
│                    HybridMessageService                         │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │   loadHybrid    │  │   syncMessages  │  │   addMessage    │  │
│  │   Messages()    │  │      ()         │  │      ()         │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                ▲
                                │
                    ┌───────────┼───────────┐
                    │           │           │
                    ▼           ▼           ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   Evolution API  │ │   Supabase      │ │   IndexedDB     │
│   (Dados Frescos)│ │   (Persistência) │ │   (Cache Local)  │
│                 │ │                 │ │                 │
│ • findMessages  │ │ • chat_conversa │ │ • messages      │
│ • getBase64From │ │   tions_messages│ │ • conversations │
│   MediaMessage  │ │ • whatsapp_inst │ │ • sync_status   │
│                 │ │   ances         │ │                 │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

## 🔄 **Prioridades de Carregamento**

### **1. Carregamento Inicial**

```
IndexedDB (Cache) → Evolution API (Fresco) → Supabase (Backup)
```

### **2. Sincronização**

```
Evolution API → Supabase → IndexedDB
```

### **3. Adição de Mensagem**

```
IndexedDB (Imediato) → Supabase (Persistência)
```

## 📊 **Estados das Mensagens**

| Fonte | Cor | Descrição |
|-------|-----|-----------|
| `evolution` | 🟠 Laranja | Dados frescos da Evolution API |
| `supabase` | 🟢 Verde | Dados persistidos no Supabase |
| `indexeddb` | 🔵 Azul | Cache local |
| `hybrid-evolution` | 🟣 Roxo | Mesclado (Evolution + outras) |
| `hybrid-supabase` | 🟦 Índigo | Mesclado (Supabase + outras) |

## 🚀 **Fluxo de Sincronização**

```
1. Usuário abre conversa
   ↓
2. Busca no IndexedDB (instantâneo)
   ↓
3. Se cache insuficiente:
   ├─ Tenta Evolution API (dados frescos)
   ├─ Se falhar: Tenta Supabase (backup)
   └─ Mescla todas as fontes
   ↓
4. Salva no IndexedDB (cache)
   ↓
5. Salva Evolution API no Supabase (persistência)
   ↓
6. Exibe mensagens com indicadores de fonte
```

## 🛡️ **Tratamento de Erros**

```
Evolution API falha → Fallback para Supabase
Supabase falha → Usa apenas IndexedDB
IndexedDB falha → Busca direto da Evolution API
Todas falham → Exibe erro para usuário
```

## 📈 **Métricas de Performance**

- **Cache Hit Rate**: % de mensagens vindas do IndexedDB
- **Sync Success Rate**: % de sincronizações bem-sucedidas
- **Source Distribution**: Distribuição por fonte (Evolution/Supabase/IndexedDB)
- **Offline Capability**: Tempo de funcionamento offline
