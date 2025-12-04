# 🎨 Instalação do Sistema de Design Multi-Tenant

**Versão**: 1.0.0  
**Data**: 04/12/2025  
**Status**: ✅ Pronto para instalação

---

## 📋 Visão Geral

Este guia explica como instalar o Sistema de Design Customizável no banco de dados.

### O que será instalado

- ✅ **6 tabelas** (core_hub_design_*)
- ✅ **2 temas padrão** (Sistema e Atendimento Live)
- ✅ **40+ tokens** (cores, espaçamento, tipografia)
- ✅ **5 presets** (claro/escuro, compact/default, acessibilidade)
- ✅ **4 configurações** globais
- ✅ **RLS policies** completas
- ✅ **Triggers** de auditoria

---

## 🚀 Opção 1: Via Instalador Programático (Recomendado)

### Passo a Passo

#### 1. Acessar o Instalador

```
http://localhost:8080/database-installer
```

Ou navegue para a página de Configurações → Instalador de Banco de Dados

#### 2. Verificar Dependências

Antes de instalar o Design System, garanta que estas migrations estão instaladas:

- ✅ **001** - Core Schema (core_profiles, core_settings)
- ✅ **007** - Hub Multi-Tenancy (core_hub_companies, core_hub_scope_sets)

#### 3. Executar Migration 019

```
[X] 019 - Design System Multi-Tenant
    Sistema completo de temas e design tokens customizáveis
```

Clique em **"Executar"** e aguarde a conclusão.

#### 4. Executar Migration 020 (Seeds)

```
[X] 020 - Design System - Dados Iniciais
    Popula temas padrão, tokens e presets
```

Clique em **"Executar"** para popular dados iniciais.

#### 5. Verificar Instalação

Na seção de verificação, confirme:

```
✅ core_hub_design_themes (2 registros)
✅ core_hub_design_tokens (40+ registros)
✅ core_hub_design_presets (5 registros)
✅ core_hub_design_components (0 registros)
✅ core_hub_user_theme_preferences (0 registros)
✅ core_hub_design_system_settings (4 registros)
```

---

## 🗄️ Opção 2: Via SQL Direto

### Pré-requisitos

```bash
# Ter Supabase CLI instalado
npm install -g supabase

# Ou usar psql diretamente
```

### Executar Migrations

```bash
# Migration 019: Schema
psql -d sua_base < src/core/systems/database/migrations/20250104000000_create_design_system_tables.sql

# Migration 020: Seeds
psql -d sua_base < src/core/systems/database/migrations/20250104000001_seed_design_system_data.sql
```

### Via Supabase CLI

```bash
cd seu-projeto

# Executar migrations
supabase db push

# Ou aplicar manualmente
supabase db execute --file src/core/systems/database/migrations/20250104000000_create_design_system_tables.sql
supabase db execute --file src/core/systems/database/migrations/20250104000001_seed_design_system_data.sql
```

---

## ✅ Verificação Pós-Instalação

### Verificar Tabelas Criadas

```sql
-- Listar tabelas do design system
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_name LIKE 'core_hub_design_%'
ORDER BY table_name;

-- Resultado esperado: 6 tabelas
```

### Verificar Dados Populados

```sql
-- Temas
SELECT id, name, slug, type, is_global
FROM core_hub_design_themes;

-- Deve retornar:
-- 1. Sistema Padrão (global)
-- 2. Atendimento Live (global, module)

-- Tokens
SELECT COUNT(*), category
FROM core_hub_design_tokens
GROUP BY category;

-- Deve ter tokens de: color, spacing, typography, gradient

-- Presets
SELECT name, slug, preset_type
FROM core_hub_design_presets;

-- Deve ter: light-mode, dark-mode, compact-density, etc.
```

### Verificar RLS

```sql
-- Verificar que RLS está ativado
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename LIKE 'core_hub_design_%';

-- Todas devem ter rowsecurity = true
```

---

## 🔧 Troubleshooting

### Erro: "Tabela core_hub_companies não existe"

**Causa**: Migration 007 (Hub Multi-Tenancy) não foi executada.

**Solução**:
```bash
# Executar migration 007 primeiro
# Via instalador programático ou SQL direto
```

### Erro: "Permissão negada"

**Causa**: Usuário não tem permissões de admin.

**Solução**:
```sql
-- Verificar role do usuário
SELECT role FROM core_profiles WHERE user_id = auth.uid();

-- Se não é admin, executar como superadmin via SQL direto
```

### Erro: "Função update_core_hub_design_timestamp já existe"

**Causa**: Migration foi executada parcialmente.

**Solução**:
```sql
-- Dropar função e reexecutar
DROP FUNCTION IF EXISTS update_core_hub_design_timestamp() CASCADE;

-- Reexecutar migration
```

---

## 📊 Estrutura Criada

```
core_hub_design_themes
├─ Sistema Padrão (global)
│  └─ Tokens: cores, espaçamento, tipografia, gradientes
│
└─ Atendimento Live (global, module)
   └─ Tokens: cores de atribuição (assigned, free, pending)

core_hub_design_presets
├─ Modo Claro
├─ Modo Escuro
├─ Modo Compacto
├─ Modo Padrão
└─ Alto Contraste

core_hub_design_system_settings
├─ enable_custom_themes
├─ enable_dark_mode
├─ default_density
└─ animation_speed
```

---

## 🎯 Próximos Passos Após Instalação

### 1. Usar no Código

```tsx
import { useTheme, useSemanticColor } from '@/core/ui/design-tokens/hooks';

function MyComponent() {
  const { theme, setMode, setDensity } = useTheme();
  const { assignedClasses } = useSemanticColor();
  
  return <div className={assignedClasses.border}>...</div>;
}
```

### 2. Criar Tema Customizado (Admin)

```typescript
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';

const theme = await ThemeService.createTheme({
  name: 'Tema Barão',
  slug: 'barao-theme',
  type: 'company',
  hub_company_id: 'uuid-da-empresa',
  is_global: false,
});
```

### 3. Customizar Cores

```typescript
await ThemeService.createToken({
  theme_id: theme.id,
  category: 'color',
  subcategory: 'brand',
  token_name: 'primary',
  token_value: 'hsl(25 95% 53%)', // Laranja madeira
  css_variable: '--color-primary',
});
```

---

## 📚 Documentação Adicional

- [CUSTOMIZABLE_THEMES.md](../../../ui/design-tokens/CUSTOMIZABLE_THEMES.md) - Guia completo
- [STYLE_GUIDE.md](../../../ui/design-tokens/STYLE_GUIDE.md) - Guia de estilo
- [README.md](../../../ui/design-tokens/README.md) - Visão geral

---

## ⚠️ Notas Importantes

1. **Dependências**: Requer migrations 001 e 007 instaladas
2. **Multi-Tenant**: Temas globais são visíveis para todas empresas
3. **Herança**: Temas filhos herdam tokens dos pais
4. **RLS**: Políticas garantem isolamento por empresa
5. **Global**: CSS Variables aplicadas ao `:root` afetam todo o site

---

**Criado**: 04/12/2025  
**Atualizado**: 04/12/2025  
**Status**: ✅ Documentação completa

