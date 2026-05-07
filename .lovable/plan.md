## Botão "Excluir OS" para Admins e Gerentes (Móveis)

### O que vamos fazer
Adicionar um botão **Excluir OS** no rodapé do `MoveisProductionCard`, visível apenas para usuários com papel administrativo ou gerencial. A exclusão remove a Ordem de Serviço de produção (e suas dependências: itens e etapas).

### Onde
Arquivo único: `src/modules/operacional/producao/nicho/moveis/components/MoveisProductionCard.tsx`

### Detalhes técnicos

1. **Controle de acesso** (frontend)
   - Importar `useUserRole` de `@/core/modules/users/hooks/useUserRole`.
   - Mostrar o botão apenas quando `isAdmin === true` OU `role` começar com `gerente_` (cobre `gerente_geral`, `gerente_comercial`, `gerente_producao` etc.) — inclui `superadmin` via `isAdmin`.

2. **Botão**
   - Variante `destructive` (vermelho), ícone `Trash2`, label `Excluir OS`.
   - Posicionado no rodapé ao lado de "Imprimir OS".
   - `AlertDialog` (shadcn) para confirmação: "Tem certeza? Esta ação remove a OS, seus produtos e etapas. Não pode ser desfeita."

3. **Exclusão (Supabase)**
   - Ordem (defensiva, caso não haja cascade):
     1. `delete from mod_production_order_steps where order_id = :id`
     2. `delete from mod_production_order_items where order_id = :id`
     3. `delete from mod_production_orders where id = :id`
   - Em sucesso: `toast.success("OS excluída")`, invalidar `["moveis-production-orders"]` e `["moveis-order-items", id]`, chamar `onRefresh()`.
   - Em erro: `toast.error` com a mensagem.

4. **RLS**
   - As tabelas já têm `hub_isolation` permitindo `ALL` para usuários da empresa e admins/superadmins via `core.profiles`. Gerentes da empresa atual já passam pela política de empresa. Nenhuma migração é necessária — apenas escondemos o botão na UI.

### Escopo
- **Apenas Móveis.** Madeiras não é alterado (regra de congelamento Móveis aplica somente a edits estruturais do nicho; este é um acréscimo isolado dentro do próprio módulo Móveis na pasta `nicho/moveis`).
- Sem mudanças em banco, types, hooks ou outros componentes.
