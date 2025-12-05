# 🔧 Correção: Erro company_id null ao criar categoria

**Data:** 05/12/2025  
**Commit:** 50c87e5 - fix(estoque): add missing company_id field in category creation

---

## 📋 PROBLEMA

Ao tentar criar uma categoria de produto no módulo de estoque, o sistema retornava o seguinte erro:

```
null value in column "company_id" of relation "mod_estoque_produto_categoria" 
violates not-null constraint
```

---

## 🔍 CAUSA

A tabela `mod_estoque_produto_categoria` requer **ambos** os campos no INSERT:

- ✅ `hub_company_id: string` (obrigatório) - Sistema multi-tenant novo
- ❌ `company_id: string` (obrigatório) - Campo legado para compatibilidade

O código em `CategoryManager.tsx` estava passando apenas `hub_company_id`, mas faltava o campo `company_id`.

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

Adicionado o campo `company_id` no insert e validação para garantir que `companyId` existe:

### Código Antes
```typescript
const { error } = await supabase
  .from('mod_estoque_produto_categoria')
  .insert([{
    name: data.name,
    description: data.description,
    hub_company_id: companyId  // ❌ Só tinha este
  }]);
```

### Código Depois
```typescript
if (!companyId) {
  throw new Error('Company ID não encontrado');
}

const { error } = await supabase
  .from('mod_estoque_produto_categoria')
  .insert([{
    name: data.name,
    description: data.description,
    hub_company_id: companyId,
    company_id: companyId  // ✅ Adicionado
  }]);
```

---

## 📁 ARQUIVOS MODIFICADOS

- `src/modules/erp-lumber/estoque-erp/components/CategoryManager.tsx`
  - Linha 145-156: Adicionada validação e campo `company_id`

---

## 🧪 VALIDAÇÃO

Após a correção:
- ✅ Insert inclui ambos os campos obrigatórios
- ✅ Validação previne erro se `companyId` for null
- ✅ Mensagem de erro mais clara se `companyId` não existir

---

## 📝 NOTAS

### Por que ambos os campos?

A tabela mantém ambos os campos para:
1. **Compatibilidade retroativa** - código legado que usa `company_id`
2. **Migração gradual** - sistema em transição para `hub_company_id`
3. **RLS Policies** - algumas policies podem ainda usar `company_id`

### Próximos Passos

Se o erro persistir:
1. Verificar se `companyId` está sendo passado corretamente ao componente
2. Verificar se há RLS policies bloqueando a inserção
3. Verificar se a empresa existe no banco de dados

---

**Status:** ✅ CORRIGIDO  
**Testado:** Aguardando teste em produção

