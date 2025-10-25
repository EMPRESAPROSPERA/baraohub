# 🎨 Style Guide - Design Tokens System

Sistema centralizado de design tokens para UI consistente, moderno e otimizado.

## 📚 Índice

- [Visão Geral](#visão-geral)
- [Typography System](#typography-system)
- [Spacing System](#spacing-system)
- [Modern Gradients](#modern-gradients)
- [Compact Styles](#compact-styles)
- [Quando Usar](#quando-usar)
- [Exemplos](#exemplos)

---

## Visão Geral

O sistema de design tokens fornece:

- ✅ **Consistência visual** em todo o sistema
- ✅ **Reutilização** de estilos e padrões
- ✅ **Manutenção fácil** - alterar em um lugar atualiza tudo
- ✅ **Variants flexíveis** - compact vs default
- ✅ **Retrocompatibilidade** - não quebra código existente

---

## Typography System

### Tamanhos de Texto

**Compact (otimizado para espaço):**

```tsx
import { TYPOGRAPHY } from '@/core/ui/design-tokens';

// Títulos
TYPOGRAPHY.compact.pageTitle      // text-lg
TYPOGRAPHY.compact.sectionTitle   // text-base
TYPOGRAPHY.compact.cardTitle      // text-xs

// Textos
TYPOGRAPHY.compact.body           // text-sm
TYPOGRAPHY.compact.small          // text-xs
TYPOGRAPHY.compact.tiny           // text-[10px]
```

**Default (padrão original):**

```tsx
TYPOGRAPHY.default.pageTitle      // text-2xl
TYPOGRAPHY.default.sectionTitle   // text-xl
TYPOGRAPHY.default.cardTitle      // text-sm
```

### Tamanhos de Ícones

**Compact:**

```tsx
import { ICON_SIZES } from '@/core/ui/design-tokens';

ICON_SIZES.compact.xs    // h-2.5 w-2.5
ICON_SIZES.compact.sm    // h-3 w-3
ICON_SIZES.compact.md    // h-3.5 w-3.5
ICON_SIZES.compact.lg    // h-4 w-4
```

**Default:**

```tsx
ICON_SIZES.default.sm    // h-4 w-4
ICON_SIZES.default.md    // h-5 w-5
ICON_SIZES.default.lg    // h-6 w-6
```

---

## Spacing System

### Padding

**Compact:**

```tsx
import { SPACING } from '@/core/ui/design-tokens';

// Containers
SPACING.compact.padding.page          // p-4
SPACING.compact.padding.header        // px-6 py-4
SPACING.compact.padding.cardHeader    // py-2 px-3 pb-1.5
SPACING.compact.padding.card          // px-2 py-2

// Buttons
SPACING.compact.padding.button        // px-3 py-1.5
SPACING.compact.padding.buttonSm      // px-2 py-1
```

### Margins

**Compact:**

```tsx
SPACING.compact.margin.page       // mx-4 mb-2
SPACING.compact.margin.section    // mb-2
SPACING.compact.margin.header     // mb-2
```

### Gaps

**Compact:**

```tsx
SPACING.compact.gap.xs        // gap-1
SPACING.compact.gap.sm        // gap-1.5
SPACING.compact.gap.md        // gap-2
SPACING.compact.gap.lg        // gap-3
SPACING.compact.gap.xl        // gap-4
```

---

## Modern Gradients

### Background Gradients

```tsx
import { GRADIENTS, GRADIENT_CLASSES } from '@/core/ui/design-tokens';

// Páginas e containers
GRADIENTS.background.page         // bg-gradient-to-br from-slate-50 via-white to-slate-50
GRADIENTS.background.card         // bg-gradient-to-br from-white to-slate-50/50
GRADIENTS.background.header       // bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50

// Classes combinadas
GRADIENT_CLASSES.modernCard       // Card completo com gradiente, sombra e hover
GRADIENT_CLASSES.modernHeader     // Header com gradiente e decoração
GRADIENT_CLASSES.modernButton     // Botão com gradiente azul-roxo
```

### Text Gradients

```tsx
// Títulos com gradiente
GRADIENTS.text.title      // bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent
GRADIENTS.text.success    // bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent
```

### Component Gradients

```tsx
GRADIENTS.component.badge         // bg-gradient-to-r from-blue-50 to-purple-50
GRADIENTS.component.tabActive     // bg-gradient-to-r from-blue-500 to-purple-600
GRADIENTS.component.dragHover     // bg-gradient-to-br from-blue-50/80 to-purple-50/80
```

---

## Compact Styles

Classes CSS combinadas prontas para uso:

### Page Components

```tsx
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

// Container principal
<div className={COMPACT_STYLES.page.container}>
  {/* Header */}
  <div className={COMPACT_STYLES.page.header}>
    <h1 className={COMPACT_STYLES.page.title}>Título</h1>
    <p className={COMPACT_STYLES.page.subtitle}>Subtítulo</p>
  </div>
  
  {/* Content */}
  <div className={COMPACT_STYLES.page.content}>
    Conteúdo
  </div>
</div>
```

### Kanban Components

```tsx
// Header do Kanban
<div className={COMPACT_STYLES.kanban.header}>
  <div className={COMPACT_STYLES.kanban.headerInner}>
    {/* Label */}
    <div className={COMPACT_STYLES.kanban.label}>
      <div className={COMPACT_STYLES.kanban.labelDot} />
      <span className={COMPACT_STYLES.kanban.labelText}>Funil</span>
    </div>
    
    {/* Select */}
    <Select>
      <SelectTrigger className={COMPACT_STYLES.kanban.select}>
        ...
      </SelectTrigger>
    </Select>
    
    {/* Button */}
    <Button className={COMPACT_STYLES.kanban.button}>
      <Icon className={COMPACT_STYLES.kanban.buttonIcon} />
      Selecionar
    </Button>
  </div>
</div>

// Coluna do Kanban
<Card className={COMPACT_STYLES.kanban.columnCard}>
  <CardHeader className={COMPACT_STYLES.kanban.columnHeader}>
    <CardTitle className={COMPACT_STYLES.kanban.columnTitle}>
      Título
    </CardTitle>
    <Badge className={COMPACT_STYLES.kanban.columnBadge}>
      10
    </Badge>
  </CardHeader>
  <CardContent className={COMPACT_STYLES.kanban.columnContent}>
    ...
  </CardContent>
</Card>
```

### Card Components

```tsx
<Card className={COMPACT_STYLES.card.container}>
  <CardHeader className={COMPACT_STYLES.card.header}>
    <CardTitle className={COMPACT_STYLES.card.title}>Título</CardTitle>
    <Badge className={COMPACT_STYLES.card.badge}>NEW</Badge>
  </CardHeader>
  <CardContent className={COMPACT_STYLES.card.content}>
    Conteúdo
  </CardContent>
</Card>
```

---

## Quando Usar

### Use COMPACT quando

- ✅ Kanban boards (maximizar colunas visíveis)
- ✅ Dashboards densos com muitos cards
- ✅ Listas e tabelas com muitos itens
- ✅ Páginas de configuração com muitos campos
- ✅ Interfaces que precisam mostrar mais informação

### Use DEFAULT quando

- ✅ Landing pages
- ✅ Páginas de marketing
- ✅ Formulários simples com poucos campos
- ✅ Páginas com muito whitespace intencional
- ✅ Interfaces focadas em legibilidade máxima

---

## Exemplos

### Exemplo 1: Página Compacta

```tsx
import { CompactPage } from '@/core/page-system';
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

export default function MyPage() {
  return (
    <CompactPage
      header={{
        title: "Configurações",
        subtitle: "Gerencie suas configurações",
        actions: <Button>Salvar</Button>
      }}
    >
      <div className="space-y-4">
        {/* Seu conteúdo */}
      </div>
    </CompactPage>
  );
}
```

### Exemplo 2: StandardPage com variant compact

```tsx
import { StandardPage } from '@/core/page-system';

export default function MyPage() {
  return (
    <StandardPage
      variant="compact"
      header={{
        title: "CRM Settings",
        description: "Gerencie seus funis"
      }}
    >
      {/* Seu conteúdo */}
    </StandardPage>
  );
}
```

### Exemplo 3: Usando Tokens Diretamente

```tsx
import { COMPACT_STYLES, GRADIENTS } from '@/core/ui/design-tokens';

export default function CustomComponent() {
  return (
    <div className={COMPACT_STYLES.page.container}>
      <h1 className={COMPACT_STYLES.page.title}>
        Título com Gradiente
      </h1>
      <Card className={COMPACT_STYLES.card.container}>
        <CardHeader className={COMPACT_STYLES.card.header}>
          <CardTitle className={COMPACT_STYLES.card.title}>
            Card Compacto
          </CardTitle>
        </CardHeader>
      </Card>
    </div>
  );
}
```

### Exemplo 4: Kanban com Preset Compact

```tsx
import { KanbanBoard, KANBAN_COMPACT_CONFIG } from '@/core/kanban';

export default function MyKanban() {
  return (
    <KanbanBoard
      columns={columns}
      items={items}
      config={KANBAN_COMPACT_CONFIG}
      // ... outras props
    />
  );
}
```

---

## Comparação Visual

### Tamanhos de Fonte

| Elemento | Default | Compact | Economia |
|----------|---------|---------|----------|
| Page Title | text-2xl (24px) | text-lg (18px) | ~6px |
| Card Title | text-sm (14px) | text-xs (12px) | ~2px |
| Badge | text-xs (12px) | text-[10px] (10px) | ~2px |
| Body Text | text-base (16px) | text-sm (14px) | ~2px |

### Espaçamentos

| Elemento | Default | Compact | Economia |
|----------|---------|---------|----------|
| Page Padding | p-6 (24px) | p-4 (16px) | 8px |
| Card Header | py-4 px-4 (16px) | py-2 px-3 (8px/12px) | ~8px |
| Gap entre colunas | gap-4 (16px) | gap-3 (12px) | 4px |
| Button Height | h-10 (40px) | h-8 (32px) | 8px |

### Economia Total

Em uma página típica com Kanban:

- **~160px de espaço vertical economizado**
- **Mais 2-3 colunas visíveis** sem scroll
- **Mais 3-5 cards visíveis** por coluna

---

## Migration Guide

### Migração Simples (StandardPage)

**Antes:**

```tsx
<StandardPage variant="data" header={{...}}>
  {children}
</StandardPage>
```

**Depois:**

```tsx
<StandardPage variant="compact" header={{...}}>
  {children}
</StandardPage>
```

### Migração Manual (Custom Page)

**Antes:**

```tsx
<div className="p-6 space-y-6">
  <h1 className="text-2xl font-bold">Título</h1>
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="text-sm">Card</CardTitle>
    </CardHeader>
  </Card>
</div>
```

**Depois (usando tokens):**

```tsx
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

<div className={COMPACT_STYLES.page.container}>
  <h1 className={COMPACT_STYLES.page.title}>Título</h1>
  <Card className={COMPACT_STYLES.card.container}>
    <CardHeader className={COMPACT_STYLES.card.header}>
      <CardTitle className={COMPACT_STYLES.card.title}>Card</CardTitle>
    </CardHeader>
  </Card>
</div>
```

---

## Best Practices

### ✅ DO

- Use `COMPACT_STYLES` para páginas com kanbans
- Use `GRADIENT_CLASSES` para consistência visual
- Combine tokens para criar variantes customizadas
- Teste em diferentes resoluções

### ❌ DON'T

- Não misture valores hardcoded com tokens
- Não crie gradientes customizados sem motivo
- Não ignore os tokens em componentes novos
- Não use compact em páginas de marketing/landing

---

## Suporte

Para dúvidas ou sugestões sobre o design system, consulte:

- `/src/core/page-system/README.md` - Page System
- `/src/core/kanban/README.md` - Kanban System
- Este arquivo - Design Tokens

---

**Última atualização:** Outubro 2025  
**Versão:** 1.0.0
