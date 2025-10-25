# 📖 Migration Guide - Design Tokens System

Guia prático para migrar páginas existentes para o sistema de design tokens compactos.

## 🎯 Objetivo

Migrar páginas para layout compacto e otimizado, economizando ~160px de espaço vertical e aumentando a densidade de informação sem perder legibilidade.

---

## 🚀 Quick Start

### Migração Rápida (StandardPage)

Se sua página já usa `StandardPage`:

**ANTES:**

```tsx
<StandardPage
  variant="data"
  header={{
    title: "Minha Página",
    description: "Descrição"
  }}
>
  {children}
</StandardPage>
```

**DEPOIS:**

```tsx
<StandardPage
  variant="compact"  // ← Apenas mude para compact!
  header={{
    title: "Minha Página",
    description: "Descrição"
  }}
>
  {children}
</StandardPage>
```

✅ **Pronto!** A página agora usa layout compacto.

---

## 📋 Migração Detalhada

### Opção 1: Usar CompactPage (Recomendado para páginas novas)

```tsx
import { CompactPage } from '@/core/page-system';
import { Button } from '@/core/ui/library/button';

export default function MyPage() {
  return (
    <CompactPage
      header={{
        title: "Configurações",
        subtitle: "Gerencie suas configurações",
        actions: <Button>Salvar</Button>
      }}
    >
      {/* Seu conteúdo aqui */}
    </CompactPage>
  );
}
```

### Opção 2: Migração Manual (Páginas customizadas)

Se você tem uma estrutura customizada sem `StandardPage`:

**ANTES:**

```tsx
export default function MyPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Título</h1>
        <p className="text-base text-muted-foreground">Descrição</p>
      </div>
      
      <Card>
        <CardHeader className="p-4">
          <CardTitle className="text-sm">Card Title</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          Conteúdo
        </CardContent>
      </Card>
    </div>
  );
}
```

**DEPOIS (com tokens):**

```tsx
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

export default function MyPage() {
  return (
    <div className={COMPACT_STYLES.page.container}>
      {/* Header */}
      <div className={COMPACT_STYLES.page.header}>
        <h1 className={COMPACT_STYLES.page.title}>Título</h1>
        <p className={COMPACT_STYLES.page.subtitle}>Descrição</p>
      </div>
      
      {/* Content */}
      <div className={COMPACT_STYLES.page.content}>
        <Card className={COMPACT_STYLES.card.container}>
          <CardHeader className={COMPACT_STYLES.card.header}>
            <CardTitle className={COMPACT_STYLES.card.title}>Card Title</CardTitle>
          </CardHeader>
          <CardContent className={COMPACT_STYLES.card.content}>
            Conteúdo
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

---

## 🎨 Migração por Componente

### Kanbans

**ANTES:**

```tsx
import { KanbanBoard } from '@/core/kanban';

<KanbanBoard
  columns={columns}
  items={items}
  config={{ height: '600px' }}
/>
```

**DEPOIS:**

```tsx
import { KanbanBoard, KANBAN_COMPACT_CONFIG } from '@/core/kanban';

<KanbanBoard
  columns={columns}
  items={items}
  config={KANBAN_COMPACT_CONFIG}
/>
```

### Cards

**ANTES:**

```tsx
<Card>
  <CardHeader>
    <CardTitle>Título</CardTitle>
  </CardHeader>
  <CardContent>
    Conteúdo
  </CardContent>
</Card>
```

**DEPOIS:**

```tsx
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

<Card className={COMPACT_STYLES.card.container}>
  <CardHeader className={COMPACT_STYLES.card.header}>
    <CardTitle className={COMPACT_STYLES.card.title}>Título</CardTitle>
  </CardHeader>
  <CardContent className={COMPACT_STYLES.card.content}>
    Conteúdo
  </CardContent>
</Card>
```

### Buttons

**ANTES:**

```tsx
<Button>
  <Plus className="h-4 w-4 mr-2" />
  Adicionar
</Button>
```

**DEPOIS:**

```tsx
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

<Button className={COMPACT_STYLES.button.sm}>
  <Plus className={COMPACT_STYLES.button.icon} />
  Adicionar
</Button>
```

---

## ✅ Checklist de Migração

Use esta checklist ao migrar uma página:

- [ ] Importar design tokens: `import { COMPACT_STYLES } from '@/core/ui/design-tokens'`
- [ ] Atualizar container principal: usar `COMPACT_STYLES.page.container`
- [ ] Atualizar header: usar `COMPACT_STYLES.page.header` e `page.title`
- [ ] Atualizar content: usar `COMPACT_STYLES.page.content`
- [ ] Atualizar cards: usar `COMPACT_STYLES.card.*`
- [ ] Atualizar buttons: usar `COMPACT_STYLES.button.*`
- [ ] Atualizar badges: usar `COMPACT_STYLES.kanban.columnBadge` ou `card.badge`
- [ ] Atualizar ícones: usar `ICON_SIZES.compact.*`
- [ ] Testar em diferentes resoluções
- [ ] Fazer HARD REFRESH (Ctrl+Shift+R)
- [ ] Verificar scroll horizontal (para kanbans)
- [ ] Verificar que não há scroll vertical indesejado

---

## 🔍 Troubleshooting

### Página tem scroll vertical

**Problema:** A página tem scroll vertical mesmo com layout compacto.

**Solução:**

```tsx
// Garantir que o container tem altura dinâmica
<div className="h-[calc(100vh-6rem)]"> 
  {/* ou */}
  className={COMPACT_STYLES.page.container}
</div>

// E que o content usa min-h-0
<div className="flex-1 min-h-0">
  {/* conteúdo */}
</div>
```

### Kanban columns não aparecem completas

**Problema:** Colunas do kanban são cortadas.

**Solução:**

```tsx
// 1. Verificar que kanban-scroll.css tem height: 100% !important
// 2. Usar KANBAN_COMPACT_CONFIG
// 3. Container do kanban deve ter h-full

<div className="h-full">
  <KanbanBoard config={KANBAN_COMPACT_CONFIG} />
</div>
```

### Fontes muito pequenas

**Problema:** Texto difícil de ler com fontes compactas.

**Solução:** Use `variant="default"` ou tokens default:

```tsx
import { TYPOGRAPHY } from '@/core/ui/design-tokens';

// Usar default em vez de compact
<h1 className={TYPOGRAPHY.default.pageTitle}>Título</h1>
```

---

## 📊 Comparação: Antes vs Depois

### Espaço Vertical

| Elemento | Before | After | Economia |
|----------|--------|-------|----------|
| Page Header | py-6 (24px) | py-4 (16px) | -8px |
| Card Header | p-4 (16px) | py-2 px-3 (8-12px) | ~-8px |
| Kanban Header | p-6 (24px) | px-3 py-2 (8-12px) | ~-16px |
| Button | h-10 (40px) | h-8 (32px) | -8px |
| Gaps | gap-4 (16px) | gap-3 (12px) | -4px |
| **Total** | - | - | **~160px** |

### Fontes

| Elemento | Before | After | Economia |
|----------|--------|-------|----------|
| Page Title | text-2xl (24px) | text-lg (18px) | ~6px |
| Card Title | text-sm (14px) | text-xs (12px) | ~2px |
| Badge | text-xs (12px) | text-[10px] (10px) | ~2px |

---

## 🎯 Exemplos Práticos Migrados

### Exemplo: Página CRM

**Estrutura Antiga:**

```tsx
<StandardPage
  variant="data"
  header={{ title: "CRM", description: "..." }}
  content={{ padding: false, className: "h-full flex flex-col overflow-hidden" }}
>
  <CRMKanban />
</StandardPage>
```

**Estrutura Nova:**

```tsx
<div className={COMPACT_STYLES.page.container}>
  <div className={COMPACT_STYLES.page.header}>
    <h1 className={COMPACT_STYLES.page.title}>CRM - Múltiplos Funis</h1>
    <p className={COMPACT_STYLES.page.subtitle}>Gerencie seus funis de vendas</p>
  </div>
  <div className={COMPACT_STYLES.page.content}>
    <CRMKanban />
  </div>
</div>
```

**Resultado:**

- ✅ ~160px de espaço economizado
- ✅ Mais colunas visíveis
- ✅ Design moderno consistente
- ✅ Sem scroll de página

---

## 🆘 Precisa de Ajuda?

- Consulte: `/src/core/ui/design-tokens/STYLE_GUIDE.md`
- Veja exemplos: `/src/core/page-system/examples/CompactPageExample.tsx`
- Veja kanbans: `/src/core/kanban/examples/CompactKanbanExample.tsx`

---

**Última atualização:** Outubro 2025  
**Versão:** 1.0.0
