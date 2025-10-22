# 🗄️ Database Config - Sistema Genérico de Configuração de Banco

**Versão**: 1.0.0  
**Tipo**: Core - Infraestrutura Genérica  
**Portável**: ✅ 100%

---

## 🎯 O Que É?

Sistema **completamente genérico** para configurar conexões de banco de dados de qualquer tipo.

Suporta:

- ✅ Supabase
- ✅ PostgreSQL
- ✅ MySQL
- ✅ MongoDB
- ✅ Firebase
- ✅ Qualquer outro (extensível)

---

## 🚀 Uso Básico

### Exemplo: Supabase

```typescript
import { DatabaseConfig } from '@/core/database-config';
import { DatabaseConfigUI } from '@/core/database-config';

const supabaseConfig: DatabaseConfig = {
  type: 'supabase',
  credentials: {
    url: 'https://seu-projeto.supabase.co',
    apiKey: 'sua-chave',
    projectRef: 'seu-ref'
  },
  testConnection: async (credentials) => {
    // Testar conexão
    const ok = await testSupabase(credentials);
    return {
      success: ok,
      message: ok ? 'Conectado!' : 'Falhou'
    };
  }
};

// Renderizar UI completa
<DatabaseConfigUI initialConfig={supabaseConfig} />
```

---

## 🎨 UI Automática

O `DatabaseConfigUI` renderiza automaticamente:

- ✅ Campos apropriados para cada tipo de banco
- ✅ Show/hide password
- ✅ Botão de teste
- ✅ Status visual da conexão
- ✅ Feedback de sucesso/erro
- ✅ Copy to clipboard
- ✅ Save automático

---

## 📊 Tipos de Banco Suportados

### Supabase

```typescript
{
  type: 'supabase',
  credentials: {
    url: string;
    apiKey: string;
    serviceRoleKey?: string;
    projectRef?: string;
  }
}
```

Campos renderizados:

- URL
- API Key (password)
- Service Role Key (password, opcional)
- Project Ref

### PostgreSQL / MySQL

```typescript
{
  type: 'postgres', // ou 'mysql'
  credentials: {
    url: string;
    port: number;
    user: string;
    password: string;
    database: string;
  }
}
```

Campos renderizados:

- Host
- Port
- User
- Password (password)
- Database name

---

## 🔧 Hook useDatabaseConfig

```typescript
const {
  config,              // Configuração atual
  status,              // 'connected' | 'disconnected' | 'error'
  updateCredentials,   // Atualizar credenciais
  save,                // Salvar no banco
  testConnection,      // Testar conexão
  lastTestResult,      // Resultado do último teste
  hasChanges           // Tem mudanças não salvas?
} = useDatabaseConfig(initialConfig, 'my-db');
```

---

## 💡 Teste de Conexão Customizado

```typescript
const config: DatabaseConfig = {
  type: 'supabase',
  credentials: {...},
  
  testConnection: async (credentials) => {
    try {
      // Testes específicos
      const dbOk = await testDatabase(credentials);
      const authOk = await testAuth(credentials);
      
      return {
        success: dbOk && authOk,
        message: 'Testes completos',
        details: {
          database: dbOk,
          auth: authOk
        }
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }
};
```

---

## 🎁 Benefícios

1. **Zero código de UI** - Sistema renderiza tudo
2. **Multi-banco** - Suporta qualquer tipo
3. **Testes integrados** - Teste de conexão built-in
4. **Type-safe** - TypeScript completo
5. **Extensível** - Fácil adicionar novos tipos
6. **Completamente reutilizável** - Copy & paste para qualquer projeto

---

## 📚 Exemplos

Ver uso real em:

- `src/modules/sistema/configs/supabase.config.ts`
- `src/modules/__template__/` (template com exemplos)

---

**Versão**: 1.0.0  
**Criado**: 2025-01-09  
**Core Team**


