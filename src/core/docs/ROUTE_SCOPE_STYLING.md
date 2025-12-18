# 🎨 Sistema de Estilização por Escopo de Rota

**Data:** 18/12/2025  
**Localização:** `src/core/hooks/useRouteScope.ts`

---

## 📋 Visão Geral

O sistema detecta automaticamente se a rota atual é **global** (sem separação de empresas) ou **por empresa** e aplica cores apropriadas:

- **Rotas Globais**: Cores neutras do sistema (`muted`, `foreground`)
- **Rotas por Empresa**: Cores específicas da empresa (gradientes personalizados)

---

## 🔧 Como Funciona

### 1. Hook `useRouteScope`

O hook `useRouteScope()` verifica o módulo da rota atual e consulta o `MODULE_TENANT_REGISTRY` para determinar se é global:

```typescript
import { useRouteScope } from '@/core/hooks/useRouteScope';

function MyComponent() {
  const { isGlobal, moduleId, defaultScope } = useRouteScope();
  
  // Se isGlobal = true, usar cores neutras
  // Se isGlobal = false, usar cores da empresa
}
```

### 2. Componentes que Usam

#### LayoutHeader
- **Background**: Neutro (`bg-muted/30`) se global, gradiente primário se por empresa
- **Título**: Texto simples se global, gradiente se por empresa

#### CompanySelector
- **Botões selecionados**: Fundo neutro (`bg-muted`) se global, gradiente da empresa se por empresa
- **Botões não selecionados**: Texto neutro se global, cores da empresa se por empresa

---

## 📊 Módulos Globais

Módulos configurados como `defaultScope: 'global'` no `MODULE_TENANT_REGISTRY`:

- `configuracoes` - Configurações do sistema
- `integracoes` - Integrações globais

---

## 🎯 Exemplos de Uso

### Aplicar cor condicional

```tsx
import { useRouteScope } from '@/core/hooks/useRouteScope';

function MyComponent() {
  const { isGlobal } = useRouteScope();
  
  const bgClass = isGlobal
    ? 'bg-muted/30'
    : 'bg-gradient-to-r from-primary/5 to-primary-gradient/5';
    
  return <div className={bgClass}>Conteúdo</div>;
}
```

### Texto condicional

```tsx
const textClass = isGlobal
  ? 'text-foreground'
  : 'bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent';
```

---

## ⚠️ Importante

- O hook usa `useLocation()` do React Router, então funciona apenas dentro de um `Router`
- A detecção é baseada no **primeiro segmento** da URL (`/configuracoes` → `configuracoes`)
- Se o módulo não estiver no `MODULE_TENANT_REGISTRY`, assume-se que **não é global**

---

## 🔄 Manutenção

Ao adicionar novos módulos globais, atualize:

1. `src/modules/_meta/module-tenancy.ts` - Adicionar configuração com `defaultScope: 'global'`
2. Os componentes usarão automaticamente as cores neutras

