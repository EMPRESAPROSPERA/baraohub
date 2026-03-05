# Core Auth Module

## Descrição

Módulo core de autenticação que fornece funcionalidades de login, signup, logout e gerenciamento de sessão para toda a aplicação.

## Estrutura

```
src/core/auth/
├── pages/
│   ├── LoginPage.tsx           - Página de login
│   └── AtivacaoParceiroPage.tsx - Página de ativação de parceiros
├── hooks/
│   └── useAuth.ts              - Hook principal de autenticação
├── context/
│   └── AuthContext.tsx         - Context Provider de autenticação
└── types/
    └── index.ts                - Tipos de autenticação
```

## Uso

### AuthProvider

Envolva sua aplicação com o `AuthProvider`:

```typescript
import { AuthProvider } from '@/core/auth';

function App() {
  return (
    <AuthProvider>
      {/* sua aplicação */}
    </AuthProvider>
  );
}
```

### useAuth Hook

Use o hook `useAuth` em qualquer componente:

```typescript
import { useAuth } from '@/core/auth';

function MyComponent() {
  const { user, session, loading, signIn, signOut } = useAuth();

  if (loading) return <div>Carregando...</div>;
  if (!user) return <div>Não autenticado</div>;

  return (
    <div>
      <p>Olá, {user.email}</p>
      <button onClick={signOut}>Sair</button>
    </div>
  );
}
```

### LoginPage

Página de login pronta para uso:

```typescript
import { LoginPage } from '@/core/auth';

// Em suas rotas
<Route path="/login" element={<LoginPage />} />
```

## API

### AuthContext

```typescript
interface AuthContextType {
  user: User | null;                    // Usuário atual
  session: Session | null;              // Sessão atual
  loading: boolean;                     // Estado de carregamento
  signIn: (email, password) => Promise; // Fazer login
  signUp: (email, password, userData?) => Promise; // Registrar
  signOut: () => Promise;               // Fazer logout
}
```

## Fluxos

### Login

1. Usuário preenche email/senha
2. `signIn()` é chamado
3. Supabase autentica
4. Context atualiza com user/session
5. Redirect automático para dashboard

### Ativação de Parceiro

1. Usuário recebe link com token
2. Acessa `/ativacao-parceiro/:token`
3. Sistema valida token
4. Usuário define senha
5. Conta é ativada

## Segurança

- ✅ Autenticação via Supabase Auth
- ✅ Tokens JWT seguros
- ✅ Session management automático
- ✅ Protected routes via ProtectedRoute component
- ✅ Role-based access control

## Compatibilidade

Este módulo mantém re-exports em:

- `src/contexts/AuthContext.tsx` → `@/core/auth/context/AuthContext`
- `src/hooks/useAuth.ts` → `@/core/auth/hooks/useAuth`

Imports antigos continuam funcionando durante a migração.
