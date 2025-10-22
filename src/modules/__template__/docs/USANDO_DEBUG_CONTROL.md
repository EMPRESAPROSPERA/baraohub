# 🐛 Usando Debug Control no Seu Módulo

O **Debug Control** (`@/core/debug-control`) fornece sistema inteligente de logs condicionais, permitindo ativar/desativar logs por contexto sem modificar código.

---

## 🎯 Conceitos Principais

### 1. Logs Condicionais

Em vez de usar `console.log` direto, use logs que podem ser ligados/desligados:

```typescript
// ❌ NÃO faça (sempre loga):
console.log('Dados carregados:', data);

// ✅ FAÇA (loga apenas se ativo):
if (shouldLog('meuModulo')) {
  console.log('Dados carregados:', data);
}
```

### 2. Contextos

Cada módulo/feature tem seu próprio **contexto** que pode ser ativado independentemente:

```typescript
- 'meuModulo' - Logs gerais do módulo
- 'meuModulo:api' - Logs de chamadas API
- 'meuModulo:database' - Logs de banco
- 'meuModulo:ui' - Logs de interface
```

---

## 🚀 Como Usar

### Hook useLogControl

```typescript
import { useLogControl } from '@/core/debug-control';

export function MeuComponente() {
  const { shouldLog } = useLogControl();

  useEffect(() => {
    if (shouldLog('meuModulo')) {
      console.log('✅ Componente montado');
    }
  }, []);

  const handleClick = () => {
    if (shouldLog('meuModulo:eventos')) {
      console.log('🖱️ Botão clicado');
    }
    // sua lógica
  };

  return <div>...</div>;
}
```

### Hook useLogControlSimple

Versão simplificada para uso rápido:

```typescript
import { useLogControlSimple } from '@/core/debug-control';

export function MeuComponente() {
  const { isActive, shouldLog } = useLogControlSimple();

  if (shouldLog('meuModulo')) {
    console.log('Debug ativo:', isActive);
  }

  return <div>...</div>;
}
```

---

## 🎛️ Ativando/Desativando Logs

### Opção 1: Via Componente UI

```typescript
import { DebugLogControl } from '@/core/debug-control';

// Adicione em alguma página de desenvolvimento
<DebugLogControl />
```

### Opção 2: Via Console

```typescript
// No console do navegador:
localStorage.setItem('debug:meuModulo', 'true');
```

### Opção 3: Via Código

```typescript
import { debug } from '@/core/debug-control';

// Ativar contexto
debug.enable('meuModulo');

// Desativar contexto
debug.disable('meuModulo');

// Verificar se está ativo
debug.isEnabled('meuModulo');
```

---

## 📝 Padrões Recomendados

### Estrutura de Contextos

Para um módulo chamado "vendas":

```typescript
'vendas'              // Logs gerais
'vendas:api'          // Chamadas API
'vendas:database'     // Queries de banco
'vendas:ui'           // Eventos de UI
'vendas:validation'   // Validações
'vendas:cache'        // Cache operations
```

### Exemplo Completo

```typescript
import { useLogControl } from '@/core/debug-control';

export function VendasPage() {
  const { shouldLog } = useLogControl();

  // Log de montagem
  useEffect(() => {
    if (shouldLog('vendas')) {
      console.log('📊 [Vendas] Página montada');
    }
  }, []);

  // Log de API
  const { data } = useQuery({
    queryKey: ['vendas'],
    queryFn: async () => {
      if (shouldLog('vendas:api')) {
        console.log('🌐 [Vendas] Buscando dados da API...');
      }
      
      const response = await fetch('/api/vendas');
      const data = await response.json();
      
      if (shouldLog('vendas:api')) {
        console.log('✅ [Vendas] Dados recebidos:', data.length, 'items');
      }
      
      return data;
    }
  });

  // Log de eventos
  const handleCreate = () => {
    if (shouldLog('vendas:ui')) {
      console.log('➕ [Vendas] Criar nova venda');
    }
    // sua lógica
  };

  return <StandardPage>...</StandardPage>;
}
```

---

## 🎨 Boas Práticas

### 1. Use Prefixos nos Logs

```typescript
// ✅ BOM - Fácil identificar origem
console.log('📊 [MeuModulo] Mensagem');
console.log('🌐 [MeuModulo:API] Requisição');

// ❌ RUIM - Difícil identificar
console.log('Mensagem');
```

### 2. Use Emojis para Categorizar

```typescript
'📊' - Geral
'🌐' - API/Network
'💾' - Database
'🎨' - UI/Render
'⚠️' - Warnings
'❌' - Errors
'✅' - Success
'🔍' - Debug
```

### 3. Logs Estruturados

```typescript
// ✅ BOM - Objeto estruturado
if (shouldLog('meuModulo')) {
  console.log('📊 [MeuModulo] Estado atual:', {
    items: items.length,
    loading: isLoading,
    filter: currentFilter
  });
}

// ❌ RUIM - String não estruturada
console.log('items: ' + items.length);
```

---

## 🐛 Debug em Produção

### Ativar Logs Remotamente

Você pode ativar logs para debugging sem rebuild:

```typescript
// Usuário específico pode ativar via console:
localStorage.setItem('debug:meuModulo', 'true');
location.reload();
```

### Logs Condicionais por Ambiente

```typescript
import { useLogControl } from '@/core/debug-control';

const { shouldLog } = useLogControl();

// Log sempre em dev, condicional em produção
if (import.meta.env.DEV || shouldLog('meuModulo')) {
  console.log('Log de desenvolvimento');
}
```

---

## 🔍 Troubleshooting

### Logs não aparecem

**Causa:** Contexto não está ativo

**Solução:**

```typescript
// Ative o contexto
localStorage.setItem('debug:meuModulo', 'true');
location.reload();

// Ou use DebugLogControl component
```

### Muitos logs

**Causa:** Contexto muito amplo ativo

**Solução:**

```typescript
// Desative contextos gerais
localStorage.removeItem('debug:all');

// Ative apenas o específico
localStorage.setItem('debug:meuModulo:api', 'true');
```

---

## 📚 Ver Também

- **Documentação completa:** `src/core/debug-control/README.md`
- **Exemplos:** `src/core/debug-control/examples/`
- **Código real:** `src/modules/atendimento/` (usa debug-control extensivamente)

---

**Sistema de Debug:** v2.1.0  
**Atualizado:** 2025-01-09


