# 🎛️ Settings System - Sistema Genérico de Configurações

**Versão**: 1.0.0  
**Tipo**: Core - Infraestrutura Genérica  
**Portável**: ✅ 100%

---

## 🎯 O Que É?

Sistema **completamente genérico** para criar páginas de configuração sem escrever código de UI.

Você define apenas os **DADOS** (campos, validações, valores padrão).  
O core renderiza toda a **UI** automaticamente.

**Integração com page-system**: Usa `StandardPage` para layout padronizado, loading states, error boundaries e header automático.

---

## 🚀 Uso Básico

### 1. Definir Configuração (Apenas Dados)

```typescript
import { SettingConfig } from '@/core/settings-system';

const minhaConfig: SettingConfig = {
  id: 'minha-config',
  category: 'meu-modulo',
  fields: [
    {
      name: 'apiKey',
      type: 'password',
      label: 'Chave de API',
      description: 'Sua chave secreta',
      required: true
    },
    {
      name: 'enabled',
      type: 'boolean',
      label: 'Ativo',
      defaultValue: true
    }
  ],
  defaultValues: {
    apiKey: '',
    enabled: true
  }
};
```

### 2. Renderizar (1 Linha!)

```typescript
import { GenericSettingsPage } from '@/core/settings-system';

export function MinhasSettings() {
  return <GenericSettingsPage config={minhaConfig} />;
}
```

**Pronto!** UI completa com formulário, validação, save, feedback - tudo automático!

---

## 📊 Redução de Código

### Antes (Código Customizado)

```typescript
// ~700 linhas
- useState manual
- useEffect manual  
- Componentes customizados
- Validações manuais
- Save/Load manual
- UI completa
- Error handling
- Loading states
```

### Depois (Sistema Genérico)

```typescript
// ~10 linhas
const config = { fields: [...] };
<GenericSettingsPage config={config} />
```

**Redução: 99%** 🎉

---

## 🎨 Tipos de Campos Suportados

### text

```typescript
{ name: 'nome', type: 'text', label: 'Nome' }
```

### password

```typescript
{ name: 'senha', type: 'password', label: 'Senha' }
```

### number

```typescript
{ 
  name: 'timeout', 
  type: 'number', 
  label: 'Timeout',
  validation: (v) => v >= 5 || 'Mínimo 5'
}
```

### boolean

```typescript
{ name: 'ativo', type: 'boolean', label: 'Ativo' }
```

### select

```typescript
{
  name: 'regiao',
  type: 'select',
  label: 'Região',
  options: [
    { label: 'Brasil', value: 'br' },
    { label: 'EUA', value: 'us' }
  ]
}
```

### textarea

```typescript
{
  name: 'descricao',
  type: 'textarea',
  label: 'Descrição',
  rows: 5
}
```

### json

```typescript
{
  name: 'metadata',
  type: 'json',
  label: 'Metadados',
  description: 'JSON válido'
}
```

---

## ⚙️ Funcionalidades Automáticas

### Validação

```typescript
{
  name: 'email',
  type: 'email',
  required: true,  // ← Validação automática
  validation: (value) => {  // ← Custom validation
    if (!value.includes('@')) return 'Email inválido';
    return true;
  }
}
```

### Visibilidade Condicional

```typescript
{
  name: 'advancedOptions',
  type: 'text',
  label: 'Opções Avançadas',
  visible: (values) => values.enabled === true  // ← Mostra só se enabled
}
```

### Save Customizado

```typescript
const config: SettingConfig = {
  // ... fields
  onSave: async (values) => {
    // Sua lógica customizada de save
    await minhaAPI.save(values);
  }
};
```

### Test Customizado

```typescript
const config: SettingConfig = {
  // ... fields
  onTest: async (values) => {
    // Testar configurações
    const ok = await testarConexao(values);
    return {
      success: ok,
      message: ok ? 'Teste OK!' : 'Falhou'
    };
  }
};
```

---

## 💡 Exemplo Completo

```typescript
import { SettingConfig } from '@/core/settings-system';

export const emailConfig: SettingConfig = {
  id: 'email_service',
  category: 'comunicacao',
  title: 'Serviço de Email',
  description: 'Configure o SMTP para envio de emails',
  
  fields: [
    {
      name: 'provider',
      type: 'select',
      label: 'Provedor',
      options: [
        { label: 'Gmail', value: 'gmail' },
        { label: 'SendGrid', value: 'sendgrid' },
        { label: 'Custom SMTP', value: 'custom' }
      ],
      required: true
    },
    {
      name: 'smtp_host',
      type: 'text',
      label: 'Host SMTP',
      visible: (values) => values.provider === 'custom',
      placeholder: 'smtp.gmail.com'
    },
    {
      name: 'smtp_port',
      type: 'number',
      label: 'Porta',
      visible: (values) => values.provider === 'custom',
      defaultValue: 587
    },
    {
      name: 'api_key',
      type: 'password',
      label: 'API Key',
      required: true
    },
    {
      name: 'from_email',
      type: 'email',
      label: 'Email Remetente',
      required: true
    },
    {
      name: 'enabled',
      type: 'boolean',
      label: 'Serviço Ativo'
    }
  ],
  
  defaultValues: {
    provider: 'gmail',
    smtp_port: 587,
    enabled: true
  },
  
  onTest: async (values) => {
    // Enviar email de teste
    const result = await sendTestEmail(values);
    return {
      success: result.ok,
      message: result.ok ? 'Email enviado!' : 'Falha no envio'
    };
  }
};
```

---

## 🏆 Benefícios

1. **Zero código de UI** - Apenas defina dados
2. **Type-safe** - TypeScript completo
3. **Validação automática** - Built-in
4. **Save/Load automático** - Supabase integration
5. **Feedback visual** - Toasts, alerts, loading
6. **Completamente reutilizável** - Para qualquer config
7. **Layout padronizado** - Usa StandardPage do page-system
8. **Estados automáticos** - Loading, error e empty states
9. **UX consistente** - Visual igual em toda aplicação

---

## 📚 API Reference

### SettingConfig

```typescript
interface SettingConfig {
  id: string;                  // ID único
  category: string;            // Categoria
  title?: string;              // Título da página
  description?: string;        // Descrição
  icon?: LucideIcon;           // Ícone
  fields: SettingField[];      // Campos
  defaultValues?: Record<string, any>;
  onSave?: (values) => Promise<void>;
  onTest?: (values) => Promise<boolean>;
}
```

### SettingField

```typescript
interface SettingField {
  name: string;                // Nome do campo
  type: SettingFieldType;      // Tipo
  label: string;               // Label
  description?: string;        // Ajuda
  placeholder?: string;        // Placeholder
  required?: boolean;          // Obrigatório
  validation?: (value) => boolean | string;
  options?: SettingFieldOption[];
  defaultValue?: any;
  visible?: boolean | ((values) => boolean);
  disabled?: boolean;
  rows?: number;               // Para textarea
}
```

---

## 🔧 Hooks

### useGenericSettings

```typescript
const {
  values,        // Valores atuais
  setValue,      // Atualizar um valor
  save,          // Salvar
  test,          // Testar
  hasChanges,    // Tem mudanças?
  reset          // Resetar
} = useGenericSettings(config);
```

---

## 📝 Exemplos de Uso

Ver exemplos reais em:

- `src/modules/sistema/configs/supabase.config.ts`
- `src/modules/integracoes/configs/apis.config.ts`
- `src/modules/__template__/` (template com exemplos)

---

## 🔄 Dual Mode (Lovable + Custom)

Sistema suporta **modo dual** onde o usuário pode escolher entre configurações geradas automaticamente (Lovable) e configurações personalizadas.

### O Que É?

O Dual Mode permite:

- **Lovable**: Configurações geradas automaticamente pela plataforma (read-only)
- **Custom**: Configurações manuais editáveis pelo usuário
- **Switch**: Alternar entre os dois modos na UI

### Quando Usar?

Use Dual Mode quando:

- Tem configurações geradas automaticamente que não devem ser editadas
- Quer permitir que usuários usem configs customizadas quando necessário
- Precisa preservar configurações do Lovable/plataforma

### Como Usar?

#### 1. Criar loader para configs Lovable

```typescript
// lovable-loader.ts
export function getLovableConfig() {
  return {
    url: SUPABASE_URL,
    apiKey: SUPABASE_KEY,
    // ... outras configs do Lovable
  };
}
```

#### 2. Configurar dualMode

```typescript
import { getLovableConfig } from './lovable-loader';

const config: SettingConfig = {
  id: 'supabase_config',
  category: 'sistema',
  
  // ✨ Ativar Dual Mode
  dualMode: {
    mode: 'lovable',  // Padrão
    lovableConfig: getLovableConfig(),
    customConfig: undefined  // Carregado do DB
  },
  
  lovableSource: getLovableConfig,
  
  fields: [
    { name: 'url', type: 'url', label: 'URL' },
    { name: 'apiKey', type: 'password', label: 'API Key' }
  ]
};
```

#### 3. Renderizar (automático!)

```typescript
// O GenericSettingsPage detecta dualMode automaticamente
<GenericSettingsPage config={config} />
```

### UI Gerada Automaticamente

```
┌────────────────────────────────────────┐
│ [Switch: Lovable ←→ Custom]            │
└────────────────────────────────────────┘

┌────────────────┬──────────────────────┐
│ Lovable        │ Custom               │
│ (Read-only)    │ (Editável)           │
│                │                      │
│ ✓ URL: ...     │ URL: [input]         │
│ ✓ Key: ...     │ Key: [input]         │
│                │                      │
│ [Ring se ativo]│ [Ring se ativo]      │
└────────────────┴──────────────────────┘

[Salvar Custom] [Testar Conexão]
```

### Hook useDualConfig

```typescript
const dualConfig = useDualConfig(
  'config_id',
  lovableValues,
  defaultCustomValues
);

// Modo ativo
dualConfig.activeMode // 'lovable' | 'custom'

// Trocar modo
await dualConfig.setActiveMode('custom');

// Atualizar valor custom
dualConfig.setCustomValue('url', 'https://...');

// Salvar
await dualConfig.saveCustomValues();
```

### Persistência

- Modo ativo salvo em: `settings.key = 'configId_mode'`
- Valores custom salvos em: `settings.key = 'configId_custom'`
- Escolha persiste entre sessões
- dynamicClient respeita modo ativo automaticamente

### Benefícios

1. ✅ **Preserva Lovable** - Configs geradas nunca são alteradas
2. ✅ **Flexibilidade** - Permite custom quando necessário
3. ✅ **Visual Claro** - Interface intuitiva mostra ambas opções
4. ✅ **Segurança** - Lovable em read-only evita edições acidentais
5. ✅ **Transparência** - Usuário vê qual config está ativa

---

**Versão**: 1.0.0  
**Criado**: 2025-01-09  
**Core Team**
