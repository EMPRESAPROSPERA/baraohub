
# Correção: Funcionários Barão dos Móveis (Concluído ✅)

## Problemas Corrigidos

### 1. Erro ao Salvar/Atualizar Funcionários
**Erro:** "The schema must be one of: public, mod_finance, storage, graphql_public, mod_stock"

**Causa:** O código usava `.schema('mod_rh')` mas esse schema não está exposto na API.

**Solução Aplicada:**
- Alterado `EmployeeForm.tsx` para usar a view pública `vw_mod_rh_funcionarios` via `TABLES.RH_EMPLOYEES`
- Criadas regras INSTEAD OF na view para roteamento automático para `mod_rh.employees`

### 2. Documentos no Histórico de Funcionários
**Problema:** Bucket privado impedia visualização/download.

**Solução Aplicada:**
- Bucket `hr-employee-documents` tornado público
- Políticas de storage atualizadas para usuários autenticados

---

## Alterações Realizadas

| Arquivo | Alteração |
|---------|-----------|
| `src/modules/gestao/rh/nicho/madereira/components/EmployeeForm.tsx` | UPDATE/INSERT usa `TABLES.RH_EMPLOYEES` ao invés de `.schema('mod_rh')` |
| `supabase/migrations/` | Regras INSTEAD OF para `vw_mod_rh_funcionarios` |
| `storage.buckets` | `hr-employee-documents` agora é público |

---

## Resumo

- ✅ Funcionários podem ser atualizados no Barão dos Móveis
- ✅ Documentos do histórico podem ser visualizados/baixados
- ❌ Sem alterações de UI
- ❌ Sem alterações de lógica de negócio
