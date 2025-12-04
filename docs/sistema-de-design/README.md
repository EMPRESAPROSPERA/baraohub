# 🎨 Sistema de Design Unificado e Customizável

**Versão**: 1.0.0  
**Data**: 04/12/2025  
**Status**: ✅ Implementado

---

## 📋 Resumo Executivo

Sistema completo de design customizável que unifica:
- ✅ **Design Tokens** existentes (Tailwind CSS)
- ✅ **CSS Modules** dos módulos (Atendimento Live)
- ✅ **Cores Semânticas** unificadas
- ✅ **Temas** customizáveis por usuário/empresa
- ✅ **Persistência** em banco de dados
- ✅ **Aplicação dinâmica** via CSS Variables

---

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                    APLICAÇÃO REACT                          │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  useTheme()  │  useSemanticColor()  │  Design Tokens│  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↓                                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │           ThemeService (Gerenciamento)                │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↓                                  │
└───────────────────────────┼──────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────┐
│                   BANCO DE DADOS (Supabase)                  │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ design_themes    │  │ design_tokens    │                │
│  │ ├─ Sistema       │  │ ├─ Cores         │                │
│  │ ├─ Empresa       │  │ ├─ Espaçamento   │                │
│  │ ├─ Módulo        │  │ ├─ Tipografia    │                │
│  │ └─ Usuário       │  │ └─ Gradientes    │                │
│  └──────────────────┘  └──────────────────┘                │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ design_presets   │  │ user_theme_      │                │
│  │ ├─ Claro/Escuro  │  │   preferences    │                │
│  │ ├─ Compact       │  │ ├─ Tema Global   │                │
│  │ └─ Acessível     │  │ ├─ Modo          │                │
│  └──────────────────┘  │ └─ Densidade     │                │
│                         └──────────────────┘                │
└─────────────────────────────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────┐
│                       CSS VARIABLES                          │
│                                                              │
│  --color-primary              │  --color-assignment-assigned │
│  --color-success              │  --color-assignment-free     │
│  --spacing-page-compact       │  --font-size-body-compact    │
│  --gradient-button-primary    │  ...                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Estrutura do Banco de Dados

### Tabelas Principais

| Tabela | Descrição | Relacionamentos |
|--------|-----------|-----------------|
| `core_hub_design_themes` | Temas customizáveis (multi-tenant) | herança (self), core_hub_companies, scope_sets, user |
| `core_hub_design_tokens` | Tokens individuais | → core_hub_design_themes |
| `core_hub_design_presets` | Presets (modo/densidade) | standalone |
| `core_hub_design_components` | Estilos de componentes | → core_hub_design_themes |
| `core_hub_user_theme_preferences` | Preferências por usuário | → auth.users, → core_hub_design_themes |
| `core_hub_design_system_settings` | Configurações globais | standalone |

### Fluxo de Herança

```
┌─────────────────────────────────────────────────────────┐
│  Tema Sistema (Padrão)                                  │
│  ├─ Cores base                                          │
│  ├─ Espaçamento padrão                                  │
│  └─ Tipografia base                                     │
└────────────────┬────────────────────────────────────────┘
                  ↓ herda
┌─────────────────────────────────────────────────────────┐
│  Tema Empresa (Barão)                                   │
│  ├─ Override: cor primária (laranja)                    │
│  └─ Herda: resto do sistema                             │
└────────────────┬────────────────────────────────────────┘
                  ↓ herda
┌─────────────────────────────────────────────────────────┐
│  Tema Módulo (Atendimento)                              │
│  ├─ Override: cores de atribuição                       │
│  └─ Herda: resto da empresa/sistema                     │
└────────────────┬────────────────────────────────────────┘
                  ↓ aplica preferências
┌─────────────────────────────────────────────────────────┐
│  Preferências Usuário                                   │
│  ├─ Modo: escuro                                        │
│  ├─ Densidade: compacto                                 │
│  └─ Overrides customizados                              │
└─────────────────────────────────────────────────────────┘
                  ↓ resultado
┌─────────────────────────────────────────────────────────┐
│  TEMA COMPUTADO FINAL                                   │
│  (aplicado ao DOM via CSS Variables)                    │
└─────────────────────────────────────────────────────────┘
```

---

## 🏢 Multi-Tenancy (Suporte a Múltiplas Empresas)

O sistema foi projetado com **multi-tenancy** desde o início, permitindo que cada empresa tenha seus próprios temas customizados enquanto também acessa temas globais do sistema.

### Hierarquia Multi-Tenant

```
┌────────────────────────────────────────────────────────────┐
│  TEMAS GLOBAIS (is_global = true)                          │
│  ├─ Sistema Padrão (type = 'system')                       │
│  │  └─ Visível para TODAS as empresas                      │
│  └─ Módulos Globais (type = 'module', is_global = true)    │
│     └─ Atendimento Live, CRM, etc.                         │
└────────────────────────────────────────────────────────────┘
         ↓ acessados por
┌────────────────────────────────────────────────────────────┐
│  EMPRESA A (Barão das Madeiras)                            │
│  ├─ Tema Empresa A (hub_company_id = A)                    │
│  │  └─ Visível APENAS para Empresa A                       │
│  └─ Temas de Usuários da Empresa A                         │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│  EMPRESA B (Barão dos Móveis)                              │
│  ├─ Tema Empresa B (hub_company_id = B)                    │
│  │  └─ Visível APENAS para Empresa B                       │
│  └─ Temas de Usuários da Empresa B                         │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│  SCOPE SET (Grupo Barão)                                   │
│  ├─ Tema Grupo (scope_set_id = X)                          │
│  │  └─ Compartilhado entre Empresa A + B do grupo          │
│  └─ effective_scope = 'hybrid'                             │
└────────────────────────────────────────────────────────────┘
```

### Campos Multi-Tenant

| Campo | Descrição | Exemplo |
|-------|-----------|---------|
| `hub_company_id` | FK para `core_hub_companies`. Tema pertence a esta empresa. | `'uuid-empresa-barao-madeiras'` |
| `scope_set_id` | FK para `core_hub_scope_sets`. Tema compartilhado entre grupo de empresas. | `'uuid-grupo-barao'` |
| `is_global` | Se `true`, tema visível para **todas** as empresas. | `true` para temas do sistema |
| `effective_scope` | Escopo de aplicação: `'global'`, `'per_company'`, `'per_unit'`, `'hybrid'` | `'per_company'` para temas isolados |

### Exemplos de Temas Multi-Tenant

#### Tema Global (Sistema)
```sql
-- Visível para TODAS as empresas
INSERT INTO core_hub_design_themes (
  name, slug, type, 
  is_global, effective_scope
) VALUES (
  'Sistema Padrão', 
  'system-default', 
  'system',
  true,           -- GLOBAL
  'global'
);
```

#### Tema de Empresa Específica
```sql
-- Visível APENAS para Barão das Madeiras
INSERT INTO core_hub_design_themes (
  name, slug, type, 
  hub_company_id, is_global, effective_scope
) VALUES (
  'Tema Barão das Madeiras',
  'barao-madeiras',
  'company',
  'uuid-empresa-barao',  -- ID da empresa
  false,                 -- NÃO GLOBAL
  'per_company'
);
```

#### Tema de Grupo (Scope Set)
```sql
-- Compartilhado entre empresas do Grupo Barão
INSERT INTO core_hub_design_themes (
  name, slug, type,
  scope_set_id, is_global, effective_scope
) VALUES (
  'Tema Grupo Barão',
  'grupo-barao',
  'company',
  'uuid-scope-set-grupo',  -- ID do scope set
  false,
  'hybrid'                 -- Híbrido: grupo + empresa
);
```

### Integração Automática

Os hooks React integram automaticamente com o sistema de multi-tenancy via `useCompanyScope()`:

```tsx
import { useAvailableThemes, useTheme } from '@/core/ui/design-tokens/hooks';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

function CompanyThemeManager() {
  const { data: companyScopeData } = useCompanyScope();
  const { theme } = useTheme();
  const { themes, companyThemes, globalThemes } = useAvailableThemes();

  // Automático: useAvailableThemes filtra temas por empresa atual
  // - Retorna temas globais (is_global = true)
  // - + temas da empresa (hub_company_id = current)
  // - + temas do scope set da empresa

  console.log('Empresa:', companyScopeData.companyName);
  console.log('Tema ativo:', theme?.name);
  console.log('Temas disponíveis:', themes.length);
  console.log('Temas da empresa:', companyThemes.length);
  console.log('Temas globais:', globalThemes.length);
}
```

### Segurança (RLS Policies)

O sistema usa **Row Level Security (RLS)** do PostgreSQL para garantir isolamento:

- ✅ Temas globais → visíveis para todos
- ✅ Temas de empresa → visíveis apenas para membros da empresa
- ✅ Temas de scope set → visíveis para membros das empresas do grupo
- ✅ Temas de usuário → visíveis apenas para o próprio usuário
- 🔒 Políticas aplicadas automaticamente pelo Supabase

### Trocar de Empresa

Quando o usuário troca de empresa, o tema é recarregado automaticamente:

```tsx
// O hook useTheme reage a mudanças de empresa via useEffect
// Nenhuma ação manual necessária!

function UserSwitch() {
  const { switchCompany } = useCompanyScope();
  const { theme, reloadTheme } = useTheme();

  const handleSwitch = async (newCompanyId) => {
    await switchCompany(newCompanyId);
    // useTheme detecta mudança e recarrega automaticamente
  };
}
```

---

## 🚀 Quick Start

### 1. Aplicar Migrations

**Via Instalador Programático (Recomendado)**:
```
1. Acesse: http://localhost:8080/database-installer
2. Execute migration 019: Design System Multi-Tenant
3. Execute migration 020: Design System - Dados Iniciais
4. Verifique: 6 tabelas core_hub_design_* criadas
```

**Via SQL Direto**:
```bash
psql -d sua_base < src/core/systems/database/migrations/20250104000000_create_design_system_tables.sql
psql -d sua_base < src/core/systems/database/migrations/20250104000001_seed_design_system_data.sql
```

### 2. Usar no Componente

```tsx
import { useTheme, useSemanticColor } from '@/core/ui/design-tokens/hooks';

function MyComponent() {
  const { theme, setMode, setDensity } = useTheme();
  const { assignedClasses, freeClasses } = useSemanticColor();

  return (
    <div>
      <h1>Tema: {theme?.name}</h1>
      
      {/* Usar cores semânticas */}
      <div className={assignedClasses.border}>Atribuído</div>
      <div className={freeClasses.border}>Livre</div>
      
      {/* Controles */}
      <button onClick={() => setMode('dark')}>Modo Escuro</button>
      <button onClick={() => setDensity('compact')}>Compacto</button>
    </div>
  );
}
```

---

## 📚 Documentação Completa

| Documento | Descrição |
|-----------|-----------|
| [CUSTOMIZABLE_THEMES.md](../../src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md) | Guia completo do sistema |
| [STYLE_GUIDE.md](../../src/core/ui/design-tokens/STYLE_GUIDE.md) | Guia de estilo e design tokens |
| [MIGRATION_GUIDE.md](../../src/core/ui/design-tokens/MIGRATION_GUIDE.md) | Como migrar código existente |

---

## 🎨 Cores Semânticas Unificadas

### Status
```typescript
SEMANTIC_COLORS.status.success  // Verde - Sucesso
SEMANTIC_COLORS.status.warning  // Amarelo - Aviso
SEMANTIC_COLORS.status.danger   // Vermelho - Erro
SEMANTIC_COLORS.status.info     // Azul - Informação
```

### Atribuição (Atendimento Live)
```typescript
SEMANTIC_COLORS.assignment.assigned  // Verde - Atribuído
SEMANTIC_COLORS.assignment.free      // Vermelho - Livre/Fila
SEMANTIC_COLORS.assignment.pending   // Amarelo - Pendente
```

### Prioridade
```typescript
SEMANTIC_COLORS.priority.high    // Vermelho - Alta
SEMANTIC_COLORS.priority.medium  // Amarelo - Média
SEMANTIC_COLORS.priority.low     // Azul - Baixa
```

---

## 🔧 API Principal

### ThemeService

```typescript
// Listar temas
const themes = await ThemeService.listThemes({ type: 'system' });

// Obter tema
const theme = await ThemeService.getTheme(id);

// Criar tema
const newTheme = await ThemeService.createTheme({ name, slug, type });

// Computar tema final
const computed = await ThemeService.computeTheme(themeId, preferences);

// Aplicar ao DOM
ThemeService.applyThemeToDom(computed);
```

### Hooks

```typescript
// Hook principal
const { theme, setMode, setDensity, applyTheme } = useTheme();

// Cores semânticas
const { assignedColor, getClasses } = useSemanticColor();

// Listar temas disponíveis
const { themes, systemThemes, companyThemes } = useAvailableThemes();
```

---

## ✨ Benefícios

### Para Desenvolvedores
- ✅ **Fácil de usar** - Hooks simples e intuitivos
- ✅ **Type-safe** - TypeScript completo
- ✅ **Consistente** - Cores e espaçamentos unificados
- ✅ **Testável** - Lógica separada da UI
- ✅ **Documentado** - Guias completos

### Para Usuários
- ✅ **Personalizável** - Criar temas próprios
- ✅ **Multi-tema** - Diferentes temas por empresa
- ✅ **Modo escuro** - Suporte nativo
- ✅ **Acessível** - Presets de acessibilidade
- ✅ **Responsivo** - Diferentes densidades

### Para Empresas
- ✅ **Branding** - Cores da marca
- ✅ **Multi-tenant** - Temas por empresa
- ✅ **Controle** - Gerenciamento centralizado
- ✅ **Escalável** - Suporta muitos temas
- ✅ **Auditável** - Histórico de mudanças

---

## 🎯 Exemplos de Uso

### Exemplo 1: Card com Cor Semântica

```tsx
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function StatusCard({ status }) {
  const { getClasses } = useSemanticColor();
  const classes = getClasses('status', status, 'badge');

  return (
    <div className={`card ${classes}`}>
      Status: {status}
    </div>
  );
}
```

### Exemplo 2: Conversa com Atribuição

```tsx
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function ConversationCard({ isAssigned }) {
  const { assignedClasses, freeClasses } = useSemanticColor();
  const classes = isAssigned ? assignedClasses : freeClasses;

  return (
    <div className={`conversation ${classes.border} ${classes.bg}`}>
      <span className={classes.badge}>
        {isAssigned ? 'Atribuído' : 'Livre'}
      </span>
    </div>
  );
}
```

### Exemplo 3: Seletor de Tema

```tsx
import { useAvailableThemes, useTheme } from '@/core/ui/design-tokens/hooks';

function ThemeSelector() {
  const { themes } = useAvailableThemes();
  const { applyTheme, theme: currentTheme } = useTheme();

  return (
    <select 
      value={currentTheme?.id} 
      onChange={(e) => applyTheme(e.target.value)}
    >
      {themes.map(theme => (
        <option key={theme.id} value={theme.id}>
          {theme.name}
        </option>
      ))}
    </select>
  );
}
```

---

## 📈 Próximos Passos

- [ ] Criar interface visual de gerenciamento de temas
- [ ] Implementar preview ao vivo de temas
- [ ] Adicionar import/export de temas (JSON)
- [ ] Criar editor de cores com palette picker
- [ ] Migrar mais módulos para o sistema unificado
- [ ] Adicionar suporte a animações customizáveis
- [ ] Implementar temas por rota/página

---

## 🤝 Contribuindo

Para adicionar novos tokens ou cores semânticas:

1. Adicionar tokens no banco de dados (via migration ou UI)
2. Atualizar `semantic-colors.ts` se necessário
3. Documentar no `STYLE_GUIDE.md`
4. Testar em modo claro e escuro
5. Criar exemplos de uso

---

**Criado**: 04/12/2025  
**Autor**: Sistema de Design Barão  
**Status**: ✅ Pronto para produção

