# 🎨 Sistema de Páginas Padronizado (Page System)

Este módulo fornece componentes padronizados para criar páginas com diferentes layouts e navegações, incluindo um sistema de abas hierárquico com design moderno.

## 🎯 Compact Variant - NOVO

O Page System agora suporta **variant="compact"** para páginas otimizadas:

```tsx
import { StandardPage, CompactPage } from '@/core/page-system';

// Opção 1: Usar StandardPage com variant
<StandardPage 
  variant="compact"
  header={{
    title: "CRM Settings",
    subtitle: "Gerencie seus funis"
  }}
>
  <YourContent />
</StandardPage>

// Opção 2: Usar CompactPage diretamente
<CompactPage
  header={{
    title: "CRM Settings",
    subtitle: "Gerencie seus funis",
    actions: <Button>Salvar</Button>
  }}
>
  <YourContent />
</CompactPage>
```

### Benefícios do Compact

- ✅ Fontes menores (~30% menor)
- ✅ Espaçamentos reduzidos (~160px economizados)
- ✅ Mais conteúdo visível sem scroll
- ✅ Design moderno com gradientes
- ✅ Ideal para Kanbans, Dashboards densos, Configurações

### Consulte

- `/src/core/ui/design-tokens/STYLE_GUIDE.md` - Guia completo de tokens
- Exemplos de uso abaixo

## ✨ Recursos de Design

### 🎯 Headers Elegantes

- **Gradientes sutis** com cores azul e roxo
- **Indicadores visuais** laterais coloridos
- **Ícones decorativos** com sombras
- **Tipografia gradiente** para títulos
- **Separadores visuais** entre título e ações

### 🔘 Botões de Ação Padronizados

- **Múltiplas variantes**: primary, secondary, success, warning, danger
- **Tamanhos responsivos**: sm, md, lg
- **Estados de loading** com spinners animados
- **Efeitos hover** com escala e sombras
- **Gradientes coloridos** para cada variante

### 📱 Navegação de Abas Moderna

- **Abas principais** com design elevado e gradientes
- **Sub-abas** com indicadores visuais ativos
- **Animações suaves** de transição e rotação
- **Estados visuais** claros para abas ativas/inativas
- **Responsividade** completa para diferentes tamanhos de tela

### 🦶 Footers Informativos

- **Gradientes sutis** de fundo
- **Indicadores visuais** com animações
- **Layout flexível** para informações e ações
- **Suporte a sticky** para footers fixos

## 🚀 Como Usar

### 1. Header Padrão com Ações

```tsx
import { TabHeaderComponent, TabActionButton } from '@/modules/page-system';

const MyTabHeader = () => (
  <TabHeaderComponent
    title="Configurações Avançadas"
    subtitle="Gerencie todas as configurações do sistema"
    actions={
      <div className="flex gap-3">
        <TabActionButton
          label="Salvar"
          onClick={() => console.log('Salvando...')}
          variant="success"
          icon={<Save className="h-4 w-4" />}
        />
        <TabActionButton
          label="Cancelar"
          onClick={() => console.log('Cancelando...')}
          variant="secondary"
          icon={<X className="h-4 w-4" />}
        />
      </div>
    }
  />
);
```

### 2. Botões de Ação com Estados

```tsx
<TabActionButton
  label="Processar Dados"
  onClick={handleProcess}
  variant="primary"
  size="lg"
  icon={<Zap className="h-5 w-5" />}
  loading={isProcessing}
  disabled={!canProcess}
/>
```

### 3. Sistema de Abas Completo

```tsx
import { TabPageSystem, createStructuredTab } from '@/modules/page-system';

const tabSections = [
  createStructuredTab('whatsapp', 'WhatsApp', {
    icon: <MessageCircle className="h-4 w-4" />,
    header: {
      title: 'Integração WhatsApp',
      subtitle: 'Configure suas instâncias do WhatsApp Business API',
      actions: (
        <div className="flex gap-2">
          <TabActionButton
            label="Nova Instância"
            onClick={handleNewInstance}
            variant="success"
            icon={<Plus className="h-4 w-4" />}
          />
          <TabActionButton
            label="Atualizar"
            onClick={handleRefresh}
            variant="primary"
            icon={<RefreshCw className="h-4 w-4" />}
          />
        </div>
      )
    },
    content: {
      children: <WhatsAppIntegrationConfig />,
      padding: 'lg'
    }
  })
];

export const MyPage = () => (
  <TabPageSystem
    sections={tabSections}
    defaultSelected="whatsapp"
    variant="tabs"
  />
);
```

## 🎨 Variantes de Botões

| Variante | Cores | Uso Recomendado |
|----------|-------|------------------|
| `primary` | Azul | Ações principais |
| `secondary` | Cinza | Ações secundárias |
| `success` | Verde | Confirmações, salvamentos |
| `warning` | Amarelo | Avisos, edições |
| `danger` | Vermelho | Exclusões, ações críticas |

## 📱 Tamanhos de Botões

| Tamanho | Padding | Texto | Uso Recomendado |
|---------|---------|--------|------------------|
| `sm` | px-3 py-1.5 | text-sm | Ações compactas |
| `md` | px-4 py-2 | text-base | Uso padrão |
| `lg` | px-6 py-3 | text-lg | Ações principais |

## 🔧 Personalização

### Cores Customizadas

```tsx
<TabActionButton
  label="Ação Customizada"
  onClick={handleAction}
  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
/>
```

### Headers Customizados

```tsx
<TabHeaderComponent
  title="Título Customizado"
  className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200"
/>
```

## 🎭 Animações e Transições

- **Hover**: Escala suave (scale-105)
- **Active**: Escala menor (scale-95)
- **Loading**: Spinner rotativo
- **Ícones**: Rotação para abas com sub-abas
- **Transições**: 200ms para todas as mudanças

## 🌙 Suporte Dark Mode

Todos os componentes incluem suporte completo ao modo escuro com:

- Gradientes adaptados
- Cores de texto otimizadas
- Sombras e bordas ajustadas
- Contraste adequado

## 📱 Responsividade

- **Mobile**: Layout compacto com espaçamentos reduzidos
- **Tablet**: Navegação otimizada para toque
- **Desktop**: Layout completo com todos os efeitos visuais

## 🔄 Compatibilidade

- ✅ React 18+
- ✅ TypeScript 5+
- ✅ Tailwind CSS 3+
- ✅ Lucide React (ícones)
- ✅ Framer Motion (opcional para animações avançadas)
