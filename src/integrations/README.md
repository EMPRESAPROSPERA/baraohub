# 🔌 Integrations - Integrações Externas

**Propósito**: Conectar o sistema com APIs e serviços externos.

---

## 📁 Estrutura

```
src/integrations/
├── supabase/              - Cliente Supabase (wrapper do core)
├── evolution/             - API Evolution (WhatsApp)
└── README.md             - Este arquivo
```

---

## 🎯 Supabase (`supabase/`)

### ⚠️ IMPORTANTE: Cliente Wrapper

O cliente Supabase nesta pasta é um **wrapper** que redireciona para o cliente oficial do core:

```typescript
// ✅ RECOMENDADO: Importar diretamente do core
import { supabase } from '@/core/lib/supabase';

// ⚠️ LEGADO: Ainda funciona (usa wrapper)
import { supabase } from '@/integrations/supabase/client';
```

### Arquivos:

- **`client.ts`** - Wrapper para `@/core/lib/supabase` (ATUAL)
- **`client.lovable-original.ts`** - Backup do arquivo original do Lovable
- **`staticClient.ts`** - Cliente estático (legado do Lovable)
- **`dynamicClient.ts`** - Cliente dinâmico (legado do Lovable)
- **`types.ts`** - Tipos TypeScript (gerados)
- **`database.generated.ts`** - Tipos do banco (gerados pelo Supabase)

### Por que existe?

1. **Compatibilidade**: 15 arquivos ainda importam de `@/integrations/supabase/client`
2. **Lovable**: Pasta originalmente gerada pela ferramenta Lovable
3. **Migração gradual**: Wrapper permite transição suave para `@/core/lib/supabase`

### Como migrar imports:

```typescript
// ❌ ANTES (legado)
import { supabase } from '@/integrations/supabase/client';

// ✅ DEPOIS (recomendado)
import { supabase } from '@/core/lib/supabase';
```

---

## 📱 Evolution API (`evolution/`)

### Propósito

Integração com **Evolution API** para funcionalidades de WhatsApp:
- Envio de mensagens
- Gerenciamento de instâncias
- Webhook de mensagens recebidas
- Status de conexão

### Estrutura:

```
evolution/
├── services/          - Serviços de API
├── hooks/             - React hooks
├── components/        - Componentes UI
├── types/             - Tipos TypeScript
├── contexts/          - Context API (ActiveInstance)
└── docs/              - Documentação
```

### Principais hooks:

```typescript
import { 
  useEvolutionAPI,
  useSendMessage,
  useWhatsAppIntegration,
  useInstanceInfo 
} from '@/integrations/evolution';
```

### Status: ✅ Ativo e importante

Esta integração é **essencial** para funcionalidades de WhatsApp no sistema.

---

## 🗂️ Quando usar `integrations/`?

### ✅ USE para:

1. **APIs externas** - Serviços de terceiros (Evolution, etc.)
2. **SDKs específicos** - Bibliotecas de integração
3. **Wrappers de compatibilidade** - Como o caso do Supabase
4. **Serviços SaaS** - Integrações com plataformas externas

### ❌ NÃO USE para:

1. **Lógica de negócio** → Use `src/modules/`
2. **Utilitários genéricos** → Use `src/core/utils/`
3. **Componentes UI** → Use `src/core/ui/` ou `src/modules/[modulo]/components/`
4. **Tipos de domínio** → Use `src/modules/[modulo]/types/`

---

## 📊 Status dos Clientes

| Cliente | Status | Localização | Uso |
|---------|--------|-------------|-----|
| **Supabase Core** | ✅ Ativo | `@/core/lib/supabase` | **Use este!** |
| **Supabase Wrapper** | ⚠️ Legado | `@/integrations/supabase/client` | Compatibilidade |
| **Evolution API** | ✅ Ativo | `@/integrations/evolution` | WhatsApp |

---

## 🔄 Migração Gradual

### Arquivos ainda usando wrapper (15 arquivos):

Para migrar gradualmente:

1. Encontre import: `from '@/integrations/supabase/client'`
2. Substitua por: `from '@/core/lib/supabase'`
3. Teste a funcionalidade
4. Commit a mudança

**Não há pressa**: O wrapper garante que tudo funcione durante a migração.

---

## 📚 Documentação Adicional

- **Evolution API**: Ver `evolution/docs/README.md`
- **Cliente Core**: Ver `src/core/lib/supabase.ts`
- **Tipos Supabase**: Ver `supabase/database.generated.ts`

---

## 🎯 Próximos Passos

1. ✅ Wrapper criado (compatibilidade mantida)
2. ⏳ Migrar 15 arquivos gradualmente para `@/core/lib/supabase`
3. ⏳ Após migração completa, simplificar `integrations/supabase/`
4. ✅ Manter `evolution/` como está (importante!)

---

**Atualizado**: 04/12/2025  
**Status**: ✅ Estrutura organizada e documentada

