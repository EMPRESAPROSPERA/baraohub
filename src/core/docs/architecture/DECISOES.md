# 📋 Decisões Técnicas (ADRs)

> Architecture Decision Records do Baron Hub Core

**Formato**: [MADR](https://adr.github.io/madr/)  
**Status**: Ativo

---

## Índice de Decisões

1. [Usar React Context para Estado Global](#adr-001)
2. [Supabase como Backend Principal](#adr-002)
3. [TanStack Query para Cache de Dados](#adr-003)
4. [Vite para Bundling](#adr-004)
5. [TypeScript Strict Mode](#adr-005)
6. [Module Auto-Discovery](#adr-006)
7. [Tailwind CSS para Styling](#adr-007)
8. [Sistema de Database Installer](#adr-008)

---

## ADR-001: Usar React Context para Estado Global

**Status**: Aceito  
**Data**: 2024-10  
**Decisor**: Baron Hub Team

### Contexto

Precisamos gerenciar estado global (autenticação, permissões, configurações) de forma eficiente e sem adicionar complexidade.

### Decisão

Usar React Context API para estado global ao invés de Redux, Zustand ou MobX.

### Consequências

**Positivo**:
- ✅ Zero dependências externas
- ✅ API nativa do React
- ✅ Simple e direto
- ✅ Type-safe com TypeScript

**Negativo**:
- ⚠️ Re-renders podem ser menos otimizados
- ⚠️ Não tem DevTools nativos

**Mitigação**:
- Usar `useMemo` para valores de contexto
- Dividir contextos por domínio (Auth, Permissions, etc)
- Usar React Query para dados assíncronos

---

## ADR-002: Supabase como Backend Principal

**Status**: Aceito  
**Data**: 2024-10  
**Decisor**: Baron Hub Team

### Contexto

Precisamos de backend com autenticação, banco de dados e realtime.

### Decisão

Usar Supabase como backend principal ao invés de Firebase, AWS Amplify ou backend customizado.

### Consequências

**Positivo**:
- ✅ PostgreSQL (SQL familiar)
- ✅ Auth built-in
- ✅ Row Level Security
- ✅ Realtime subscriptions
- ✅ Edge Functions
- ✅ Storage

**Negativo**:
- ⚠️ Vendor lock-in
- ⚠️ Custos podem escalar

**Mitigação**:
- Criar camada de abstração (Services)
- Documentar todas as queries SQL
- Usar RLS para segurança

---

## ADR-003: TanStack Query para Cache de Dados

**Status**: Aceito  
**Data**: 2024-10  
**Decisor**: Baron Hub Team

### Contexto

Precisamos cachear dados do servidor, gerenciar loading/error states e sincronizar estado.

### Decisão

Usar @tanstack/react-query (React Query) ao invés de SWR, Apollo Client ou cache manual.

### Consequências

**Positivo**:
- ✅ Cache automático
- ✅ Background refetching
- ✅ Optimistic updates
- ✅ DevTools excelentes
- ✅ TypeScript support

**Negativo**:
- ⚠️ Curva de aprendizado
- ⚠️ Bundle size adicional (~15kb)

**Uso Padrão**:
```typescript
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
    staleTime: 5 * 60 * 1000,
  });
}
```

---

## ADR-004: Vite para Bundling

**Status**: Aceito  
**Data**: 2024-09  
**Decisor**: Baron Hub Team

### Contexto

Precisamos de ferramenta de build rápida e moderna.

### Decisão

Usar Vite ao invés de Create React App, Webpack ou Parcel.

### Consequências

**Positivo**:
- ✅ Hot Module Replacement instantâneo
- ✅ Build otimizado com Rollup
- ✅ import.meta.glob para auto-discovery
- ✅ Tree-shaking automático

**Negativo**:
- ⚠️ Incompatível com IE11
- ⚠️ Algumas libs old podem ter problemas

**Configuração**:
```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/core': path.resolve(__dirname, './src/core'),
    },
  },
});
```

---

## ADR-005: TypeScript Strict Mode

**Status**: Aceito  
**Data**: 2024-09  
**Decisor**: Baron Hub Team

### Contexto

Queremos segurança de tipos máxima e evitar bugs em runtime.

### Decisão

Usar TypeScript em `strict` mode ao invés de tipos frouxos.

### Consequências

**Positivo**:
- ✅ Catch de erros em compile time
- ✅ Intellisense melhor
- ✅ Refactoring mais seguro
- ✅ Documentação automática via tipos

**Negativo**:
- ⚠️ Mais verboso
- ⚠️ Curva de aprendizado

**Configuração**:
```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitAny": true
  }
}
```

---

## ADR-006: Module Auto-Discovery

**Status**: Aceito  
**Data**: 2024-10  
**Decisor**: Baron Hub Team

### Contexto

Queremos que módulos sejam registrados automaticamente sem configuração manual.

### Decisão

Usar `import.meta.glob` do Vite para descobrir módulos automaticamente.

### Consequências

**Positivo**:
- ✅ Zero configuração
- ✅ Adicionar módulo = copiar pasta
- ✅ Convention over configuration

**Negativo**:
- ⚠️ Preso ao Vite
- ⚠️ Convenção estrita de pastas

**Implementação**:
```typescript
const moduleConfigs = import.meta.glob<{ default: ModuleConfig }>(
  '/src/modules/*/config/index.ts',
  { eager: true }
);
```

---

## ADR-007: Tailwind CSS para Styling

**Status**: Aceito  
**Data**: 2024-09  
**Decisor**: Baron Hub Team

### Contexto

Precisamos de sistema de estilos rápido e consistente.

### Decisão

Usar Tailwind CSS ao invés de CSS-in-JS (styled-components, emotion) ou CSS Modules.

### Consequências

**Positivo**:
- ✅ Utility-first approach
- ✅ Build otimizado (PurgeCSS)
- ✅ Design tokens consistentes
- ✅ Dark mode built-in

**Negativo**:
- ⚠️ Classes longas em JSX
- ⚠️ Curva de aprendizado

**Padrão**:
```typescript
// Com class-variance-authority
const buttonVariants = cva(
  'base-classes',
  {
    variants: {
      variant: { default: '...', outline: '...' }
    }
  }
);
```

---

## ADR-008: Sistema de Database Installer

**Status**: Aceito  
**Data**: 2024-11  
**Decisor**: Baron Hub Team

### Contexto

Precisamos de forma automatizada de instalar e verificar schemas de banco de dados.

### Decisão

Criar sistema próprio de instalação com verificação profunda (tabelas, índices, triggers, RLS).

### Consequências

**Positivo**:
- ✅ Verificação automática
- ✅ Cache de resultados (TTL 5 min)
- ✅ Logs detalhados
- ✅ Guias de instalação manual
- ✅ Suporte a submódulos

**Negativo**:
- ⚠️ Complexidade adicional
- ⚠️ Manutenção de migrations

**Componentes**:
- `ModuleInstallationPanel`
- `useModuleInstallation`
- `verificationHelpers`

---

## 📝 Template para Novas Decisões

```markdown
## ADR-XXX: Título da Decisão

**Status**: [Proposto | Aceito | Rejeitado | Deprecated]  
**Data**: YYYY-MM  
**Decisor**: Nome

### Contexto

Descrição do problema ou situação que requer decisão.

### Decisão

O que foi decidido e por quê.

### Alternativas Consideradas

1. Opção A - pros e cons
2. Opção B - pros e cons

### Consequências

**Positivo**:
- ✅ Benefício 1
- ✅ Benefício 2

**Negativo**:
- ⚠️ Trade-off 1
- ⚠️ Trade-off 2

**Mitigação**:
- Como mitigar negativos
```

---

**Última Atualização**: 06/11/2025  
**Versão do Core**: 1.0.0










