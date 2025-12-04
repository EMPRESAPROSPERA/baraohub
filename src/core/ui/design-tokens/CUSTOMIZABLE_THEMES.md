
# 🎨 Sistema de Temas Customizáveis

**Criado**: 04/12/2025  
**Versão**: 1.0.0

Sistema completo de design customizável com suporte a temas, cores semânticas e personalização por usuário/empresa.

---

## 📚 Índice

1. [Visão Geral](#visão-geral)
2. [Arquitetura](#arquitetura)
3. [Instalação](#instalação)
4. [Uso Básico](#uso-básico)
5. [Referência da API](#referência-da-api)
6. [Exemplos](#exemplos)
7. [Customização](#customização)
8. [Migração](#migração)

---

## Visão Geral

O sistema de temas customizáveis permite:

- ✅ **Temas personalizados** por sistema, empresa, módulo ou usuário
- ✅ **Herança de temas** (temas filhos herdam de pais)
- ✅ **Cores semânticas** unificadas (status, atribuição, prioridade)
- ✅ **Presets** (modo claro/escuro, compact/default)
- ✅ **Banco de dados** para armazenamento persistente
- ✅ **Aplicação dinâmica** via CSS Variables
- ✅ **Hooks React** para fácil integração
- ✅ **Multi-tenant** (suporte por empresa)

---

## Arquitetura

### 🗄️ Banco de Dados (Multi-Tenant)

```sql
core_hub_design_themes             -- Temas customizáveis (multi-tenant)
core_hub_design_tokens             -- Tokens individuais (cores, espaçamento, etc.)
core_hub_design_presets            -- Presets pré-configurados
core_hub_design_components         -- Estilos de componentes específicos
core_hub_user_theme_preferences    -- Preferências por usuário
core_hub_design_system_settings    -- Configurações globais
```

### 📦 Estrutura de Código

```
src/core/ui/design-tokens/
├── types.ts                    -- Tipos TypeScript
├── semantic-colors.ts          -- Cores semânticas unificadas
├── services/
│   └── ThemeService.ts         -- Serviço de gerenciamento de temas
├── hooks/
│   ├── useTheme.ts             -- Hook principal
│   ├── useSemanticColor.ts     -- Hook para cores semânticas
│   └── useAvailableThemes.ts   -- Hook para listar temas
└── README.md                   -- Documentação
```

---

## Instalação

### Opção 1: Via Instalador Programático (Recomendado)

1. Acesse `/database-installer`
2. Execute migration **019 - Design System Multi-Tenant**
3. Execute migration **020 - Design System - Dados Iniciais**
4. Verifique status das 6 tabelas

### Opção 2: Via SQL

```bash
# Aplicar schema
psql -d sua_base < migrations/20250104000000_create_design_system_tables.sql

# Aplicar seeds
psql -d sua_base < migrations/20250104000001_seed_design_system_data.sql
```

### Dados Iniciais Criados

- ✅ **2 temas**: Sistema Padrão (global) e Atendimento Live (module)
- ✅ **40+ tokens**: cores, espaçamento, tipografia, gradientes
- ✅ **5 presets**: claro/escuro, compact/default, alto contraste
- ✅ **4 configurações** globais

Veja: [DESIGN_SYSTEM_INSTALLATION.md](../../../systems/database/installer/DESIGN_SYSTEM_INSTALLATION.md)

---

## Uso Básico

### 🎨 Hook Principal: `useTheme`

```tsx
import { useTheme } from '@/core/ui/design-tokens/hooks';

function MyComponent() {
  const { theme, setMode, setDensity, isLoading } = useTheme();

  if (isLoading) return <div>Carregando tema...</div>;

  return (
    <div>
      <h1>Tema Atual: {theme?.name}</h1>
      
      {/* Alterar modo */}
      <button onClick={() => setMode('dark')}>Modo Escuro</button>
      <button onClick={() => setMode('light')}>Modo Claro</button>
      
      {/* Alterar densidade */}
      <button onClick={() => setDensity('compact')}>Compacto</button>
      <button onClick={() => setDensity('default')}>Padrão</button>
    </div>
  );
}
```

### 🎨 Hook de Cores Semânticas: `useSemanticColor`

```tsx
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function ConversationItem({ status, isAssigned }) {
  const { getClasses, assignedClasses, freeClasses } = useSemanticColor();

  const classes = isAssigned ? assignedClasses : freeClasses;

  return (
    <div className={`card ${classes.border} ${classes.bg}`}>
      <span className={classes.badge}>
        {isAssigned ? 'Atribuído' : 'Livre'}
      </span>
    </div>
  );
}
```

### 🎨 Hook para Listar Temas: `useAvailableThemes`

```tsx
import { useAvailableThemes } from '@/core/ui/design-tokens/hooks';
import { useTheme } from '@/core/ui/design-tokens/hooks';

function ThemeSelector() {
  const { themes, systemThemes, companyThemes } = useAvailableThemes();
  const { applyTheme } = useTheme();

  return (
    <select onChange={(e) => applyTheme(e.target.value)}>
      <optgroup label="Sistema">
        {systemThemes.map(theme => (
          <option key={theme.id} value={theme.id}>{theme.name}</option>
        ))}
      </optgroup>
      
      <optgroup label="Empresa">
        {companyThemes.map(theme => (
          <option key={theme.id} value={theme.id}>{theme.name}</option>
        ))}
      </optgroup>
    </select>
  );
}
```

---

## Referência da API

### ThemeService

#### `listThemes(filters?: ThemeQueryFilters): Promise<DesignTheme[]>`
Lista todos os temas ativos.

#### `getTheme(id: string): Promise<DesignTheme | null>`
Obter tema por ID.

#### `getDefaultTheme(): Promise<DesignTheme | null>`
Obter tema padrão do sistema.

#### `createTheme(theme: Partial<DesignTheme>): Promise<DesignTheme | null>`
Criar novo tema.

#### `updateTheme(id: string, updates: Partial<DesignTheme>): Promise<DesignTheme | null>`
Atualizar tema existente.

#### `listTokens(filters: TokenQueryFilters): Promise<DesignToken[]>`
Listar tokens de um tema.

#### `computeTheme(themeId: string, preferences?: Partial<UserThemePreferences>): Promise<ComputedTheme | null>`
Computar tema final com herança e presets aplicados.

#### `applyThemeToDom(theme: ComputedTheme): void`
Aplicar tema ao DOM via CSS Variables.

---

## Exemplos

### Exemplo 1: Criar Tema Customizado

```typescript
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';

// Criar tema para empresa (multi-tenant)
const theme = await ThemeService.createTheme({
  name: 'Tema Barão das Madeiras',
  slug: 'barao-madeiras',
  description: 'Tema personalizado com cores da marca',
  type: 'company',
  hub_company_id: 'uuid-da-empresa', // NOVO: usa core_hub_companies
  parent_theme_id: '00000000-0000-0000-0000-000000000001', // Herdar do Sistema Padrão
  is_global: false, // NOVO: apenas para esta empresa
  effective_scope: 'per_company', // NOVO: escopo por empresa
  is_active: true,
  is_default: false,
  priority: 50,
});

// Adicionar tokens customizados
await ThemeService.createToken({
  theme_id: theme.id,
  category: 'color',
  subcategory: 'brand',
  token_name: 'primary',
  token_value: 'hsl(25 95% 53%)', // Laranja madeira
  css_variable: '--color-primary',
  description: 'Cor primária da marca',
});
```

### Exemplo 2: Usar Cores Semânticas no CSS Module

```tsx
// ConversationItem.module.css
.container {
  border-left-width: 4px;
  border-left-style: solid;
}

.assigned {
  border-left-color: var(--color-assignment-assigned);
  background: var(--color-assignment-assigned-light);
}

.free {
  border-left-color: var(--color-assignment-free);
  background: var(--color-assignment-free-light);
}

// ConversationItem.tsx
import styles from './ConversationItem.module.css';

function ConversationItem({ isAssigned }) {
  return (
    <div className={`${styles.container} ${isAssigned ? styles.assigned : styles.free}`}>
      ...
    </div>
  );
}
```

### Exemplo 3: Migrar Atendimento Live para Temas

```tsx
// ANTES (CSS Module hardcoded)
.statusAssigned {
  border-left: 4px solid hsl(142 76% 36%);
}

// DEPOIS (usando tema)
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function ConversationItem() {
  const { assignedClasses } = useSemanticColor();
  
  return (
    <div className={assignedClasses.border}>
      ...
    </div>
  );
}
```

---

## 🏢 Suporte Multi-Tenant

O sistema foi projetado desde o início para suportar **múltiplas empresas**, permitindo que cada empresa tenha seus próprios temas enquanto também acessa temas globais do sistema.

### Hierarquia de Temas

```
Temas Globais (is_global = true)
├── Sistema (type = 'system')
│   └── Visível para TODAS as empresas
│
├── Módulos (type = 'module', is_global = true)
│   └── Compartilhados entre todas as empresas
│
Temas por Empresa (hub_company_id)
├── Company (type = 'company', hub_company_id = X)
│   └── Visível APENAS para empresa X
│
├── Scope Sets (scope_set_id = Y)
│   └── Compartilhado entre empresas do mesmo grupo
│
Temas por Usuário (user_id)
└── User (type = 'user', user_id = Z)
    └── Visível APENAS para usuário Z
```

### Campos Multi-Tenant

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `hub_company_id` | `UUID` | FK para `core_hub_companies`. Empresa dona do tema. |
| `scope_set_id` | `UUID` | FK para `core_hub_scope_sets`. Grupo de empresas que compartilham o tema. |
| `is_global` | `boolean` | Se `true`, o tema é visível para **todas as empresas**. |
| `effective_scope` | `enum` | `'global'`, `'per_company'`, `'per_unit'`, ou `'hybrid'`. Define o escopo de aplicação. |

### Exemplos Multi-Tenant

#### 1. Criar Tema Global (Todas as Empresas)

```typescript
const globalTheme = await ThemeService.createTheme({
  name: 'Tema Corporativo Universal',
  slug: 'corporate-universal',
  type: 'system',
  is_global: true,           // ✅ VISÍVEL PARA TODAS AS EMPRESAS
  effective_scope: 'global',
  hub_company_id: null,      // Não pertence a nenhuma empresa específica
  is_active: true,
  priority: 100,
});
```

#### 2. Criar Tema para Uma Empresa Específica

```typescript
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

function CreateCompanyTheme() {
  const { data: companyScopeData } = useCompanyScope();
  const hubCompanyId = companyScopeData.companyId;

  const companyTheme = await ThemeService.createTheme({
    name: 'Tema Barão das Madeiras',
    slug: 'barao-madeiras',
    type: 'company',
    hub_company_id: hubCompanyId,  // ✅ APENAS PARA ESTA EMPRESA
    is_global: false,              // Não global
    effective_scope: 'per_company',
    is_active: true,
    priority: 50,
  });
}
```

#### 3. Criar Tema para Grupo de Empresas (Scope Set)

```typescript
const groupTheme = await ThemeService.createTheme({
  name: 'Tema Grupo Barão',
  slug: 'grupo-barao',
  type: 'company',
  scope_set_id: 'uuid-do-scope-set',  // ✅ COMPARTILHADO NO GRUPO
  is_global: false,
  effective_scope: 'hybrid',           // Híbrido: grupo + empresa
  is_active: true,
  priority: 60,
});
```

#### 4. Listar Temas Disponíveis para Empresa Atual

```typescript
import { useAvailableThemes } from '@/core/ui/design-tokens/hooks';

function ThemeList() {
  const {
    themes,          // TODOS os temas (globais + empresa)
    systemThemes,    // Apenas temas do sistema (globais)
    companyThemes,   // Apenas temas da empresa atual
    globalThemes,    // Todos os temas globais
    isLoading,
  } = useAvailableThemes();

  // Hooks usam useCompanyScope() internamente para filtrar automaticamente
}
```

### RLS (Row Level Security)

O sistema usa **RLS Policies** do PostgreSQL para garantir segurança multi-tenant:

```sql
-- Temas globais visíveis para todos
CREATE POLICY "Temas globais são visíveis para todos"
  ON core_hub_design_themes FOR SELECT
  USING (is_active = true AND is_global = true);

-- Temas da empresa visíveis apenas para membros
CREATE POLICY "Temas da empresa visíveis para membros"
  ON core_hub_design_themes FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_profiles 
      WHERE user_id = auth.uid()
    )
  );

-- Temas por scope set visíveis para membros do grupo
CREATE POLICY "Temas por scope set visíveis para membros"
  ON core_hub_design_themes FOR SELECT
  USING (
    scope_set_id IN (
      SELECT scope_set_id FROM core_hub_scope_set_members
      WHERE company_id IN (
        SELECT company_id FROM core_profiles WHERE user_id = auth.uid()
      )
    )
  );
```

### Hooks Integrados com Multi-Tenancy

Os hooks já integram automaticamente com o sistema multi-tenant via `useCompanyScope()`:

```tsx
import { useTheme, useAvailableThemes } from '@/core/ui/design-tokens/hooks';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

function MyThemeComponent() {
  const { data: companyScopeData } = useCompanyScope();
  const { theme } = useTheme(); // Carrega tema da empresa automaticamente
  const { companyThemes } = useAvailableThemes(); // Filtra por empresa

  console.log('Empresa atual:', companyScopeData.companyId);
  console.log('Tema ativo:', theme?.name);
  console.log('Temas da empresa:', companyThemes.length);
}
```

### Trocar de Empresa

Quando o usuário troca de empresa, o tema é recarregado automaticamente:

```tsx
// useTheme já reage a mudanças de empresa via useEffect
useEffect(() => {
  if (hubCompanyId && currentThemeId) {
    console.log('[useTheme] Empresa mudou, recarregando tema...');
    reloadTheme();
  }
}, [hubCompanyId]);
```

---

## Customização

### Criar Tema para Módulo

```typescript
const atendimentoTheme = await ThemeService.createTheme({
  name: 'Atendimento Live',
  slug: 'atendimento-live',
  type: 'module',
  module_id: 'atendimento',
  parent_theme_id: 'tema-sistema-padrao-uuid',
  is_global: true, // Disponível para todos os módulos de atendimento
  effective_scope: 'global',
});

// Adicionar cores específicas
await ThemeService.createToken({
  theme_id: atendimentoTheme.id,
  category: 'color',
  subcategory: 'assignment',
  token_name: 'assigned',
  token_value: 'hsl(142 76% 36%)',
  css_variable: '--color-assignment-assigned',
});
```

### Criar Preset Customizado

```sql
INSERT INTO core_hub_design_presets (name, slug, description, preset_type, config, is_system)
VALUES (
  'Modo Cinza',
  'gray-mode',
  'Tema neutro em escala de cinza',
  'mode',
  '{"background": "hsl(0 0% 95%)", "foreground": "hsl(0 0% 10%)"}'::jsonb,
  false
);
```

---

## Migração

### Migrar CSS Modules para Temas

1. **Identificar cores hardcoded**
2. **Criar tokens correspondentes no banco**
3. **Usar hooks para acessar as cores**
4. **Testar em modo claro e escuro**

### Exemplo de Migração

**Antes:**
```css
/* ConversationItem.module.css */
.statusAssigned {
  border-left-color: hsl(142 76% 36%);
  background: hsl(142 76% 36% / 0.1);
}
```

**Depois:**
```tsx
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function ConversationItem() {
  const { assignedColor, assignedClasses } = useSemanticColor();
  
  return (
    <div className={assignedClasses.border}>
      ...
    </div>
  );
}
```

---

## 🎯 Próximos Passos

1. ✅ Criar interface de gerenciamento de temas
2. ✅ Implementar preview de temas
3. ✅ Adicionar import/export de temas
4. ✅ Criar editor visual de cores
5. ✅ Migrar mais módulos para o sistema unificado

---

## 📖 Documentação Adicional

- [STYLE_GUIDE.md](./STYLE_GUIDE.md) - Guia de estilo completo
- [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) - Guia de migração
- [README.md](./README.md) - Visão geral dos design tokens

---

**Atualizado**: 04/12/2025  
**Status**: ✅ Sistema completo e funcional

