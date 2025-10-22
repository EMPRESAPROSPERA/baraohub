# 🏆 Boas Práticas para Módulos

Guia de boas práticas para desenvolvimento de módulos de alta qualidade.

---

## 📂 Organização de Código

### Estrutura de Pastas

```
✅ BOM:
src/modules/meu-modulo/
├── config/           - Configurações
├── components/       - Componentes React
├── hooks/            - Custom hooks
├── services/         - Lógica de negócio
├── types/            - TypeScript types
├── settings/         - Settings components
└── README.md

❌ RUIM:
src/modules/meu-modulo/
├── tudo-junto.tsx    - Não misture tudo
├── utils/            - Use services/ em vez disso
```

### Nomenclatura

```typescript
// ✅ BOM - Consistente e descritivo
useUserPermissions.ts
UserList.tsx
userService.ts

// ❌ RUIM - Inconsistente
getUsers.ts
user-list.tsx
UserServ.ts
```

---

## 🎨 Componentes

### Componentes Funcionais

```typescript
// ✅ BOM - Props tipadas, JSDoc
interface UserCardProps {
  user: User;
  onEdit?: (user: User) => void;
}

/**
 * Card para exibir informações de usuário
 */
export function UserCard({ user, onEdit }: UserCardProps) {
  return <Card>...</Card>;
}

// ❌ RUIM - Sem types, sem doc
export function UserCard(props) {
  return <Card>...</Card>;
}
```

### Separação de Responsabilidades

```typescript
// ✅ BOM - Componente foca em UI
export function UserList() {
  const { users, isLoading } = useUsers();  // Hook cuida dos dados
  
  if (isLoading) return <Loading />;
  
  return users.map(user => <UserCard key={user.id} user={user} />);
}

// ❌ RUIM - Tudo misturado
export function UserList() {
  const [users, setUsers] = useState([]);
  
  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(setUsers);
  }, []);
  
  return users.map(user => <div>{user.name}</div>);
}
```

---

## 🪝 Hooks

### Use React Query

```typescript
// ✅ BOM - React Query para cache e sync
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => UserService.getAll()
  });
}

// ❌ RUIM - useState + useEffect manual
export function useUsers() {
  const [users, setUsers] = useState([]);
  
  useEffect(() => {
    fetchUsers().then(setUsers);
  }, []);
  
  return users;
}
```

### Retorne Objetos Estruturados

```typescript
// ✅ BOM - Objeto com tudo necessário
export function useUsers() {
  const query = useQuery({...});
  const createMutation = useMutation({...});
  
  return {
    users: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    create: createMutation.mutateAsync,
    refetch: query.refetch
  };
}

// ❌ RUIM - Retorno confuso
export function useUsers() {
  return [data, isLoading, create, refetch];  // O que é cada coisa?
}
```

---

## 🔧 Services

### Classes Estáticas

```typescript
// ✅ BOM - Classe organizada
export class UserService {
  static async getAll(): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*');
    
    if (error) throw error;
    return data || [];
  }
  
  static async getById(id: string): Promise<User> {
    // ...
  }
}

// ❌ RUIM - Funções soltas
export async function getUsers() { }
export async function getUserById() { }
```

### Error Handling

```typescript
// ✅ BOM - Error handling adequado
static async create(user: CreateUserData): Promise<User> {
  try {
    const { data, error } = await supabase
      .from('users')
      .insert(user)
      .select()
      .single();
    
    if (error) {
      console.error('[UserService] Erro ao criar:', error);
      throw new Error(`Falha ao criar usuário: ${error.message}`);
    }
    
    return data;
  } catch (error) {
    console.error('[UserService] Erro inesperado:', error);
    throw error;
  }
}

// ❌ RUIM - Sem error handling
static async create(user) {
  const { data } = await supabase.from('users').insert(user);
  return data;
}
```

---

## 📝 TypeScript

### Use Tipos Fortes

```typescript
// ✅ BOM - Types explícitos
interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

export function useUsers(): UseQueryResult<User[]> {
  return useQuery<User[]>({
    queryKey: ['users'],
    queryFn: UserService.getAll
  });
}

// ❌ RUIM - Any everywhere
export function useUsers(): any {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => fetch('/api/users')
  });
}
```

### Exporte Types

```typescript
// src/modules/meu-modulo/types/index.ts

// ✅ Exporte tudo que pode ser usado fora
export interface User { }
export interface UserFormData { }
export type UserRole = 'admin' | 'user';
```

---

## 🎯 Configurações

### Category Consistente

```typescript
// ✅ BOM - Mesmo nome do módulo
{
  id: 'crm-clientes',
  category: 'CRM',  // ← Consistente
  label: 'Clientes'
}

{
  id: 'crm-vendas',
  category: 'CRM',  // ← Agrupa com clientes
  label: 'Vendas'
}

// ❌ RUIM - Categories diferentes
{
  id: 'crm-clientes',
  category: 'CRM',
  label: 'Clientes'
}

{
  id: 'crm-vendas',
  category: 'Sistema de Vendas',  // ← Não agrupa
  label: 'Vendas'
}
```

### Lazy Loading

```typescript
// ✅ BOM - Lazy loading para performance
const MinhasSettings = lazy(() =>
  import('../settings/components/MinhasSettings').then(m => ({
    default: m.MinhasSettings
  }))
);

// ❌ RUIM - Import direto (bundle grande)
import { MinhasSettings } from '../settings/components/MinhasSettings';
```

---

## 🔒 Segurança

### Nunca Exponha Credenciais

```typescript
// ❌ RUIM - Credencial hardcoded
const API_KEY = 'sk_1234567890';

// ✅ BOM - Credencial em settings
const { data: settings } = useSettings('meu-modulo');
const apiKey = settings?.api_key;
```

### Valide Permissões

```typescript
// ✅ BOM - Valida permissões
show: (permissions) => {
  return permissions?.is_admin === true &&
         permissions?.is_active === true;
}

// ❌ RUIM - Sem validação
show: true  // Todos veem!
```

---

## ⚡ Performance

### Use Lazy Loading

```typescript
// ✅ BOM
const HeavyComponent = lazy(() => import('./HeavyComponent'));

// ❌ RUIM
import HeavyComponent from './HeavyComponent';
```

### Memoize Cálculos Pesados

```typescript
// ✅ BOM
const filteredData = useMemo(() => {
  return data.filter(item => item.active);
}, [data]);

// ❌ RUIM
const filteredData = data.filter(item => item.active);  // Recalcula toda render
```

### Use React Query Cache

```typescript
// ✅ BOM - Cache automático
const { data } = useQuery({
  queryKey: ['users'],
  queryFn: UserService.getAll,
  staleTime: 5 * 60 * 1000  // Cache por 5 minutos
});

// ❌ RUIM - Fetch toda vez
const [users, setUsers] = useState([]);
useEffect(() => {
  fetchUsers().then(setUsers);
}, []);
```

---

## 📚 Documentação

### README.md do Módulo

```markdown
# Meu Módulo

## Descrição
Breve descrição do que o módulo faz

## Versão
1.0.0

## Funcionalidades
- Feature 1
- Feature 2

## Configurações Disponíveis
Lista de settings pages

## Como Usar
Exemplos práticos

## Dependências
- React Query
- Supabase
```

### JSDoc em Funções

```typescript
// ✅ BOM - Documentado
/**
 * Busca todos os usuários ativos
 * 
 * @returns Promise com array de usuários
 * @throws Error se falhar na busca
 */
export async function getActiveUsers(): Promise<User[]> {
  // ...
}

// ❌ RUIM - Sem documentação
export async function getActiveUsers() {
  // ...
}
```

---

## ✅ Checklist de Qualidade

### Antes de Fazer Commit

- [ ] Todos arquivos TypeScript compilam sem erros
- [ ] Todos hooks usam React Query
- [ ] Todos services têm error handling
- [ ] Todos componentes têm props tipadas
- [ ] README.md está atualizado
- [ ] Não há imports de outros módulos
- [ ] Configs têm campos obrigatórios
- [ ] Lazy loading está implementado
- [ ] Permissões estão validadas
- [ ] Logs usam debug-control

---

## 🚫 Anti-Padrões

### NÃO faça

```typescript
// ❌ Importar de outros módulos
import { X } from '@/modules/outro-modulo';

// ❌ Modificar código externo
// Não adicione coisas em App.tsx, core, etc

// ❌ Código sem types
function minhaFuncao(data: any): any { }

// ❌ Console.log direto em produção
console.log('sempre loga');

// ❌ Credenciais hardcoded
const KEY = 'abc123';

// ❌ Fetch sem cache
useEffect(() => { fetch('/api'); }, []);
```

---

**Atualizado:** 2025-01-09  
**Versão:** 2.1.0


