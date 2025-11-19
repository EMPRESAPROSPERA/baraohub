# Layout Components

Estrutura modular e organizada do sistema de layout da aplicação.

## 📁 Estrutura

```
Layout/
├── ModularLayout.tsx          # Componente principal do layout
├── components/                # Componentes específicos do layout
│   ├── LayoutHeader.tsx       # Header completo
│   ├── CompanySelector.tsx    # Seletor de empresas
│   ├── NotificationBadge.tsx  # Badge de notificações
│   ├── SearchDialog.tsx       # Dialog de busca
│   ├── NotificationsDialog.tsx # Dialog de notificações
│   └── index.ts               # Barrel export
└── README.md                  # Esta documentação
```

## 🎯 Responsabilidades

### ModularLayout.tsx (155 linhas)
- **Responsabilidade**: Estrutura principal do layout
- **Faz**: Orquestra sidebar, header e content
- **Não faz**: Renderização detalhada de UI

### LayoutHeader.tsx (~125 linhas)
- **Responsabilidade**: Header da aplicação
- **Faz**: Brand, company selector, ações do usuário
- **Componentes**: CompanySelector, NotificationBadge, ThemeToggle

### CompanySelector.tsx (~70 linhas)
- **Responsabilidade**: Seleção de empresas
- **Faz**: Renderiza botões de empresas com estilos específicos
- **Props**: companies, currentCompanyId, onCompanyChange

### NotificationBadge.tsx (~15 linhas)
- **Responsabilidade**: Indicador de notificações
- **Faz**: Badge com contador de notificações não lidas
- **Props**: count

### SearchDialog.tsx (~35 linhas)
- **Responsabilidade**: Dialog de busca global
- **Faz**: Input de busca com dicas
- **Props**: open, onOpenChange

### NotificationsDialog.tsx (~150 linhas)
- **Responsabilidade**: Dialog de notificações
- **Faz**: Lista notificações, marca como lida
- **Props**: open, onOpenChange, unreadCount, handlers

## 🔄 Fluxo de Dados

```mermaid
graph TD
    A[ModularLayout] --> B[LayoutHeader]
    A --> C[SearchDialog]
    A --> D[NotificationsDialog]
    B --> E[CompanySelector]
    B --> F[NotificationBadge]
```

## 💡 Benefícios da Refatoração

### Antes
- ❌ 422 linhas em um único arquivo
- ❌ Múltiplas responsabilidades misturadas
- ❌ Difícil de testar individualmente
- ❌ Difícil de reutilizar componentes

### Depois
- ✅ ~155 linhas no arquivo principal
- ✅ Cada componente com uma responsabilidade
- ✅ Fácil de testar (unit tests isolados)
- ✅ Componentes reutilizáveis
- ✅ Manutenção simplificada
- ✅ Código mais legível

## 🚀 Uso

```tsx
import { ModularLayout } from '@/core/ui/Layout';

function App() {
  return (
    <ModularLayout>
      <YourContent />
    </ModularLayout>
  );
}
```

### Customização

```tsx
// Sem sidebar
<ModularLayout useDynamicSidebar={false}>
  <Content />
</ModularLayout>

// Sidebar customizado
<ModularLayout sidebarComponent={<CustomSidebar />}>
  <Content />
</ModularLayout>

// Header customizado
<ModularLayout headerComponent={<CustomHeader />}>
  <Content />
</ModularLayout>
```

## 🧪 Testes

Cada componente pode ser testado isoladamente:

```tsx
// LayoutHeader.test.tsx
describe('LayoutHeader', () => {
  it('should render company selector when user is admin', () => {
    // ...
  });
});

// CompanySelector.test.tsx
describe('CompanySelector', () => {
  it('should call onCompanyChange when clicking a company', () => {
    // ...
  });
});
```

## 📝 Notas

- Todos os componentes seguem o princípio SRP (Single Responsibility Principle)
- Props são bem tipadas com TypeScript
- Componentes são exportados via barrel export (index.ts)
- Lógica de negócio separada da renderização

























