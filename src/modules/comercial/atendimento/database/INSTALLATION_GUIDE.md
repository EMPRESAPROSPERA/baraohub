# 📦 Guia de Instalação - Módulo de Atendimento

## Pré-requisitos

- ✅ Supabase configurado
- ✅ PostgreSQL 14+
- ✅ Acesso ao Supabase SQL Editor ou CLI
- ✅ Usuário com permissões de CREATE TABLE e CREATE POLICY

---

## 🚀 Instalação Rápida (Via MCP - Recomendado)

Se você tem acesso ao MCP do Supabase, todas as migrations podem ser aplicadas automaticamente:

```bash
# O sistema já aplicou automaticamente a Migration 015
# Status: ✅ APLICADA COM SUCESSO
```

**Migrations já aplicadas:**
- ✅ `015_add_import_progress_fields.sql` - Campos de progresso em tempo real

---

## 📋 Instalação Manual (Passo a Passo)

### 1. Executar Migrations em Ordem

Copie e cole cada SQL no **Supabase SQL Editor** na ordem indicada:

```bash
# Navegue até a pasta de migrations
cd src/modules/comercial/atendimento/database/migrations/

# Execute em ordem:
1. 001_atendimento_schema.sql           (10-15 min) ⭐ Base
2. 002_atendimento_rls.sql             (2-3 min)   ⭐ Segurança
3. 003_atendimento_extended.sql        (5-7 min)   ⭐ Tabelas extras
4. 004_atendimento_optional.sql        (3-5 min)   Opcional
5. 005_atendimento_extended_rls.sql    (2-3 min)   ⭐ Segurança
6. 005_n8n_setup_tracking.sql          (3-5 min)   ⭐ N8N Setup
7. 006_fix_instance_key_fields.sql     (1 min)     Correção
8. 007_atendimento_rls_with_scopes.sql (5-7 min)   ⭐ Multi-tenant
9. 007_migrate_evolution_fields_to_ev_prefix.sql (2-3 min) Padronização
10. 008_remove_old_evolution_fields.sql (1 min)     Limpeza
11. 009_n8n_setup_rls.sql              (2-3 min)   ⭐ Segurança N8N
12. 010_fix_connect_status_without_connection.sql (1 min) Correção
13. 011_update_action_type_find_contacts.sql (1 min) Atualização
14. 012_whatsapp_contacts.sql          (3-5 min)   ⭐ Contatos
15. 013_whatsapp_contacts_rls.sql      (2-3 min)   ⭐ Segurança
16. 014_migrate_contacts_to_table.sql  (1-2 min)   ⭐ Migração
17. 015_add_import_progress_fields.sql (1 min)     ⭐ Progresso
```

**⭐ = Essencial** | **Tempo total: ~44-57 minutos**

### 2. Validar Instalação

```sql
-- 1. Verificar todas as tabelas criadas
SELECT tablename 
FROM pg_tables 
WHERE table_schema = 'public' 
  AND tablename LIKE 'mod_comercial_atendimento_%'
ORDER BY tablename;
-- Deve retornar pelo menos 26 tabelas

-- 2. Verificar RLS habilitado
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE table_schema = 'public' 
  AND tablename LIKE 'mod_comercial_atendimento_%'
ORDER BY tablename;
-- Todas devem ter rowsecurity = true

-- 3. Verificar campos de progresso (Migration 015)
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND column_name LIKE 'import_progress%'
ORDER BY column_name;
-- Deve retornar 3 campos: import_progress, import_progress_current, import_progress_total

-- 4. Verificar índices
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename LIKE 'mod_comercial_atendimento_%'
  AND indexname LIKE '%import_progress%';
-- Deve retornar pelo menos 1 índice
```

### 3. Configurar Evolution API

No sistema, vá em:
1. **Configurações → Integrações**
2. Configurar **N8N Webhook**
   - URL: `https://seu-n8n.com/webhook/evolution-setup`
   - API Key (opcional)
3. Salvar configuração

---

## 🔍 Verificação de Saúde

### Após Instalação

Execute este script para verificar se tudo está OK:

```sql
-- Health Check Completo
DO $$
DECLARE
  table_count int;
  policy_count int;
  index_count int;
BEGIN
  -- Contar tabelas
  SELECT COUNT(*) INTO table_count
  FROM pg_tables 
  WHERE table_schema = 'public' 
    AND tablename LIKE 'mod_comercial_atendimento_%';
  
  -- Contar policies
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies 
  WHERE schemaname = 'public' 
    AND tablename LIKE 'mod_comercial_atendimento_%';
  
  -- Contar índices
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes
  WHERE tablename LIKE 'mod_comercial_atendimento_%';
  
  RAISE NOTICE '✅ Health Check:';
  RAISE NOTICE '  Tabelas: % (esperado: 26+)', table_count;
  RAISE NOTICE '  Policies: % (esperado: 50+)', policy_count;
  RAISE NOTICE '  Índices: % (esperado: 30+)', index_count;
  
  IF table_count < 26 THEN
    RAISE WARNING '⚠️  Faltam tabelas! Execute as migrations faltantes.';
  END IF;
  
  IF policy_count < 50 THEN
    RAISE WARNING '⚠️  Faltam policies! Execute as migrations de RLS.';
  END IF;
END $$;
```

---

## 🆘 Troubleshooting

### Erro: "relation does not exist"
- **Causa**: Migration não foi executada
- **Solução**: Execute a migration correspondente

### Erro: "permission denied"
- **Causa**: RLS está bloqueando acesso
- **Solução**: Verifique se as policies foram criadas (migrations 002, 005, 007, 009, 013)

### Erro: "column does not exist: import_progress"
- **Causa**: Migration 015 não foi executada
- **Solução**: Execute `015_add_import_progress_fields.sql`

### Importação lenta (> 1 minuto para 1000 contatos)
- **Causa**: Batch processing não está funcionando
- **Solução**: 
  1. Verificar se a migration 015 foi aplicada
  2. Verificar logs do navegador
  3. Verificar se há índices nas tabelas

### Contatos não aparecem
- **Causa**: Podem estar marcados como inativos
- **Solução**: 
  1. Verificar contador de inativos na UI
  2. Clicar em "Reativar Contatos"
  3. Verificar filtros aplicados

---

## 📚 Próximos Passos

Após instalação:

1. ✅ Configurar N8N Webhook
2. ✅ Criar primeira instância WhatsApp
3. ✅ Testar importação de contatos
4. ✅ Verificar progresso em tempo real
5. ✅ Configurar webhooks (opcional)
6. ✅ Importar mensagens (opcional)

---

## 🔗 Documentação Relacionada

- [README Database](./README.md)
- [Performance Optimizations](./PERFORMANCE_OPTIMIZATIONS.md)
- [Auditoria Completa](./AUDITORIA_COMPLETA.md)
- [README Principal](../README.md)

