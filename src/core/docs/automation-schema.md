# Core Automation Schema

Este documento descreve o esquema de automação utilizado pelo core, alinhado ao instalador de banco e às últimas migrações.

## Versionamento

- **Prefixo das tabelas:** `core_automation_*` (flows, nodes, connections).
- **Migração de referência:** `20250313000000_rename_automation_tables.sql` renomeia os artefatos legados (`company_n8n_*`) e alinha os FKs para `core_hub_companies`.
- **Compatibilidade:** o instalador do core deve aplicar esta migração ou garantir que o dump inicial já esteja com o novo prefixo para evitar queda de políticas RLS.

## Status e RLS

- Todas as tabelas mantêm **RLS habilitado** após o rename, herdando políticas existentes.
- Coluna `hub_company_id` centraliza o isolamento multi-tenant; índices dedicados dão suporte aos filtros de política e performance.
- Restrições de FK em `nodes` e `connections` usam **cascade** para manter integridade quando um fluxo é removido.

## Estrutura das tabelas

### `core_automation_flows`
- Referência principal para cada fluxo de automação (inclui URLs e credenciais N8N já utilizadas pelo installer).
- Colunas principais: `id`, `hub_company_id`, `n8n_url`, `n8n_api_key`, `workflow_id`, `webhook_url`, `created_at`, `updated_at`.
- Índices: `pkey` em `id` e índice dedicado em `hub_company_id` para consultas multi-tenant.

### `core_automation_nodes`
- Define os nós pertencentes a um fluxo via `flow_id` (FK `ON DELETE CASCADE`).
- Colunas compartilhadas: `id`, `flow_id`, `hub_company_id`, metadados de configuração do nó.
- Índice auxiliar em `hub_company_id` para filtros de política.

### `core_automation_connections`
- Mapeia conexões entre nós (`source_node_id`, `target_node_id`) com deleção em cascata.
- Propaga `hub_company_id` a partir do nó de origem para manter isolamento.
- Índice em `hub_company_id` para leitura eficiente nas políticas de RLS.

## Variáveis e instalador

- O instalador deve preencher `hub_company_id` com a empresa padrão ao criar um fluxo.
- Variáveis sensíveis (como `n8n_api_key`) continuam armazenadas na mesma tabela, sem dependência de `.env`, permitindo carga direta via Supabase seed.
- Para ambientes que reutilizam dumps antigos, executar a migração de rename garante que o loader de automação e os componentes N8N usem a nomenclatura padronizada.
