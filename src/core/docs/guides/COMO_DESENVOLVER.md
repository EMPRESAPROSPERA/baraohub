# 🔧 Como Desenvolver e Melhorar o Core

> Guia para fazer melhorias, ajustes e manutenção do Core

**Nível**: Avançado  
**Tempo de Leitura**: 30 minutos  
**Pré-requisitos**: Conhecimento do Core

---

## 📋 Índice

1. [Configuração do Ambiente](#configuração-do-ambiente)
2. [Estrutura do Código](#estrutura-do-código)
3. [Fazer Melhorias](#fazer-melhorias)
4. [Corrigir Bugs](#corrigir-bugs)
5. [Refactoring](#refactoring)
6. [Testes](#testes)
7. [Documentação](#documentação)
8. [Boas Práticas](#boas-práticas)

---

## ⚙️ Configuração do Ambiente

### 1. Setup Inicial

```bash
# Clone o projeto
git clone <url>
cd baron-uni-nexus

# Instale dependências
npm install

# Configure variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais

# Inicie dev server
npm run dev
```

### 2. Ferramentas Recomendadas

- **Editor**: VS Code
- **Extensions**:
  - ESLint
  - Prettier
  - TypeScript Importer
  - Tailwind CSS IntelliSense
  - GitLens

### 3. Configurar TypeScript

O Core usa `strict` mode. Certifique-se que seu editor está configurado:

```json
// .vscode/settings.json
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

---

## 🏗️ Estrutura do Código

### Convenções de Nomenclatura

```typescript
// 📁 Pastas: kebab-case
src/core/module-loader/
src/core/ui/design-tokens/

// 📄 Arquivos: PascalCase para componentes, camelCase para utils
ModuleCard.tsx
useAuth.ts
formatters.ts

// 🏷️ Tipos: PascalCase
interface ModuleConfig {}
type UserRole = 'admin' | 'user';

// 🔧 Funções: camelCase
function registerModule() {}
const handleSubmit = () => {};

// 🎨 Componentes: PascalCase
export function ModuleCard() {}
export const Button = () => {};
```

### Estrutura de Arquivos

#### Componente Padrão

```
ComponentName/
├── index.ts              # Re-export
├── ComponentName.tsx     # Componente principal
├── ComponentName.test.tsx # Testes
└── types.ts              # Tipos específicos (se necessário)
```

#### Sistema/Módulo Padrão

```
system-name/
├── index.ts              # Exports públicos
├── README.md             # Documentação
├── components/           # Componentes
├── hooks/                # Hooks
├── services/             # Lógica de negócio
├── types/                # Tipos TypeScript
└── utils/                # Utilitários
```

---

## 🔨 Fazer Melhorias

### Processo de Melhoria

1. **Identificar** a área de melhoria
2. **Criar branch** `feature/nome-da-melhoria`
3. **Implementar** mudanças
4. **Testar** localmente
5. **Documentar** mudanças
6. **Fazer PR** com descrição clara

### Exemplo: Melhorar Performance de Hook

**Antes**:

```typescript
// ❌ Hook lento - re-renderiza toda vez
export function useModules() {
  const [modules, setModules] = useState([]);
  
  useEffect(() => {
    // Busca do servidor toda vez
    fetchModules().then(setModules);
  }, []); // Dependência vazia
  
  return modules;
}
```

**Depois**:

```typescript
// ✅ Hook otimizado - usa cache
import { useQuery } from '@tanstack/react-query';

export function useModules() {
  return useQuery({
    queryKey: ['modules'],
    queryFn: fetchModules,
    staleTime: 5 * 60 * 1000, // Cache 5 minutos
    cacheTime: 10 * 60 * 1000  // Mantém cache 10 min
  });
}
```

### Exemplo: Adicionar Nova Funcionalidade a Componente

**Antes**:

```typescript
// Button.tsx - versão básica
interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
}

export function Button({ children, onClick }: ButtonProps) {
  return <button onClick={onClick}>{children}</button>;
}
```

**Depois**:

```typescript
// Button.tsx - versão melhorada
import { cva, type VariantProps } from 'class-variance-authority';

const buttonVariants = cva(
  'rounded-md font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white hover:bg-primary/90',
        outline: 'border border-input hover:bg-accent',
        ghost: 'hover:bg-accent'
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 px-3',
        lg: 'h-11 px-8'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

interface ButtonProps 
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ 
  children, 
  variant, 
  size, 
  className,
  ...props 
}: ButtonProps) {
  return (
    <button 
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}
```

---

## 🐛 Corrigir Bugs

### Processo de Correção

1. **Reproduzir** o bug
2. **Identificar** a causa raiz
3. **Criar branch** `bugfix/descricao-do-bug`
4. **Corrigir** o problema
5. **Adicionar teste** para evitar regressão
6. **Documentar** a correção
7. **Fazer PR**

### Exemplo: Corrigir Bug de Estado

**Bug Reportado**: "Sidebar não atualiza quando módulo é adicionado"

**Investigação**:

```typescript
// ❌ PROBLEMA: Estado local não sincronizado
export function DynamicSidebar() {
  const [items, setItems] = useState(getMenuItems()); // Estado inicial fixo
  
  return (
    <nav>
      {items.map(item => <MenuItem key={item.id} {...item} />)}
    </nav>
  );
}
```

**Correção**:

```typescript
// ✅ CORREÇÃO: Usar hook reativo
import { useModuleMenu } from '@/core/systems/module-loader';

export function DynamicSidebar() {
  const menuItems = useModuleMenu(); // Hook reativo
  
  return (
    <nav>
      {menuItems.map(item => <MenuItem key={item.id} {...item} />)}
    </nav>
  );
}
```

**Teste Adicionado**:

```typescript
// DynamicSidebar.test.tsx
describe('DynamicSidebar', () => {
  it('deve atualizar quando novo módulo é registrado', () => {
    const { rerender } = render(<DynamicSidebar />);
    
    // Estado inicial
    expect(screen.getAllByRole('menuitem')).toHaveLength(5);
    
    // Registrar novo módulo
    registerModule(newModuleConfig);
    rerender(<DynamicSidebar />);
    
    // Deve ter atualizado
    expect(screen.getAllByRole('menuitem')).toHaveLength(6);
  });
});
```

---

## 🔄 Refactoring

### Quando Refatorar

- ✅ Código duplicado (DRY principle)
- ✅ Funções muito longas (>50 linhas)
- ✅ Componentes muito complexos (>200 linhas)
- ✅ Lógica espalhada em múltiplos lugares
- ✅ Dificuldade de testar

### Exemplo: Extrair Lógica para Hook Customizado

**Antes**:

```typescript
// UserProfile.tsx - lógica misturada
export function UserProfile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    setLoading(true);
    fetchUser()
      .then(setUser)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);
  
  if (loading) return <Loading />;
  if (error) return <Error error={error} />;
  
  return <div>{user.name}</div>;
}
```

**Depois**:

```typescript
// hooks/useUser.ts - lógica extraída
export function useUser() {
  return useQuery({
    queryKey: ['user'],
    queryFn: fetchUser
  });
}

// UserProfile.tsx - componente limpo
export function UserProfile() {
  const { data: user, loading, error } = useUser();
  
  if (loading) return <Loading />;
  if (error) return <Error error={error} />;
  
  return <div>{user.name}</div>;
}
```

### Exemplo: Componentizar Código Repetido

**Antes**:

```typescript
// Código duplicado em várias páginas
<div className="flex items-center justify-between mb-6">
  <div>
    <h1 className="text-2xl font-bold">{title}</h1>
    <p className="text-muted-foreground">{description}</p>
  </div>
  <div className="flex gap-2">
    {actions}
  </div>
</div>
```

**Depois**:

```typescript
// PageHeader.tsx - componente reutilizável
export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="flex gap-2">
        {actions}
      </div>
    </div>
  );
}

// Uso
<PageHeader 
  title="Minha Página"
  description="Descrição"
  actions={<Button>Ação</Button>}
/>
```

---

## 🧪 Testes

### Estrutura de Testes

```typescript
// ComponentName.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  it('deve renderizar corretamente', () => {
    render(<ComponentName />);
    expect(screen.getByText('texto')).toBeInTheDocument();
  });
  
  it('deve chamar callback ao clicar', () => {
    const handleClick = jest.fn();
    render(<ComponentName onClick={handleClick} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });
});
```

### Executar Testes

```bash
# Todos os testes
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage

# Teste específico
npm test -- ComponentName.test.tsx
```

---

## 📝 Documentação

### O Que Documentar

1. **Funções Públicas**

```typescript
/**
 * Registra um novo módulo no sistema
 * 
 * @param config - Configuração do módulo
 * @returns ID do módulo registrado
 * @throws {Error} Se ID já existir
 * 
 * @example
 * ```typescript
 * registerModule({
 *   id: 'meu-modulo',
 *   name: 'Meu Módulo',
 *   path: '/meu-modulo'
 * });
 * ```
 */
export function registerModule(config: ModuleConfig): string {
  // implementação
}
```

2. **Componentes Complexos**

```typescript
/**
 * Componente de instalação de módulos
 * 
 * Fornece interface para verificar e instalar módulos de banco de dados.
 * Suporta verificação de tabelas, índices, triggers e RLS policies.
 * 
 * @example
 * ```tsx
 * <ModuleInstallationPanel
 *   moduleId="crm"
 *   moduleName="CRM"
 *   databaseConfig={crmDatabaseConfig}
 * />
 * ```
 */
export function ModuleInstallationPanel(props: InstallationPanelProps) {
  // implementação
}
```

3. **README.md para Sistemas**

Cada sistema/módulo deve ter um README.md com:

- Visão geral
- Instalação
- Uso básico
- APIs públicas
- Exemplos
- Troubleshooting

---

## ✅ Boas Práticas

### 1. Git Commits

```bash
# ✅ BOM: Commits semânticos
git commit -m "feat(auth): add password reset functionality"
git commit -m "fix(sidebar): update menu when module registered"
git commit -m "docs(readme): add installation guide"
git commit -m "refactor(hooks): extract user logic to custom hook"

# ❌ RUIM: Commits vagos
git commit -m "fix bug"
git commit -m "update"
git commit -m "wip"
```

### 2. Code Review

Ao fazer PR, inclua:

- **Descrição** clara do que foi feito
- **Screenshots** se mudança visual
- **Breaking changes** se aplicável
- **Testes** adicionados
- **Documentação** atualizada

### 3. Performance

```typescript
// ✅ BOM: Lazy load de componentes pesados
const HeavyChart = lazy(() => import('./HeavyChart'));

// ✅ BOM: Memoizar componentes pesados
const MemoizedList = memo(ListComponent);

// ✅ BOM: useMemo para cálculos pesados
const sortedItems = useMemo(
  () => items.sort((a, b) => a.name.localeCompare(b.name)),
  [items]
);

// ❌ RUIM: Recalcular toda renderização
const sortedItems = items.sort(...); // Sort a cada render!
```

### 4. TypeScript

```typescript
// ✅ BOM: Tipos específicos
interface UserData {
  id: string;
  name: string;
  email: string;
}

// ❌ RUIM: any
const data: any = fetchData();

// ✅ BOM: Union types
type Status = 'pending' | 'approved' | 'rejected';

// ❌ RUIM: string genérico
const status: string = 'pending';
```

---

## 🔗 Próximos Passos

- 🛠️ **[Criar Funcionalidades →](./CRIAR_FUNCIONALIDADES.md)** - Adicionar novos recursos
- 🏗️ **[Arquitetura →](../architecture/README.md)** - Entender decisões técnicas
- 🤝 **[Contribuir →](../contributing/README.md)** - Guia de contribuição

---

**Última Atualização**: 06/11/2025  
**Versão do Core**: 1.0.0










