# 🎛️ Sistema de Sidebar - Page System

Sistema reutilizável de sidebar lateral baseado no padrão dos indicadores, integrado ao `@/core/page-system`.

## 🎯 Recursos

✅ **Baseado no Sheet do shadcn/ui** - Usa o componente Sheet como base  
✅ **5 tamanhos diferentes** - sm, md, lg, xl, full  
✅ **2 lados disponíveis** - left, right  
✅ **Header configurável** - Título, descrição, ações  
✅ **Tema escuro padrão** - Segue o padrão visual do sistema  
✅ **3 formas de uso** - Básico, com Container, Controlado  
✅ **Hook de estado** - `useSidebar` para gerenciar estado  
✅ **TypeScript completo** - Tipos bem definidos  

## 📦 Componentes Disponíveis

### `Sidebar` - Componente Base

```tsx
import { Sidebar } from '@/modules/page-system';

<Sidebar
  isOpen={isOpen}
  onClose={handleClose}
  side="right"           // 'left' | 'right'
  size="lg"              // 'sm' | 'md' | 'lg' | 'xl' | 'full'
  title="Título"
  description="Descrição"
  headerActions={<Button>Ação</Button>}
  showHeader={true}
>
  {/* Conteúdo do sidebar */}
</Sidebar>
```

### `SidebarContainer` - Com Trigger

```tsx
import { SidebarContainer } from '@/modules/page-system';

<SidebarContainer
  trigger={({ open, isOpen }) => (
    <Button onClick={open}>
      {isOpen ? 'Aberto' : 'Abrir Sidebar'}
    </Button>
  )}
  title="Configurações"
  description="Gerencie suas configurações"
  onOpen={() => console.log('Aberto')}
  onClose={() => console.log('Fechado')}
>
  {/* Conteúdo */}
</SidebarContainer>
```

### `SimpleSidebar` - Controlado Externamente

```tsx
import { SimpleSidebar } from '@/modules/page-system';

const [open, setOpen] = useState(false);

<SimpleSidebar
  open={open}
  onOpenChange={setOpen}
  title="Dashboard"
  side="left"
  size="xl"
>
  {/* Conteúdo */}
</SimpleSidebar>
```

### `useSidebar` - Hook de Estado

```tsx
import { useSidebar } from '@/modules/page-system';

const { isOpen, open, close, toggle, setOpen } = useSidebar(false);

// Usar com componente Sidebar básico
<Sidebar isOpen={isOpen} onClose={close}>
  {/* Conteúdo */}
</Sidebar>
```

## 🎨 Tamanhos Disponíveis

| Tamanho | Classe CSS | Largura |
|---------|------------|---------|
| `sm` | `w-80 max-w-80` | 320px |
| `md` | `w-96 max-w-96` | 384px |
| `lg` | `w-full max-w-2xl` | 672px |
| `xl` | `w-full max-w-4xl` | 896px |
| `full` | `w-full max-w-none` | 100% |

## 💡 Casos de Uso

### 1. 🔧 Controle de Debug (Atual)

```tsx
// Como está sendo usado no DebugLogControl
<SidebarContainer
  trigger={({ open }) => (
    <button onClick={open} className="fixed bottom-4 right-4">
      <Settings className="h-5 w-5" />
    </button>
  )}
  title="🔍 Controle de Logs"
  description="Configure as categorias de debug"
  side="right"
  size="md"
>
  {/* Controles de debug */}
</SidebarContainer>
```

### 2. 📊 Drill-down de Dados

```tsx
// Para substituir DrawerList dos indicadores
<SidebarContainer
  trigger={({ open }) => (
    <KpiCard onClick={open} title="Vendas" value="R$ 125k" />
  )}
  title="Detalhes de Vendas"
  description="Dados detalhados do período"
  side="right"
  size="xl"
>
  <DataTable data={drillDownData} />
</SidebarContainer>
```

### 3. ⚙️ Configurações

```tsx
<SidebarContainer
  trigger={({ open }) => (
    <Button onClick={open}>
      <Settings className="h-4 w-4 mr-2" />
      Configurações
    </Button>
  )}
  title="⚙️ Configurações"
  side="right"
  size="lg"
  headerActions={<Button size="sm">Salvar</Button>}
>
  <SettingsForm />
</SidebarContainer>
```

### 4. 👤 Perfil de Usuário

```tsx
<SidebarContainer
  trigger={({ open }) => (
    <Avatar onClick={open} />
  )}
  title="👤 Perfil"
  side="right"
  size="md"
>
  <UserProfile />
</SidebarContainer>
```

### 5. 📋 Filtros Avançados

```tsx
<SidebarContainer
  trigger={({ open }) => (
    <Button onClick={open}>
      <Filter className="h-4 w-4 mr-2" />
      Filtros Avançados
    </Button>
  )}
  title="🔍 Filtros"
  side="left"
  size="sm"
>
  <AdvancedFilters />
</SidebarContainer>
```

## 🎨 Customização

### Tema e Cores

O sidebar usa tema escuro por padrão:

- Background: `bg-slate-900`
- Border: `border-slate-700`
- Texto: `text-slate-100` (título), `text-slate-400` (descrição)

### Classes Customizadas

```tsx
<Sidebar
  className="bg-blue-900 border-blue-700"  // Tema azul
  sheetProps={{ 
    // Props adicionais para o SheetContent
    onEscapeKeyDown: (e) => e.preventDefault()
  }}
>
  {/* Conteúdo */}
</Sidebar>
```

### Header Customizado

```tsx
<SidebarContainer
  showHeader={false}  // Remove header padrão
  // Implementar header customizado no children
>
  <div className="border-b border-slate-700 pb-4 mb-6">
    {/* Header customizado */}
  </div>
  {/* Resto do conteúdo */}
</SidebarContainer>
```

## 🔄 Comparação com Sistema Anterior

### ❌ Antes (DebugLogControl com modal fixo)

```tsx
const [isOpen, setIsOpen] = useState(false);

return (
  <div className="fixed bottom-4 right-4">
    <button onClick={() => setIsOpen(!isOpen)}>
      <Settings />
    </button>
    {isOpen && (
      <div className="absolute bottom-16 right-0 w-96">
        {/* Modal fixo com posicionamento manual */}
      </div>
    )}
  </div>
);
```

### ✅ Agora (Sistema reutilizável)

```tsx
<SidebarContainer
  trigger={({ open }) => (
    <button onClick={open}>
      <Settings />
    </button>
  )}
  title="Controle de Logs"
>
  {/* Mesmo conteúdo, mas em sidebar responsivo */}
</SidebarContainer>
```

## 🚀 Próximos Passos

1. **Migrar DrawerList** dos indicadores para usar o novo sistema
2. **Adicionar animações** customizadas
3. **Implementar gestos** de swipe para mobile
4. **Criar variants** de tema (claro, escuro, coloridos)
5. **Adicionar suporte** a múltiplos sidebars simultâneos

## 📋 Exemplos Completos

Ver `src/modules/page-system/examples/ExampleSidebar.tsx` para exemplos funcionais de todos os casos de uso.

Este sistema transforma qualquer conteúdo lateral em uma experiência consistente e reutilizável! 🎉
