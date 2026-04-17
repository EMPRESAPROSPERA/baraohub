
The error indicates `mod_comercial_pdf_templates` table doesn't exist (or isn't in public schema cache). Let me investigate.

Tools needed: check the actual table location, the hook that imports, then plan creating the table via migration.

Plan:

## Diagnóstico

A funcionalidade de "Importar Modelo Oficial" tenta gravar em `public.mod_comercial_pdf_templates`, mas a tabela não existe no schema `public` (ou não existe de todo). Por isso o PostgREST retorna "Could not find the table ... in the schema cache".

## Correção

### 1. Criar tabela `public.mod_comercial_pdf_templates` (migração SQL)

Estrutura mínima usada pelo `PDFTemplatesManager` / `useDefaultTemplates`:
- `id uuid PK default gen_random_uuid()`
- `hub_company_id uuid not null`
- `name text not null`
- `description text`
- `type text not null default 'canvas'` (canvas | smart | legacy)
- `category text` (quote | order | invoice)
- `content jsonb not null default '{}'` (estrutura do template editável, incluindo coluna MEDIDA no seed Móveis)
- `is_default boolean default false`
- `created_by uuid`
- `created_at timestamptz default now()`
- `updated_at timestamptz default now()`
- Trigger `updated_at`
- Índices: `(hub_company_id)`, `(hub_company_id, category)`

### 2. RLS (multi-tenant, padrão do projeto)
- Habilitar RLS.
- Policy `ALL` com `hub_company_id IN (select company_id from core.core_user_companies where user_id = auth.uid())` OR superadmin/admin via `core.profiles` (mesmo padrão das outras tabelas `*_hub_isolation`).
- Policy de INSERT exigindo `hub_company_id` válido para o usuário.

### 3. Validar fluxo após criação
- Botão "Importar Padrão Móveis (bordô)" grava o seed com a coluna MEDIDA.
- `useDefaultTemplates` consegue marcar como padrão.
- `QuotationModule.handleGeneratePDF` lê o template default e usa `generatePDFFromTemplate`; sem default, fallback para o oficial hard-coded.

### Escopo preservado
- Apenas criação de tabela + RLS. Sem mudança em código TS. Madeiras e demais módulos intactos.

### Arquivos
- 1 migração SQL nova (criar tabela + RLS + índices + trigger).

### Validação
1. Abrir `/comercial/orcamentos/templates` → clicar "Importar Modelo Oficial" → registro criado sem erro.
2. Editar template → salvar → marcar como padrão.
3. Gerar PDF de orçamento Móveis → conferir alterações refletidas (incluindo coluna MEDIDA).
4. Remover default → gerar PDF → fallback oficial funciona.

### Risco
Baixo. Tabela nova, isolada, sem impacto em dados existentes.
