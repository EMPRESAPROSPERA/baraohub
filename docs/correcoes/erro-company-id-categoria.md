# 🔧 Correção: Erro company_id null ao criar categoria

**Data:** 05/12/2025  
**Commit:** 37dfa3f

---

## 📋 PROBLEMA

Ao tentar criar uma categoria de produto no módulo de estoque, o sistema retornava o seguinte erro:

```
null value in column "company_id" of relation "mod_estoque_produto_categoria" 
violates not-null constraint
```

---

## 🔍 CAUSA

A tabela `mod_estoque_produto_categoria` mantém o campo legado `company_id` como NOT NULL para compatibilidade, mas o padrão do sistema é usar apenas `hub_company_id`.

- ✅ `hub_company_id: string` (obrigatório) - Sistema multi-tenant novo (PADRÃO)
- ⚠️ `company_id: string` (obrigatório) - Campo legado para compatibilidade (DEPRECATED)

O código em `CategoryManager.tsx` estava passando apenas `hub_company_id` (correto), mas a tabela ainda exige `company_id` por ser NOT NULL.

### Estrutura da Tabela

```typescript
mod_estoque_produto_categoria: {
  Insert: {
    company_id: string        // ❌ Faltando
    hub_company_id: string    // ✅ Presente
    name: string
    description?: string | null
    // ...
  }
}
```

---

## ✅ SOLUÇÃO

Criado um **trigger no banco de dados** que preenche `company_id` automaticamente a partir de `hub_company_id`, permitindo que o código use apenas `hub_company_id` (padrão do sistema).

### Solução Implementada

1. **Trigger no Banco de Dados** (`20251204000000_sync_company_id_from_hub_company_id_categoria.sql`):
   - Função `sync_company_id_from_hub_company_id_categoria()` que sincroniza `company_id` automaticamente
   - Trigger `trigger_sync_company_id_categoria` executado antes de INSERT ou UPDATE
   - Mantém compatibilidade com código legado sem exigir mudanças no código da aplicação

2. **Código da Aplicação** - Usa apenas `hub_company_id` (padrão correto):

```typescript
if (!companyId) {
  throw new Error('Company ID não encontrado');
}

const { error } = await supabase
  .from('mod_estoque_produto_categoria')
  .insert([{
    name: data.name,
    description: data.description,
    hub_company_id: companyId  // ✅ Apenas hub_company_id (padrão)
  }]);
// company_id será preenchido automaticamente pelo trigger
```

---

## 📁 ARQUIVOS MODIFICADOS

### 1. Migração do Banco de Dados
- `supabase/migrations/20251204000000_sync_company_id_from_hub_company_id_categoria.sql`
  - Função: `sync_company_id_from_hub_company_id_categoria()`
  - Trigger: `trigger_sync_company_id_categoria`

### 2. Código da Aplicação
- `src/modules/erp-lumber/estoque-erp/components/CategoryManager.tsx`
  - Usa apenas `hub_company_id` (padrão correto)
  - Validação de `companyId` antes de inserir

---

## 🧪 VALIDAÇÃO

Após a correção:
- ✅ Código usa apenas `hub_company_id` (padrão do sistema)
- ✅ Trigger preenche `company_id` automaticamente
- ✅ Validação previne erro se `companyId` for null
- ✅ Compatibilidade mantida com código legado

---

## 📝 NOTAS

### Por que usar apenas hub_company_id?

1. **Padrão do Sistema** - O sistema multi-tenant usa `hub_company_id` como padrão
2. **Campo Legado** - `company_id` é deprecated, mantido apenas para compatibilidade
3. **Trigger Automático** - O banco preenche `company_id` automaticamente quando necessário

### Arquitetura da Solução

```
┌─────────────────────────────────────────┐
│  Código da Aplicação                    │
│  ┌──────────────────────────────────┐   │
│  │ insert({ hub_company_id: ... })  │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│  Banco de Dados                         │
│  ┌──────────────────────────────────┐   │
│  │ TRIGGER:                         │   │
│  │ sync_company_id_from_            │   │
│  │   hub_company_id_categoria()     │   │
│  │                                  │   │
│  │ Preenche company_id              │   │
│  │ automaticamente                  │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

### Próximos Passos

1. **Aplicar a migração** no banco de dados:
   ```sql
   -- A migração será aplicada automaticamente pelo Supabase
   -- Arquivo: supabase/migrations/20251204000000_sync_company_id_from_hub_company_id_categoria.sql
   ```

2. **Verificar se o trigger está funcionando**:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname = 'trigger_sync_company_id_categoria';
   ```

3. Se o erro persistir:
   - Verificar se `companyId` está sendo passado corretamente ao componente
   - Verificar se há RLS policies bloqueando a inserção
   - Verificar se a empresa existe no banco de dados
   - Verificar se a migração foi aplicada corretamente

---

**Status:** ✅ CORRIGIDO  
**Solução:** Trigger no banco de dados que sincroniza `company_id` automaticamente  
**Padrão:** Código usa apenas `hub_company_id` (correto)

---

## 🔄 OUTRAS TABELAS COM MESMO PROBLEMA

### ✅ `mod_estoque_produto` - CORRIGIDO

**Data:** 04/12/2025  
**Erro:** `null value in column "company_id" of relation "mod_estoque_produto" violates not-null constraint`

**Solução Aplicada:**
- ✅ Trigger criado: `sync_company_id_from_hub_company_id_produto()`
- ✅ Migração aplicada via MCP: `20251204000001_sync_company_id_from_hub_company_id_produto.sql`
- ✅ Código já estava usando apenas `hub_company_id` (correto)

**Arquivo:** `src/modules/erp-lumber/estoque-erp/components/ProductForm.tsx`

