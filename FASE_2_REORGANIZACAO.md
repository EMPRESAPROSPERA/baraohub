# Fase 2 - Organização de Pastas e Módulos

## ✅ Estrutura Implementada

### Antes (src/)
```
src/
├── components/
│   ├── ui/           # 30+ componentes shadcn
│   └── hr/           # 6 componentes HR específicos
├── pages/            # 14 páginas
├── hooks/            # 3 hooks
├── lib/              # utils
├── integrations/     # supabase client
└── assets/           # logos
```

### Depois (Monorepo Structure)
```
packages/
├── ui/               # Design System - Componentes Puros
│   ├── components/   # Todos os componentes shadcn
│   ├── hooks/        # use-mobile, use-toast
│   ├── lib/          # utils de UI
│   └── index.ts      # Barrel exports
├── lib/              # Lógica de Domínio e Serviços
│   ├── types/        # Interfaces e tipos
│   ├── schemas/      # Validações Zod
│   ├── services/     # Camada de dados
│   ├── hooks/        # Hooks de negócio
│   ├── constants/    # Constantes da aplicação
│   └── components/   # Componentes com lógica (HR)
├── db/               # Camada de Banco
│   ├── types/        # Tipos do DB
│   ├── migrations/   # Migrações
│   ├── seeds/        # Seeds
│   └── rls-policies/ # Políticas RLS
└── apps/
    └── web/          # Aplicação React
        ├── pages/    # Páginas da aplicação
        ├── assets/   # Assets estáticos
        └── main.tsx  # Entry point
```

## 🔧 Path Aliases Configurados

```typescript
// vite.config.ts
resolve: {
  alias: {
    "@": path.resolve(__dirname, "./src"),
    "@ui": path.resolve(__dirname, "./packages/ui"),
    "@lib": path.resolve(__dirname, "./packages/lib"),
    "@db": path.resolve(__dirname, "./packages/db"),
    "@web": path.resolve(__dirname, "./apps/web"),
  },
}
```

## 📦 Barrel Files Criados

- `packages/ui/index.ts` - Export de todos os componentes UI
- `packages/lib/index.ts` - Export de tipos, services, hooks
- `packages/lib/types/index.ts` - Todos os tipos organizados
- `packages/lib/services/index.ts` - Serviços centralizados

## 🎯 Separação UI vs Lógica

### UI Pura (packages/ui/)
- Componentes shadcn sem lógica de negócio
- Hooks de interface (use-mobile, use-toast)
- Utils de styling e classe

### Lógica de Negócio (packages/lib/)
- Tipos de domínio (User, Order, Campaign, etc.)
- Serviços de dados (AuthService, HRService, etc.)
- Hooks de negócio (useDashboardData)
- Validações Zod
- Constantes da aplicação

## 📋 Próximos Passos

1. **Fase 3** - Nomenclatura & Consistência
2. **Fase 4** - Qualidade de Código (ESLint, Prettier)
3. **Fase 5** - Segurança & RLS
4. **Fase 6** - Integrações
5. **Fase 7** - Testabilidade
6. **Fase 8** - Documentação

## 🚨 Observações Importantes

- Funcionalidade 100% preservada
- Estrutura preparada para escala
- Separação clara de responsabilidades
- Base sólida para próximas fases