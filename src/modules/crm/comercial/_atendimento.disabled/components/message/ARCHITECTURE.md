# 🏗️ Arquitetura: Message Components

## 📊 Estrutura Organizacional

| Métrica | Valor |
|---------|-------|
| **Componente Principal** | Message.tsx (~50 linhas) |
| **Subcomponentes** | 2 principais + 7 renderers |
| **Hooks Customizados** | 1 hook de estado |
| **Utilitários** | 2 arquivos de helpers |
| **Responsabilidades** | Bem distribuídas |

---

## 📁 Estrutura de Arquivos

```
message/
├── Message.tsx                   # Componente principal (orquestrador)
├── Message.module.css            # Estilos do componente principal
├── Message.test.tsx              # Testes de integração
├── index.ts                      # Export público
│
├── components/                   # Subcomponentes PRIVADOS
│   ├── MessageInput/
│   │   ├── index.ts
│   │   ├── MessageInput.tsx      # Input de mensagem (~200 linhas)
│   │   ├── MessageInput.module.css
│   │   └── MessageInput.test.tsx
│   │
│   ├── MessageItem/
│   │   ├── index.ts
│   │   ├── MessageItem.tsx       # Item de mensagem (~150 linhas)
│   │   ├── MessageItem.module.css
│   │   └── MessageItem.test.tsx
│   │
│   └── MessageItens/             # Renderers de mídia
│       ├── index.ts
│       ├── MediaRenderer.tsx     # Renderer principal
│       ├── ImageRenderer.tsx + .css
│       ├── VideoRenderer.tsx + .css
│       ├── AudioRenderer.tsx + .css
│       ├── DocumentRenderer.tsx + .css
│       ├── EncryptedMediaRenderer.tsx + .css
│       └── ImageDebug.tsx + .css
│
├── hooks/                        # Hooks PRIVADOS
│   └── useMessageState.ts        # Gerenciamento de estado
│
├── utils/                        # Utilitários PRIVADOS
│   ├── types.ts                  # Tipos TypeScript
│   └── messageHelpers.ts         # Funções auxiliares
│
└── ARCHITECTURE.md               # Este arquivo
```

---

## 🧩 Componentes e Responsabilidades

### **Message** (Principal)

- **Responsabilidade**: Orquestrar MessageInput e MessageItem
- **Linhas**: ~50
- **Props**: `MessageProps` (mensagens, callbacks, estado)
- **Usa**: Subcomponentes, hooks, utils

### **MessageInput**

- **Responsabilidade**: Input de texto, anexos, gravação de áudio
- **Linhas**: ~200
- **Props**: `MessageInputProps`
- **Usa**: `useAudioRecorder`, `useCallback`, hooks de validação

### **MessageItem**

- **Responsabilidade**: Exibir mensagem individual com mídia
- **Linhas**: ~150
- **Props**: `MessageItemProps`
- **Usa**: `MediaRenderer`, formatação de data

### **MessageItens (Renderers)**

- **Responsabilidade**: Renderizar diferentes tipos de mídia
- **Componentes**: 7 renderers especializados
- **Usa**: Hooks de descriptografia, utilitários de mídia

---

## 🎨 CSS Modules

### **Message.module.css**

Estilos encapsulados para:

- `.messageContainer` - Container principal
- `.messagesList` - Lista de mensagens
- Suporte a dark mode
- Responsividade mobile

### **Uso:**

```typescript
import styles from './Message.module.css';

<div className={styles.messageContainer}>
  <div className={styles.messagesList}>...</div>
</div>
```

---

## 🔒 Encapsulamento

### **Exports Públicos** (via index.ts)

```typescript
export { Message } from './Message';
export type { MessageProps } from './utils/types';
```

### **Privados** (NÃO exportados)

- Todos os subcomponentes (`MessageInput`, `MessageItem`, etc)
- Todos os renderers (`ImageRenderer`, `VideoRenderer`, etc)
- Hook customizado (`useMessageState`)
- Utilitários (`messageHelpers`, `types`)

---

## 🧪 Estratégia de Testes

### **Testes de Unidade** (Subcomponentes)

Cada subcomponente tem seu próprio arquivo de teste:

- `MessageInput.test.tsx`
- `MessageItem.test.tsx`
- `ImageRenderer.test.tsx`
- etc.

### **Testes de Integração** (Principal)

- `Message.test.tsx` - Testa integração completa

### **Testes de Hooks**

- `useMessageState.test.ts` - Testa gerenciamento de estado

---

## 🚀 Benefícios Alcançados

1. ✅ **Organização Clara**: Estrutura hierárquica bem definida
2. ✅ **Separação de Responsabilidades**: Cada componente tem função específica
3. ✅ **Testabilidade**: Testes isolados por componente
4. ✅ **Reusabilidade**: Subcomponentes podem ser reutilizados
5. ✅ **Manutenibilidade**: Mudanças localizadas
6. ✅ **Performance**: Possibilidade de memoização granular
7. ✅ **CSS Organizado**: Estilos co-localizados via CSS Modules
8. ✅ **Type Safety**: Tipos rigorosos em todos os componentes

---

## 📚 Padrões Aplicados

- ✅ **Component Folder Pattern**: Tudo relacionado em uma pasta
- ✅ **Separation of Concerns**: UI, Lógica, Formatação separados
- ✅ **Composition over Inheritance**: Componentes compostos
- ✅ **DRY (Don't Repeat Yourself)**: Helpers reutilizáveis
- ✅ **Single Responsibility**: Cada arquivo tem uma responsabilidade
- ✅ **CSS Modules**: Estilos encapsulados e type-safe
- ✅ **Custom Hooks**: Lógica reutilizável extraída

---

## 🎯 Funcionalidades Cobertas

### **Core Features**

- ✅ Envio de mensagens de texto
- ✅ Upload e exibição de anexos
- ✅ Gravação e envio de áudio
- ✅ Renderização de diferentes tipos de mídia

### **Media Types**

- ✅ Imagens (JPG, PNG, GIF)
- ✅ Vídeos (MP4, MOV)
- ✅ Áudios (MP3, WAV, OGG)
- ✅ Documentos (PDF, DOC, TXT)
- ✅ Mídia criptografada (WhatsApp)

### **UX Features**

- ✅ Estados de loading
- ✅ Tratamento de erros
- ✅ Formatação de timestamps
- ✅ Responsividade mobile
- ✅ Dark mode support

---

**Última Atualização**: 2025-01-02
**Status**: ✅ Estrutura Complexa Implementada













