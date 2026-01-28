
# Correção: Erro ao Atualizar Funcionários no Barão dos Móveis

## Problema Identificado

O erro **"Could not find the table 'public.mod_rh_funcionarios' in the schema cache"** ocorre porque o código está tentando acessar uma tabela que não existe.

### Causa Raiz

| O que o código faz | O que deveria fazer |
|---|---|
| `.from('mod_rh_funcionarios')` | `.schema('mod_rh').from('employees')` |

A estrutura correta do banco:
- **View (leitura):** `public.vw_mod_rh_funcionarios`
- **Tabela base (escrita):** `mod_rh.employees`

---

## Correção Pontual

**Arquivo:** `src/modules/gestao/rh/nicho/madereira/components/EmployeeForm.tsx`

### Alteração 1 - UPDATE (linha 69-72)

```typescript
// DE:
const { error } = await supabase
  .from('mod_rh_funcionarios')
  .update(updateData)
  .eq('id', employee.id);

// PARA:
const { error } = await supabase
  .schema('mod_rh')
  .from('employees')
  .update(updateData)
  .eq('id', employee.id);
```

### Alteração 2 - UPSERT/INSERT (linha 157-158)

```typescript
// DE:
const { error: upsertError } = await supabase
  .from('mod_rh_funcionarios')
  .upsert([...]);

// PARA:
const { error: upsertError } = await supabase
  .schema('mod_rh')
  .from('employees')
  .upsert([...]);
```

---

## Resumo

- **Nenhuma alteração de UI**
- **Nenhuma alteração de lógica**
- Apenas correção do caminho da tabela para operações de escrita
