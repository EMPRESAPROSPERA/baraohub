## Causa raiz

O erro `relation "public.user_roles" does not exist` acontece porque a tabela `public.user_roles` foi renomeada para `core.user_roles_legacy` numa migração recente (limpeza do fluxo de exclusão de usuário), **mas 6 funções SECURITY DEFINER ainda referenciam o nome antigo**:

- `public.has_role(uuid, app_role)`
- `public.get_current_user_role()`
- `public.is_manager_user()`
- `public.can_view_profile(uuid, uuid)`
- `public.can_manage_categories()`
- `public.sync_user_role()` (trigger)

Quando o front chama `finalize_moveis_quote` para converter orçamento em pedido, o RPC (ou uma policy RLS acionada pelo INSERT em `mod_production.orders` / `mod_finance.cash_entries`) chama uma dessas funções e explode com o erro do print.

Isso não é bug do Móveis — é uma referência quebrada de infraestrutura de permissão que afeta qualquer operação que toque essas funções. Está congelado o **código** do Móveis, não o banco compartilhado.

## Correção (1 migração, cirúrgica)

Recriar `public.user_roles` como **view** sobre `core.user_roles_legacy`, expondo exatamente as colunas que as 6 funções esperam (`user_id`, `role`, e as auxiliares `id`, `created_at`, `role_name`). Isso restaura todas as funções sem tocar em nenhuma delas nem em RLS de outros módulos.

```sql
CREATE VIEW public.user_roles
WITH (security_invoker = on) AS
SELECT id, user_id, role, role_name, created_at, updated_at
FROM core.user_roles_legacy;

GRANT SELECT ON public.user_roles TO authenticated, service_role;
```

Por que view e não recriar tabela:
- Zero risco de dessincronizar dados (a tabela real continua em `core.user_roles_legacy`, que já é escrita pelo trigger `sync_user_role` e pelas telas de admin).
- `security_invoker = on` mantém as RLS de `core.user_roles_legacy` respeitadas.
- Não precisa alterar as 6 funções nem as policies existentes.

## Escopo — o que NÃO será alterado

- Nada em `src/modules/comercial/vendas/nicho/madereira/` (código do Móveis intacto).
- Nada em `mod_crm`, `mod_production`, `mod_finance` (tabelas e triggers do fluxo de conversão intactos).
- Nenhuma função existente é redefinida — só recriação da view `public.user_roles`.
- Nenhum GRANT existente é revogado.

## Validação após aplicar

1. Você tenta converter novamente o ORC-2026-MRPCNIK0 (Rafael Oscar) → deve concluir sem erro.
2. Confiro no banco que a OS foi criada em `mod_production.orders` e o lançamento em `mod_finance.cash_entries` para esse orçamento.
3. Testo `SELECT public.get_current_user_role()` e `SELECT public.has_role(auth.uid(), 'admin')` para garantir que voltaram a funcionar.

## Impacto colateral esperado

Positivo — outras telas que dependem dessas funções (permissões de perfil, categorias de produto, gerentes) provavelmente também estavam quebradas silenciosamente e voltarão a funcionar. Se você já notou algo estranho em permissões nos últimos dias, avise que investigo junto.
