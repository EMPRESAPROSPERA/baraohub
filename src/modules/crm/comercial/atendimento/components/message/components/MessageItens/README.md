# 🎨 MessageItens - Renderers de Mídia

## 📁 Estrutura Organizada

```
MessageItens/
├── index.ts                          # Export principal de todos os renderers
│
├── MediaRenderer/                    # 🎯 Renderer principal (orquestrador)
│   ├── index.ts
│   └── MediaRenderer.tsx
│
├── ImageRenderer/                    # 🖼️ Renderer de imagens
│   ├── index.ts
│   ├── ImageRenderer.tsx
│   └── ImageRenderer.module.css
│
├── VideoRenderer/                    # 🎥 Renderer de vídeos
│   ├── index.ts
│   ├── VideoRenderer.tsx
│   └── VideoRenderer.module.css
│
├── AudioRenderer/                    # 🎵 Renderer de áudios
│   ├── index.ts
│   ├── AudioRenderer.tsx
│   └── AudioRenderer.module.css
│
├── DocumentRenderer/                 # 📄 Renderer de documentos
│   ├── index.ts
│   ├── DocumentRenderer.tsx
│   └── DocumentRenderer.module.css
│
├── EncryptedMediaRenderer/           # 🔒 Renderer de mídia criptografada
│   ├── index.ts
│   ├── EncryptedMediaRenderer.tsx
│   └── EncryptedMediaRenderer.module.css
│
└── ImageDebug/                       # 🔍 Debug de imagens (desenvolvimento)
    ├── index.ts
    ├── ImageDebug.tsx
    └── ImageDebug.module.css
```

## 🎯 Responsabilidades

### **MediaRenderer** (Principal)

- **Função**: Orquestra e determina qual renderer usar
- **Lógica**: Detecta tipo de mídia e se é criptografada
- **Exports**: `MediaRenderer`

### **ImageRenderer**

- **Função**: Renderiza imagens com preview, modal e fallbacks
- **Features**: Thumbnail, modal fullscreen, download, WhatsApp CDN fallback
- **CSS**: Estilos para imagem, modal, loading, erro
- **Exports**: `ImageRenderer`

### **VideoRenderer**

- **Função**: Renderiza vídeos com controles e modal
- **Features**: Player HTML5, modal expandido, download
- **CSS**: Estilos para vídeo, controles, modal
- **Exports**: `VideoRenderer`

### **AudioRenderer**

- **Função**: Renderiza áudios com player e modal
- **Features**: Player HTML5, modal expandido, download
- **CSS**: Estilos para áudio, controles, modal
- **Exports**: `AudioRenderer`

### **DocumentRenderer**

- **Função**: Renderiza documentos com preview
- **Features**: Preview de PDF/imagens, modal, download
- **CSS**: Estilos para documento, preview, modal
- **Exports**: `DocumentRenderer`

### **EncryptedMediaRenderer**

- **Função**: Renderiza mídia criptografada do WhatsApp
- **Features**: Descriptografia, fallback, retry automático
- **CSS**: Estilos para estado criptografado, loading, erro
- **Exports**: `EncryptedMediaRenderer`

### **ImageDebug** (Desenvolvimento)

- **Função**: Debug e análise de imagens
- **Features**: Info detalhada, status de carregamento
- **CSS**: Estilos para debug, info, status
- **Exports**: `ImageDebug`

## 🚀 Uso

```typescript
// Importar renderer específico
import { ImageRenderer } from './ImageRenderer';
import { VideoRenderer } from './VideoRenderer';

// Importar todos
import { MediaRenderer, ImageRenderer, VideoRenderer } from './MessageItens';

// Usar renderer principal (recomendado)
<MediaRenderer message={message} />

// Usar renderer específico
<ImageRenderer attachment={attachment} />
```

## 🎨 CSS Modules

Cada renderer tem seu próprio CSS Module com:

- **Estilos específicos** para o tipo de mídia
- **Estados visuais** (loading, erro, sucesso)
- **Responsividade** e dark mode
- **Animações** e transições suaves

## 🔧 Manutenção

- **Modificações**: Alterar apenas o renderer específico
- **Novos tipos**: Adicionar novo renderer + CSS Module
- **Debugging**: Usar ImageDebug para análise
- **Performance**: CSS Modules isolados evitam conflitos

## 📊 Benefícios

✅ **Organização Visual** - Cada renderer em sua pasta  
✅ **CSS Isolado** - Sem conflitos de estilos  
✅ **Manutenção Fácil** - Mudanças localizadas  
✅ **Escalabilidade** - Adicionar novos renderers  
✅ **Debugging** - Componentes específicos  
✅ **Performance** - Imports otimizados













