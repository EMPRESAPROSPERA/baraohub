# 🚀 Guia Rápido - Sistema de Design

**Status**: ✅ Instalado e Operacional  
**Última atualização**: 04/12/2025

---

## 📦 Instalação

✅ **JÁ INSTALADO VIA MCP!**

Nada a fazer - o sistema está pronto para uso.

---

## 🎯 Uso Rápido

### 1. Usar Tema Ativo

```typescript
import { useTheme } from '@/core/ui/design-tokens/hooks';

function MeuComponente() {
  const { theme, setMode } = useTheme();
  
  return (
    <div>
      <p>Tema: {theme?.name}</p>
      <button onClick={() => setMode('dark')}>
        Modo Escuro
      </button>
    </div>
  );
}
```

### 2. Usar Cores Semânticas

```typescript
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function ConversationItem({ status }) {
  const { assignedClasses, freeClasses } = useSemanticColor();
  
  const classes = status === 'assigned' ? assignedClasses : freeClasses;
  
  return (
    <div className={classes.border}>
      <span className={classes.badge}>{status}</span>
    </div>
  );
}
```

### 3. Listar Temas Disponíveis

```typescript
import { useAvailableThemes } from '@/core/ui/design-tokens/hooks';

function ThemeSelector() {
  const { systemThemes, companyThemes } = useAvailableThemes();
  
  return (
    <div>
      {systemThemes?.map(t => <div key={t.id}>{t.name}</div>)}
      {companyThemes?.map(t => <div key={t.id}>{t.name}</div>)}
    </div>
  );
}
```

---

## 🎨 Cores Disponíveis

### Atendimento Live

```typescript
const { 
  assignedColor,  // 🟢 hsl(142 76% 36%) - Verde
  freeColor,      // 🔴 hsl(0 84% 60%) - Vermelho
  pendingColor,   // 🟡 hsl(45 93% 47%) - Amarelo
} = useSemanticColor();
```

### Sistema Geral

```typescript
const { 
  successColor,   // 🟢 hsl(142 76% 36%) - Verde
  warningColor,   // 🟡 hsl(45 93% 47%) - Amarelo
  dangerColor,    // 🔴 hsl(0 84% 60%) - Vermelho
} = useSemanticColor();
```

---

## 🔧 Operações Admin

### Criar Tema

```typescript
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';

const newTheme = await ThemeService.createTheme({
  name: 'Meu Tema',
  slug: 'meu-tema',
  type: 'company',
  hub_company_id: companyId,
  is_global: false,
  effective_scope: 'per_company',
});
```

### Adicionar Token

```typescript
await ThemeService.addToken(themeId, {
  category: 'color',
  subcategory: 'brand',
  token_name: 'secondary',
  token_value: 'hsl(280 80% 50%)',
  css_variable: '--color-secondary',
});
```

### Aplicar Tema

```typescript
const computed = await ThemeService.computeTheme(themeId);
ThemeService.applyThemeToDom(computed);
```

---

## 📊 Tabelas do Banco

```
✅ core_hub_design_themes              (Temas)
✅ core_hub_design_tokens              (Tokens)
✅ core_hub_design_presets             (Presets)
✅ core_hub_design_components          (Componentes)
✅ core_hub_user_theme_preferences     (Preferências)
✅ core_hub_design_system_settings     (Settings)
```

Todas com **RLS habilitado** ✅

---

## 🔑 Hooks Principais

```typescript
// Hook de tema ativo
const { theme, setMode, setDensity } = useTheme();

// Hook de cores semânticas
const { assignedColor, assignedClasses } = useSemanticColor();

// Hook de temas disponíveis
const { systemThemes, companyThemes } = useAvailableThemes();
```

---

## 🌐 CSS Variables

Aplicadas automaticamente no `<html>`:

```css
--color-primary: hsl(217 91% 60%);
--color-success: hsl(142 76% 36%);
--color-warning: hsl(45 93% 47%);
--color-danger: hsl(0 84% 60%);
--color-assigned: hsl(142 76% 36%);
--color-free: hsl(0 84% 60%);
--color-pending: hsl(45 93% 47%);
```

Use em qualquer lugar:

```css
.meu-elemento {
  color: var(--color-primary);
  border-color: var(--color-assigned);
}
```

---

## 🎯 Exemplos Práticos

### Exemplo 1: Botão com Cor Semântica

```tsx
import { useSemanticColor } from '@/core/ui/design-tokens/hooks';

function StatusButton({ status }) {
  const { assignedColor, freeColor } = useSemanticColor();
  const color = status === 'assigned' ? assignedColor : freeColor;
  
  return (
    <button style={{ backgroundColor: color }}>
      {status}
    </button>
  );
}
```

### Exemplo 2: Card com Tema Ativo

```tsx
import { useTheme } from '@/core/ui/design-tokens/hooks';

function ThemeCard() {
  const { theme, setMode } = useTheme();
  
  return (
    <div className="card">
      <h3>{theme?.name}</h3>
      <p>Modo: {theme?.mode}</p>
      <button onClick={() => setMode('dark')}>
        Alternar Modo
      </button>
    </div>
  );
}
```

### Exemplo 3: Lista de Temas

```tsx
import { useAvailableThemes } from '@/core/ui/design-tokens/hooks';
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';

function ThemeList() {
  const { systemThemes } = useAvailableThemes();
  
  const handleApply = async (themeId: string) => {
    const computed = await ThemeService.computeTheme(themeId);
    ThemeService.applyThemeToDom(computed);
  };
  
  return (
    <div>
      {systemThemes?.map(theme => (
        <div key={theme.id}>
          <span>{theme.name}</span>
          <button onClick={() => handleApply(theme.id)}>
            Aplicar
          </button>
        </div>
      ))}
    </div>
  );
}
```

---

## 🔍 Verificação Rápida

### Via SQL (Supabase Dashboard)

```sql
-- Listar temas
SELECT name, type, is_global FROM core_hub_design_themes;

-- Listar tokens
SELECT category, token_name, token_value FROM core_hub_design_tokens;

-- Verificar RLS
SELECT tablename, rowsecurity FROM pg_tables WHERE tablename LIKE 'core_hub_design_%';
```

### Via Console do Browser

```javascript
// Ver CSS Variables aplicadas
getComputedStyle(document.documentElement).getPropertyValue('--color-assigned');

// Ver tema ativo
document.documentElement.getAttribute('data-theme-id');

// Ver modo atual
document.documentElement.classList.contains('dark') ? 'dark' : 'light';
```

---

## 🆘 Troubleshooting

### Problema: Cores não estão aplicando

**Solução**:

```typescript
// Forçar re-aplicação do tema
const { theme } = useTheme();
if (theme) {
  const computed = await ThemeService.computeTheme(theme.id);
  ThemeService.applyThemeToDom(computed);
}
```

### Problema: Tema não aparece na lista

**Verificar**:
1. Tema está ativo? (`is_active = true`)
2. É global OU da empresa atual?
3. RLS está permitindo acesso?

```sql
-- Ver todos os temas (como admin)
SELECT * FROM core_hub_design_themes;
```

### Problema: Preferências não salvam

**Verificar**:
1. Usuário está autenticado?
2. RLS permite escrita para este usuário?

```typescript
// Testar permissões
const user = supabase.auth.getUser();
console.log('User ID:', user?.id);
```

---

## 📚 Mais Informações

Para documentação completa, veja:

- 📖 [CUSTOMIZABLE_THEMES.md](../../src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md)
- 📖 [ESTRUTURA_COMPLETA.md](./ESTRUTURA_COMPLETA.md)
- 📖 [README.md](./README.md)

---

## ✅ Checklist de Uso

Antes de usar, certifique-se:

- [x] Banco de dados está instalado (via MCP) ✅
- [x] Tipos TypeScript estão importados ✅
- [x] Hooks estão disponíveis ✅
- [x] `useCompanyScope()` está funcionando ✅
- [x] Supabase está conectado ✅

**Tudo pronto? Comece a usar!** 🚀

---

**Criado em**: 04/12/2025  
**Versão**: 1.0.0  
**Status**: ✅ Pronto para produção

