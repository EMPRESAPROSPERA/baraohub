# 🔐 Variáveis de Ambiente - Baron Hub Core

## Variáveis Obrigatórias

### Supabase (Banco de Dados)

```env
# URL do seu projeto Supabase
VITE_SUPABASE_URL=https://seu-projeto.supabase.co

# Chave Pública (anon key) - Seguro expor no frontend
VITE_SUPABASE_ANON_KEY=sua-chave-publica-aqui
```

**Como obter**:
1. Acesse [Supabase Dashboard](https://app.supabase.com)
2. Vá em Settings → API
3. Copie "Project URL" e "anon public"

---

## Variáveis Opcionais

### Debug e Desenvolvimento

```env
# Habilitar modo debug do core
VITE_CORE_DEBUG=false

# Habilitar logs detalhados do module loader
VITE_MODULE_LOADER_DEBUG=false
```

---

## Exemplo Completo (.env)

Crie um arquivo `.env` na raiz do seu projeto:

```env
# Supabase
VITE_SUPABASE_URL=https://xyzabcdef.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Debug (opcional)
VITE_CORE_DEBUG=false
VITE_MODULE_LOADER_DEBUG=false
```

---

## Setup Rápido

### 1. Criar Projeto Supabase
```bash
# Acesse https://app.supabase.com
# Clique em "New Project"
# Aguarde 1-2 minutos
```

### 2. Configurar .env
```bash
# Copie as credenciais do Supabase
# Cole no arquivo .env
```

### 3. Instalar Core Database
```bash
# Acesse http://localhost:5173/installation
# Siga o wizard de instalação
# Execute as migrations
```

---

## Segurança

### ✅ Seguro Expor (Frontend)
- `VITE_SUPABASE_URL` - URL pública
- `VITE_SUPABASE_ANON_KEY` - Chave pública (protegida por RLS)

### ❌ NUNCA Exponha (Backend Only)
- `SUPABASE_SERVICE_ROLE_KEY` - Bypass RLS
- Senhas de banco
- API keys privadas

---

## Validação

O core valida automaticamente as variáveis ao iniciar:

```typescript
// src/core/lib/supabase.ts
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Variáveis de ambiente do Supabase não configuradas');
}
```

---

## Troubleshooting

### Erro: "Missing Supabase environment variables"

**Causa**: `.env` não configurado ou valores vazios

**Solução**:
```bash
# 1. Verificar se .env existe
ls -la .env

# 2. Verificar conteúdo
cat .env

# 3. Reiniciar dev server
npm run dev
```

### Erro: "Invalid project URL"

**Causa**: URL do Supabase incorreta

**Solução**:
- Deve começar com `https://`
- Deve terminar com `.supabase.co`
- Exemplo: `https://abc123.supabase.co`

---

## Referências

- [Supabase Documentation](https://supabase.com/docs)
- [Core README](./README.md)
- [Database Setup](./systems/database/README.md)










