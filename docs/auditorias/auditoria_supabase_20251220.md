# Auditoria Supabase - 20/12/2025

## 📋 Resumo Executivo

**Data:** 20/12/2025  
**Projeto:** Corretora Medrado  
**Projeto ID:** `zvunugjoyrppvmmxvfgi`  
**Status:** ✅ Projeto ativo e saudável

## 🔍 Verificações Realizadas

### 1. Estado das Tabelas DOF

**Resultado:** ⚠️ **Tabelas DOF não encontradas no banco de dados**

As tabelas relacionadas ao módulo DOF (Documento de Origem Florestal) ainda não foram criadas:
- `mod_erp_stock_dof_lotes` - ❌ Não existe
- `mod_erp_stock_dof_cargas` - ❌ Não existe
- `mod_erp_stock_dof_saidas` - ❌ Não existe

**Recomendação:** Aplicar as migrações relacionadas ao módulo DOF antes de usar a funcionalidade.

### 2. Migrações Aplicadas

**Total de migrações:** 21

Últimas migrações aplicadas:
- `20251208162941` - `fix_schema_missing_columns_v5`
- `20251208150601` - `create_user_profile_history_table`
- `20251208150535` - `insert_default_access_levels_and_roles`
- `20251208150511` - `create_roles_and_access_levels_tables`

**Observação:** Não há migrações relacionadas ao módulo DOF aplicadas ainda.

## 🔒 Problemas de Segurança Identificados

### ❌ CRÍTICOS (2 problemas)

1. **RLS Desabilitado em Tabelas Públicas**
   - `module_access_rules` - RLS não habilitado
   - `user_roles` - RLS não habilitado
   
   **Impacto:** Alto risco de segurança - dados podem ser acessados sem autenticação
   
   **Remediation:** [Habilitar RLS](https://supabase.com/docs/guides/database/database-linter?lint=0013_rls_disabled_in_public)

### ⚠️ AVISOS (4 problemas)

1. **Funções com Search Path Mutável**
   - `update_updated_at_column`
   - `is_user_admin`
   - `is_user_supervisor`
   - `can_manage_users`
   
   **Impacto:** Risco de segurança - possível injeção de código
   
   **Remediation:** [Definir search_path fixo](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable)

2. **Proteção de Senha Vazada Desabilitada**
   - Supabase Auth não está verificando senhas comprometidas
   
   **Impacto:** Usuários podem usar senhas já vazadas
   
   **Remediation:** [Habilitar proteção](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)

## ⚡ Problemas de Performance Identificados

### ⚠️ AVISOS (Múltiplos problemas)

1. **RLS Policies com Re-avaliação Desnecessária**
   - **Total:** 100+ policies afetadas
   - **Tabelas principais afetadas:**
     - `conversations` (4 policies)
     - `conversation_assignments` (2 policies)
     - `user_settings` (1 policy)
     - `api_keys` (4 policies)
     - `profiles` (4 policies)
     - E muitas outras...
   
   **Problema:** Chamadas `auth.<function>()` sendo re-avaliadas para cada linha
   
   **Solução:** Substituir `auth.uid()` por `(select auth.uid())` nas policies
   
   **Remediation:** [Documentação](https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select)

2. **Múltiplas Policies Permissivas**
   - `conversation_assignments` tem múltiplas policies permissivas para SELECT
   
   **Impacto:** Performance subótima - cada policy deve ser executada
   
   **Remediation:** [Consolidar policies](https://supabase.com/docs/guides/database/database-linter?lint=0006_multiple_permissive_policies)

### ℹ️ INFORMAÇÕES (Múltiplos problemas)

1. **Foreign Keys sem Índices**
   - `campaign_dispatches_history.creative_id`
   - `creative_logs.user_id`
   - `imported_leads.company_id`
   - `imported_leads.negocio_id`
   - `negocios.created_by`
   
   **Impacto:** Performance pode ser impactada em queries de JOIN
   
   **Remediation:** [Adicionar índices](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys)

2. **Índices Não Utilizados**
   - **Total:** 60+ índices não utilizados
   - Alguns exemplos:
     - `idx_negocios_stage`
     - `idx_messages_conversation_id`
     - `idx_conversations_owner`
     - E muitos outros...
   
   **Impacto:** Espaço desperdiçado e overhead em INSERT/UPDATE
   
   **Recomendação:** Avaliar remoção de índices não utilizados após período de observação

## 📊 Estatísticas do Banco

- **Total de tabelas:** 50+
- **Tabelas com RLS habilitado:** 48
- **Tabelas sem RLS:** 2 (crítico)
- **Funções com problemas de segurança:** 4
- **Policies com problemas de performance:** 100+
- **Foreign keys sem índices:** 5
- **Índices não utilizados:** 60+

## ✅ Ações Recomendadas (Prioridade)

### 🔴 ALTA PRIORIDADE

1. **Habilitar RLS nas tabelas públicas**
   ```sql
   ALTER TABLE public.module_access_rules ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
   ```

2. **Corrigir search_path nas funções**
   ```sql
   ALTER FUNCTION update_updated_at_column() SET search_path = public;
   ALTER FUNCTION is_user_admin() SET search_path = public;
   ALTER FUNCTION is_user_supervisor() SET search_path = public;
   ALTER FUNCTION can_manage_users() SET search_path = public;
   ```

3. **Habilitar proteção de senha vazada**
   - Configurar no dashboard do Supabase: Settings > Auth > Password Security

### 🟡 MÉDIA PRIORIDADE

4. **Otimizar RLS Policies**
   - Substituir `auth.uid()` por `(select auth.uid())` em todas as policies
   - Consolidar múltiplas policies permissivas

5. **Adicionar índices em foreign keys**
   ```sql
   CREATE INDEX idx_campaign_dispatches_creative_id ON campaign_dispatches_history(creative_id);
   CREATE INDEX idx_creative_logs_user_id ON creative_logs(user_id);
   CREATE INDEX idx_imported_leads_company_id ON imported_leads(company_id);
   CREATE INDEX idx_imported_leads_negocio_id ON imported_leads(negocio_id);
   CREATE INDEX idx_negocios_created_by ON negocios(created_by);
   ```

### 🟢 BAIXA PRIORIDADE

6. **Avaliar remoção de índices não utilizados**
   - Monitorar por mais tempo antes de remover
   - Alguns podem ser úteis para queries futuras

7. **Aplicar migrações DOF**
   - Aplicar migração `20251220000001_update_dof_lote_current_quantity_trigger.sql`
   - Verificar se há outras migrações DOF pendentes

## 📝 Notas Adicionais

- O projeto está funcional e ativo
- A maioria dos problemas são de otimização e boas práticas
- Os problemas críticos de segurança devem ser corrigidos imediatamente
- As otimizações de performance podem ser feitas gradualmente

## 🔗 Links Úteis

- [Supabase Database Linter](https://supabase.com/docs/guides/database/database-linter)
- [RLS Best Practices](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Performance Optimization](https://supabase.com/docs/guides/database/performance)

---

**Próxima Auditoria Recomendada:** Após correção dos problemas críticos

