# 🎯 Guia de Nomenclatura - Barão Hub

## 📋 Padrões Estabelecidos

### TypeScript/React Components
- **Components**: `PascalCase` - `UserProfileCard`, `PaymentTermsSelect`
- **Interfaces**: `PascalCase + Props/Type` - `UserProfileProps`, `PaymentTermType`
- **Hooks**: `camelCase + use prefix` - `useUserProfile`, `useDashboardData`
- **Services**: `PascalCase + Service` - `AuthService`, `FinancialService`
- **Constants**: `UPPER_SNAKE_CASE` - `USER_ROLES`, `API_ENDPOINTS`

### Files & Folders
- **Components**: `PascalCase.tsx` - `UserProfile.tsx`, `PaymentTerms.tsx`
- **Hooks**: `camelCase.ts` - `useUserProfile.ts`, `useDashboardData.ts`
- **Services**: `kebab-case.ts` - `auth-service.ts`, `financial-service.ts`
- **Utils**: `kebab-case.ts` - `date-utils.ts`, `validation-utils.ts`
- **Folders**: `kebab-case` - `user-profile/`, `payment-terms/`

### Database/API
- **Tables**: `snake_case` - `user_profiles`, `payment_terms`
- **Columns**: `snake_case` - `created_at`, `user_id`, `company_id`
- **RLS Policies**: `sentence case` - `"Users can view their own data"`
- **Functions**: `snake_case` - `get_user_company_id()`, `validate_permissions()`

### Events & Actions
- **Events**: `UPPER_SNAKE_CASE` - `USER_LOGGED_IN`, `PAYMENT_PROCESSED`
- **Action Handlers**: `camelCase + handle prefix` - `handleSubmit`, `handleUserUpdate`
- **Mutations**: `camelCase + action` - `createUser`, `updatePayment`, `deleteRecord`

## ✅ Padrões Já Corretos no Projeto

### Components (Bom)
```typescript
// ✅ Correto
interface UserProfileProps { ... }
const UserProfile = ({ user }: UserProfileProps) => { ... }

// ✅ Correto  
export const PaymentTermsSelect = ({ onSelect }: PaymentTermsSelectProps) => { ... }
```

### Hooks (Bom)
```typescript
// ✅ Correto
export const useUserCompany = () => { ... }
export const useDashboardData = () => { ... }
```

## ⚠️ Padrões que Precisam Ajuste

### 1. Variáveis de Estado (Inconsistente)
```typescript
// ❌ Atual (inconsistente)
const [isOpen, setIsOpen] = useState(false);
const [loading, setLoading] = useState(true);
const [data, setData] = useState(null);

// ✅ Padrão recomendado
const [isDialogOpen, setIsDialogOpen] = useState(false);
const [isLoading, setIsLoading] = useState(true);
const [userData, setUserData] = useState(null);
```

### 2. Event Handlers (Melhorar especificidade)
```typescript
// ❌ Atual (genérico demais)
const handleSubmit = () => { ... }
const handleClick = () => { ... }

// ✅ Padrão recomendado
const handleFormSubmit = () => { ... }
const handleUserSelection = () => { ... }
const handlePaymentProcessing = () => { ... }
```

### 3. Tipos de Dados (Faltam sufixos)
```typescript
// ❌ Atual
interface LeadForm { ... }
interface QuoteForm { ... }

// ✅ Padrão recomendado  
interface LeadFormData { ... }
interface QuoteFormData { ... }
type PaymentStatus = 'pending' | 'completed' | 'failed';
```

## 🎯 Próximas Ações (Fase 3)

1. **Padronizar nomes de estado** (isLoading, isOpen → isDialogOpen)
2. **Melhorar handlers específicos** (handleSubmit → handleFormSubmit)
3. **Adicionar sufixos em tipos** (FormData, Type, Status)
4. **Limpar TODOs e comentários temporários**
5. **Remover console.logs de produção**

## 📝 Convenções de Comentários

```typescript
/**
 * Handles user authentication and profile setup
 * @param credentials - User login credentials
 * @returns Promise with authentication result
 */
export const authenticateUser = async (credentials: LoginCredentials) => {
  // Implementation details...
}
```