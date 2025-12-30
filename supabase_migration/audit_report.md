# Relatório de Auditoria de Migração

## 1. Componentes Detectados (Obrigatório Migrar)
- **Tabelas e Dados:** ~50 tabelas identificadas (Schema Public).
- **Políticas RLS:** Confirmado. Todas as políticas de segurança foram detectadas e estão incluídas no dump do schema.
- **Gatilhos (Triggers):** Confirmado. Todos os triggers de automação do banco estão incluídos.
- **Auth:** 15 usuários ativos detectados.
- **Cron Jobs (pg_cron):** Nenhum job detectado. Não é necessário migrar.
- **Extensions:**
  - `uuid-ossp` (Gerador de UUID)
  - `pg_graphql` (API GraphQL)
  - `supabase_vault` (Cofre de segredos)
  - *Nota: Estas extensões DEVEM ser ativadas no novo projeto antes da restauração.*

- **Edge Functions (NÃO incluídas no dump padrão):**
  - `audit-logger`
  - `user-management`
  - `financial-assistant`
  - `marketing-tracker`
  - `n8n-webhook`
  - `resend-employee-credentials`
  - `create-employee-user`
  - `evo-proxy`
  - `n8n-proxy-webhook`
  - *Atenção: Adicionei instruções para baixar esses códigos na pasta de backup.*

## 2. Riscos e Alertas (Auditados)
- **Views com Security Definer:** As views `vw_clientes`, `v_security_audit`, e `v_performance_table_cache_hit` estão configuradas como `SECURITY DEFINER`. 
  - *Risco:* Podem falhar na restauração se o proprietário original não for o mesmo usuário do novo banco.
  - *Solução:* O guia de restauração foi atualizado para tratar isso.
- **Search Path:** Diversas funções não possuem `search_path` definido. Isso pode causar erros de "objeto não encontrado" durante a migração lógica.

## 3. Storage
- O projeto possui configurações de armazenamento que não são migradas via SQL. Os arquivos físicos devem ser baixados via script ou painel.

## 4. Status dos Scripts
- [OK] `run_backup.ps1` (Banco de Dados)
- [NOVO] Instruções de backup para Edge Functions adicionadas.
- [OK] `restore_guide.md` atualizado com alertas de Extensions e Security.
