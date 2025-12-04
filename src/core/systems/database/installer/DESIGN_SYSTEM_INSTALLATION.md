# Instalação do Sistema de Design Multi-Tenant

**Versão**: 1.0  
**Data**: 04/12/2025  
**Status**: ✅ Pronto para instalação

---

## 📋 Visão Geral

Este documento descreve o processo de instalação do **Sistema de Design Multi-Tenant**, que permite criar e gerenciar temas customizados com suporte completo a múltiplas empresas.

### O que será instalado

- ✅ **6 Tabelas** de banco de dados com suporte multi-tenant
- ✅ **2 Temas padrão** (Sistema e Atendimento Live)
- ✅ **85+ Tokens** de design (cores, espaçamento, tipografia)
- ✅ **5 Presets** (modo claro/escuro, densidade)
- ✅ **RLS Policies** para segurança multi-tenant
- ✅ **Triggers** para atualização automática

---

## 🎯 Pré-Requisitos

Antes de instalar o Sistema de Design, certifique-se de que:

1. ✅ **Hub Multi-Tenancy está instalado** (Migration 007)
   - Requer tabelas: `core_hub_companies`, `core_hub_scope_sets`
2. ✅ **Você tem permissões de superadmin**
3. ✅ **Supabase está configurado** corretamente

### Verificar Pré-Requisitos

Execute no SQL Editor:

```sql
-- Verificar se Hub Multi-Tenancy existe
SELECT EXISTS (
  SELECT FROM pg_tables 
  WHERE tablename = 'core_hub_companies'
) AS hub_installed;
```

Se retornar `false`, instale primeiro a Migration 007 (Hub Multi-Tenancy).

---

## 🚀 Instalação

### Opção 1: Via Instalador Programático (Recomendado)

1. **Acesse o Instalador**
   ```
   http://localhost:8080/database-installer
   ```

2. **Execute as Migrations**
   - Encontre `019 - Design System Multi-Tenant`
   - Clique em **"Executar Migration"**
   - Aguarde confirmação de sucesso ✅

3. **Execute o Seed de Dados**
   - Encontre `020 - Design System - Dados Iniciais`
   - Clique em **"Executar Migration"**
   - Aguarde confirmação de sucesso ✅

4. **Verifique a Instalação**
   - Use a função de **"Verificação"** no instalador
   - Confirme que todas as 6 tabelas estão presentes:
     - `core_hub_design_themes`
     - `core_hub_design_tokens`
     - `core_hub_design_presets`
     - `core_hub_design_components`
     - `core_hub_user_theme_preferences`
     - `core_hub_design_system_settings`

---

### Opção 2: Via SQL Direto

Se preferir instalar manualmente:

#### Passo 1: Criar Tabelas

```bash
psql -d sua_base_de_dados < src/core/systems/database/migrations/20250104000000_create_design_system_tables.sql
```

Ou copie o conteúdo do arquivo e execute no **SQL Editor do Supabase**.

#### Passo 2: Popular Dados Iniciais

```bash
psql -d sua_base_de_dados < src/core/systems/database/migrations/20250104000001_seed_design_system_data.sql
```

Ou copie o conteúdo do arquivo e execute no **SQL Editor do Supabase**.

---

## ✅ Verificação da Instalação

### Via TypeScript/React

Use as funções de verificação no seu código:

```typescript
import { verifyDesignSystemComplete } from '@/core/systems/database/installer/verificationHelpers';

// Verificar instalação
const result = await verifyDesignSystemComplete();

console.log('Sistema de Design instalado:', result.isComplete);
console.log(`${result.tablesOk}/${result.tablesTotal} tabelas OK`);

// Detalhes por tabela
result.details.forEach(table => {
  console.log(`- ${table.table}: ${table.exists ? '✅' : '❌'}`);
  console.log(`  RLS: ${table.hasRLS ? '✅' : '❌'}`);
  console.log(`  Registros: ${table.rowCount}`);
});
```

### Via SQL

Execute no SQL Editor:

```sql
-- Verificar se todas as tabelas existem
SELECT tablename, rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename LIKE 'core_hub_design_%'
ORDER BY tablename;

-- Deve retornar 6 tabelas com rls_enabled = true
```

### Verificação Detalhada

```sql
-- Contar registros em cada tabela
SELECT 
  'core_hub_design_themes' AS table_name,
  COUNT(*) AS total_rows
FROM core_hub_design_themes
UNION ALL
SELECT 
  'core_hub_design_tokens',
  COUNT(*)
FROM core_hub_design_tokens
UNION ALL
SELECT 
  'core_hub_design_presets',
  COUNT(*)
FROM core_hub_design_presets;

-- Deve retornar:
-- - themes: 2 (Sistema Padrão + Atendimento Live)
-- - tokens: ~85 tokens
-- - presets: 5 presets
```

---

## 🎨 Uso Básico

Após a instalação, você pode começar a usar o sistema de temas:

### 1. Carregar Temas Disponíveis

```tsx
import { useAvailableThemes } from '@/core/ui/design-tokens/hooks';

function ThemeSelector() {
  const { themes, systemThemes, companyThemes, isLoading } = useAvailableThemes();

  if (isLoading) return <div>Carregando temas...</div>;

  return (
    <select>
      <optgroup label="Sistema">
        {systemThemes.map(theme => (
          <option key={theme.id} value={theme.id}>
            {theme.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Empresa">
        {companyThemes.map(theme => (
          <option key={theme.id} value={theme.id}>
            {theme.name}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
```

### 2. Aplicar um Tema

```tsx
import { useTheme } from '@/core/ui/design-tokens/hooks';

function ThemeController() {
  const { theme, setMode, setDensity, isLoading } = useTheme();

  return (
    <div>
      <h2>Tema Atual: {theme?.name}</h2>
      
      <button onClick={() => setMode('dark')}>
        Modo Escuro
      </button>
      
      <button onClick={() => setDensity('compact')}>
        Modo Compacto
      </button>
    </div>
  );
}
```

### 3. Usar Cores Semânticas

```tsx
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function ConversationItem({ status }) {
  const { assignedClasses, freeClasses } = useSemanticColor();

  const classes = status === 'assigned' 
    ? assignedClasses.border 
    : freeClasses.border;

  return (
    <div className={classes}>
      Conversa
    </div>
  );
}
```

---

## 🏢 Suporte Multi-Tenant

O sistema foi projetado para suportar múltiplas empresas:

### Temas Globais

Visíveis para **todas as empresas**:

```sql
-- Criar tema global
INSERT INTO core_hub_design_themes (
  name, slug, type, is_global, effective_scope
) VALUES (
  'Tema Corporativo', 
  'corporate', 
  'system', 
  true,  -- GLOBAL
  'global'
);
```

### Temas por Empresa

Visíveis apenas para **uma empresa específica**:

```sql
-- Criar tema para empresa
INSERT INTO core_hub_design_themes (
  name, 
  slug, 
  type, 
  hub_company_id, 
  is_global, 
  effective_scope
) VALUES (
  'Tema Barão das Madeiras',
  'barao-madeiras',
  'company',
  'uuid-da-empresa',  -- ID da empresa
  false,  -- NÃO GLOBAL
  'per_company'
);
```

### Temas por Scope Set

Compartilhados entre **grupos de empresas**:

```sql
-- Criar tema para scope set
INSERT INTO core_hub_design_themes (
  name, 
  slug, 
  type, 
  scope_set_id, 
  is_global, 
  effective_scope
) VALUES (
  'Tema Grupo Barão',
  'grupo-barao',
  'company',
  'uuid-do-scope-set',  -- ID do scope set
  false,
  'hybrid'
);
```

---

## 🔧 Troubleshooting

### Problema: Tabelas não foram criadas

**Solução:**
1. Verifique se o Hub Multi-Tenancy está instalado
2. Verifique permissões do usuário
3. Execute a migration manualmente no SQL Editor

### Problema: RLS Policies não aplicadas

**Solução:**
```sql
-- Verificar RLS
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename LIKE 'core_hub_design_%';

-- Se rowsecurity = false, reaplique:
ALTER TABLE core_hub_design_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_tokens ENABLE ROW LEVEL SECURITY;
-- ... (repita para todas as tabelas)
```

### Problema: Tema não aparece para a empresa

**Solução:**
1. Verifique se `hub_company_id` está correto
2. Verifique se `is_global = true` OU `hub_company_id` corresponde à empresa atual
3. Verifique RLS policies

```sql
-- Listar temas disponíveis para uma empresa
SELECT id, name, is_global, hub_company_id
FROM core_hub_design_themes
WHERE is_global = true 
   OR hub_company_id = 'uuid-da-empresa'
   AND is_active = true;
```

### Problema: CSS Variables não aplicadas

**Solução:**
1. Verifique se `ThemeService.applyThemeToDom()` foi chamado
2. Verifique o console do navegador para erros
3. Inspecione o elemento `<html>` e confirme que os atributos `data-theme-id` e `data-density` estão presentes

```javascript
// No console do navegador
document.documentElement.getAttribute('data-theme-id'); // Deve retornar o ID do tema
document.documentElement.style.getPropertyValue('--color-primary'); // Deve retornar a cor primária
```

---

## 📚 Próximos Passos

1. **Criar Tema Customizado** - Veja `CUSTOMIZABLE_THEMES.md`
2. **Configurar Preferências de Usuário** - Veja `docs/sistema-de-design/README.md`
3. **Usar Design Tokens em Componentes** - Veja exemplos no código

---

## 🔗 Documentação Relacionada

- **[CUSTOMIZABLE_THEMES.md](../../../ui/design-tokens/CUSTOMIZABLE_THEMES.md)** - Guia completo de temas customizáveis
- **[docs/sistema-de-design/README.md](../../../../docs/sistema-de-design/README.md)** - Visão geral do sistema de design
- **[Migration 019](../migrations/20250104000000_create_design_system_tables.sql)** - SQL schema completo
- **[Seed 020](../migrations/20250104000001_seed_design_system_data.sql)** - Dados iniciais

---

## ⚠️ Notas Importantes

- 🔒 **Segurança**: O sistema usa RLS (Row Level Security) para isolar temas por empresa
- 🏢 **Multi-Tenant**: Cada empresa pode ter seus próprios temas, mas também acessa temas globais
- 🎨 **CSS Variables**: Alterações são aplicadas **globalmente** via `:root` do documento
- ♻️ **Herança**: Temas podem herdar de outros temas usando `parent_theme_id`
- 🔄 **Cache**: Use `reloadTheme()` se fizer alterações nos tokens via banco de dados

---

**Instalação Completa! 🎉**

O Sistema de Design Multi-Tenant está pronto para uso. Consulte a documentação acima para aprender a criar e gerenciar temas customizados.
