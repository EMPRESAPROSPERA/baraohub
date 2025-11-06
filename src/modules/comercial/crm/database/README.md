# Database - CRM (Customer Relationship Management)

## Visão Geral

O módulo CRM gerencia funis de vendas, negócios, empresas/clientes e todo o processo comercial. É um dos módulos core do sistema Comercial.

## Tabelas Criadas

### Principais

- `funnels` - Funis de vendas (pipelines)
- `funnel_stages` - Etapas dos funis
- `companies` - Empresas e clientes
- `negocios` - Negócios/deals (arquitetura legada)
- `deals` - Negócios/deals (nova arquitetura unificada)
- `dados_proposta_cliente` - Dados detalhados de propostas

### Auxiliares

- `activity_log` - Histórico de atividades nos negócios
- `tasks` - Tarefas relacionadas a negócios
- `scheduled_contacts` - Contatos agendados
- `import_stage_mapping` - Mapeamento de etapas para importação

## Tabelas Usadas (de outros módulos)

- `profiles` (Core) - Para user_id, created_by, assigned_to
- `auth.users` (Core) - Autenticação base

## Dependências

Este módulo requer:

1. ✅ **Core** - Autenticação e usuários (`profiles`, `auth.users`)
2. ❌ Nenhum outro módulo

**O CRM é independente e pode ser instalado sozinho após o Core.**

## Arquitetura Dual

O CRM atualmente suporta duas arquiteturas:

### Arquitetura Legada

- Tabela: `negocios`
- Tabela auxiliar: `dados_proposta_cliente` (relacionamento 1:1)
- Status: Mantida para compatibilidade

### Nova Arquitetura (Recomendada)

- Tabela: `deals` (unificada)
- Campos JSON para dados de cliente e proposta
- Status: Em migração gradual

**Recomendação para novos projetos**: Use apenas `deals` (nova arquitetura).

## Instalação

Execute os scripts na seguinte ordem:

1. **`schema.sql`** - Criar todas as tabelas e índices (5-10 min)
2. **`triggers.sql`** - Criar functions e triggers (1-2 min)
3. **`rls-policies.sql`** - Aplicar Row Level Security (2-3 min)
4. **`seed.sql`** - Inserir dados iniciais (opcional, 1 min)

**Tempo total**: ~10-15 minutos

## Validação Pós-Instalação

```sql
-- 1. Verificar que todas as tabelas existem
SELECT tablename FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN (
  'funnels', 'funnel_stages', 'companies', 
  'negocios', 'deals', 'dados_proposta_cliente',
  'activity_log', 'tasks', 'scheduled_contacts'
);
-- Deve retornar 9 tabelas

-- 2. Verificar RLS está habilitado
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('funnels', 'funnel_stages', 'negocios', 'deals', 'companies')
AND rowsecurity = true;
-- Todas devem ter rowsecurity = true

-- 3. Verificar foreign keys
SELECT 
  tc.table_name, 
  kcu.column_name,
  ccu.table_name AS foreign_table_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN ('funnels', 'funnel_stages', 'negocios', 'deals');

-- 4. Testar criação de funil padrão
INSERT INTO funnels (name, description, type, user_id)
VALUES ('Funil Teste', 'Teste de instalação', 'corporate', auth.uid())
RETURNING id;
-- Deve retornar um UUID
```

## Dados Iniciais (Seed)

O módulo CRM **requer** pelo menos um funil para funcionar. O script `seed.sql` cria:

- 1 funil padrão "Consórcio Corporativo"
- 7 etapas padrão (Lead, Contato, Negociação, Proposta, Fechamento, Ganho, Perdido)

## Referências no Código

### Hooks Principais

- `src/modules/comercial/crm/hooks/useFunnels.ts` - Gestão de funis
- `src/modules/comercial/crm/hooks/useFunnelStages.ts` - Gestão de etapas
- `src/modules/comercial/crm/hooks/useNegocios.ts` - CRUD de negócios
- `src/modules/comercial/crm/hooks/useDealActivities.ts` - Atividades

### Services

- `src/modules/comercial/crm/services/DealServiceAdapter.ts` - Adapter entre arquiteturas

### Components

- `src/modules/comercial/crm/components/kanban/CRMKanban.tsx` - Kanban visual
- `src/modules/comercial/crm/components/settings/FunnelManagement.tsx` - Gestão de funis

## Performance

### Índices Críticos

- `idx_funnels_user_id` - Queries por usuário
- `idx_funnels_type` - Filtro por tipo de funil
- `idx_funnel_stages_funnel_id` - Stages por funil
- `idx_negocios_funnel_id` - Negócios por funil
- `idx_negocios_assigned_to` - Negócios por vendedor
- `idx_negocios_stage` - Filtro por etapa
- `idx_companies_user_id` - Empresas por usuário

### Otimizações Aplicadas

- Índices compostos para queries frequentes
- RLS otimizado para não fazer full table scans
- Triggers eficientes com validações mínimas

## Segurança

### RLS Policies Aplicadas

**Funnels:**

- Usuários veem apenas funis corporativos
- Admins veem todos os funis

**Negócios:**

- Usuários veem negócios que criaram ou foram atribuídos
- Usuários com `can_see_all_deals` veem todos
- Admins veem todos

**Companies:**

- Usuários veem empresas relacionadas aos seus negócios
- Admins veem todas

### Functions Seguras

- Todas as operações críticas usam functions com SECURITY DEFINER
- Validações de permissão antes de modificar dados
- Audit logging de todas as ações

## Migração de Projeto

Para copiar este módulo para um novo projeto:

1. Copiar `src/modules/comercial/crm/` para o novo projeto
2. Executar scripts de BD na ordem especificada
3. Configurar variáveis de ambiente (Supabase URL e Keys)
4. Validar instalação com queries de teste
5. Popular dados iniciais com seed.sql

## Troubleshooting

### Erro: "relation funnels does not exist"

- **Causa**: schema.sql não foi executado
- **Solução**: Execute `schema.sql`

### Erro: "permission denied for table funnels"

- **Causa**: RLS policies não aplicadas ou usuário sem permissão
- **Solução**: Execute `rls-policies.sql` e verifique role do usuário

### Negócios não aparecem no Kanban

- **Causa**: Negócios podem estar em funil diferente ou usuário sem permissão
- **Solução**: Verificar `funnel_id` e permissão `can_access_crm`

---

**Versão**: 2.0  
**Última Atualização**: 10 de Outubro de 2025  
**Mantido por**: Equipe Comercial
