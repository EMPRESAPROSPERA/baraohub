# Design Tokens System

Sistema centralizado de tokens de design para UI consistente, moderno e otimizado.

## Estrutura

```
design-tokens/
├── index.ts                  # Exportações centrais
├── typography-system.ts      # Fontes e ícones (compact + default)
├── spacing-system.ts         # Padding, margins, gaps
├── modern-gradients.ts       # Gradientes azul-roxo-verde
├── compact-styles.ts         # Classes CSS combinadas
├── STYLE_GUIDE.md           # Guia completo de uso
├── MIGRATION_GUIDE.md       # Guia de migração
└── README.md                # Este arquivo
```

## Quick Start

```tsx
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

// Página compacta
<div className={COMPACT_STYLES.page.container}>
  <div className={COMPACT_STYLES.page.header}>
    <h1 className={COMPACT_STYLES.page.title}>Título</h1>
    <p className={COMPACT_STYLES.page.subtitle}>Subtítulo</p>
  </div>
  <div className={COMPACT_STYLES.page.content}>
    {/* Conteúdo */}
  </div>
</div>
```

## Documentação

- **STYLE_GUIDE.md** - Guia completo de todos os tokens, quando usar, exemplos
- **MIGRATION_GUIDE.md** - Como migrar páginas existentes, troubleshooting

## Uso com Page System

```tsx
import { CompactPage, StandardPage } from '@/core/page-system';

// Opção 1: CompactPage
<CompactPage header={{ title, subtitle }}>
  <YourContent />
</CompactPage>

// Opção 2: StandardPage variant
<StandardPage variant="compact" header={{ title }}>
  <YourContent />
</StandardPage>
```

## Uso com Kanban

```tsx
import { KanbanBoard, KANBAN_COMPACT_CONFIG } from '@/core/kanban';

<KanbanBoard
  columns={columns}
  items={items}
  config={KANBAN_COMPACT_CONFIG}
/>
```

## Benefícios

- ✅ ~160px de espaço vertical economizado
- ✅ Mais conteúdo visível sem scroll
- ✅ Design moderno e profissional
- ✅ 100% consistente em todo o sistema
- ✅ Fácil manutenção
- ✅ Retrocompatível

## Leia Mais

- [STYLE_GUIDE.md](./STYLE_GUIDE.md) - Documentação completa
- [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) - Guia de migração
