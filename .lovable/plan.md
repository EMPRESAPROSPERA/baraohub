
# AUDITORIA CIRÚRGICA: Comercial > Indicadores - Barão dos Móveis (MOVEIS)

## Sumário Executivo

**Diagnóstico Principal:** Os KPIs estão zerados devido a múltiplas causas críticas:
1. **Tabelas Inexistentes:** O hook consulta tabelas que não existem (`chat_messages`, `tasks`)
2. **Colunas Inexistentes:** Filtros aplicados em colunas que não existem (`conv_status`, `owner_id`)
3. **Falta de Filtro por Empresa:** Nenhuma query filtra por `hub_company_id`, retornando dados de todas as empresas ou nenhum
4. **Dados Vazios:** Não existem deals (negócios) cadastrados para MOVEIS - apenas para MADEIRAS

---

## Tabela 1: Raio-X dos KPIs

| KPI | Hook/Função | Fonte (tabela/view) Usada | Fonte CORRETA | Filtros Aplicados | Problema | Causa Raiz |
|-----|-------------|---------------------------|---------------|-------------------|----------|------------|
| **Mensagens Recebidas** | `useIndicadoresData` L78-89 | `chat_messages` | `vw_mod_attendance_messages` | `is_from_me=false`, `created_at` | **Erro 404** - tabela não existe | Tabela `chat_messages` não existe no schema public |
| **Conversas Atuais** | `useIndicadoresData` L96-106 | `TABLES.CHAT_CONVERSATIONS` (`vw_mod_attendance_conversations`) | ✓ Correta | `conv_status`, `created_at` | **Erro 406** - coluna inválida | Coluna `conv_status` não existe (correto: `status`) |
| **Chats sem Resposta** | `useIndicadoresData` L148-149 | `vw_mod_attendance_conversations` | ✓ Correta | `conv_status='pending'` | **Erro 406** | Mesma causa: coluna `conv_status` não existe |
| **Fontes de Lead** | `useIndicadoresData` L187-191 | Dados derivados de mensagens | N/A | Nenhum (hardcoded) | **Sempre zerado** | Depende de mensagensRecebidas que falha |
| **Tempo de Resposta** | `useIndicadoresData` L192-195 | Valor fixo (300s) | N/A | Nenhum | **Sempre 5min** | Valor hardcoded, não calculado |
| **Mais Tempo Esperando** | `useIndicadoresData` L196-198 | Valor fixo (3600s) | N/A | Nenhum | **Sempre 1h** | Valor hardcoded |
| **Leads Ganhos** | `useIndicadoresData` L113-127 | `TABLES.CRM_DEALS` (`vw_mod_comercial_crm_deals`) | ✓ Correta | `stage=won`, `owner_id` | **Zerado** | (1) Não filtra por `hub_company_id` (2) Coluna `owner_id` não existe (correta: `assigned_to`) (3) Não há deals para MOVEIS |
| **Leads Ativos** | `useIndicadoresData` L151-152 | `vw_mod_comercial_crm_deals` | ✓ Correta | `stage not won/lost` | **Zerado** | Mesmas causas de Leads Ganhos |
| **Tarefas** | `useIndicadoresData` L130-144 | `tasks` | `vw_mod_comercial_crm_tasks` | `status`, `created_at` | **Erro 404** | (1) Tabela `tasks` não exposta no schema public (2) `mod_crm.tasks` não tem `hub_company_id` |
| **Propostas Enviadas** | `useIndicadoresData` L214-218 | N/A (hardcoded) | `vw_mod_crm_proposals` | Nenhum | **Zerado** | Não implementado - apenas retorna 0 |
| **Leads Perdidos** | `useIndicadoresData` L153, 167-169 | `vw_mod_comercial_crm_deals` | ✓ Correta | `stage=lost` | **Zerado** | Mesmas causas de Leads Ganhos |
| **Leads sem Tarefas** | `useIndicadoresData` L224-227 | Cálculo derivado | N/A | Depende de leads e tarefas | **Zerado** | Ambos estão zerados |

---

## Tabela 2: Erros do Console (404/406)

| Erro | Request/Endpoint | Origem (arquivo:linha) | Motivo | Impacto | Correção (sem implementar) |
|------|------------------|------------------------|--------|---------|---------------------------|
| **404** | `GET /rest/v1/chat_messages` | `useIndicadoresData.ts:78-89` | Tabela `chat_messages` não existe no schema public | KPIs de mensagens zerados | Substituir `chat_messages` por `TABLES.CHAT_MESSAGES` (`vw_mod_attendance_messages`) |
| **406** | `GET /rest/v1/vw_mod_attendance_conversations?select=conv_status` | `useIndicadoresData.ts:96-106` | Coluna `conv_status` não existe na view | KPIs de conversas zerados | Substituir `conv_status` por `status` |
| **404** | `GET /rest/v1/tasks` | `useIndicadoresData.ts:130-140` | Tabela `tasks` não exposta (está em `mod_crm.tasks` sem view pública) | KPIs de tarefas zerados | Substituir `tasks` por `TABLES.CRM_TASKS` (criar alias em TABLES ou usar `vw_mod_comercial_crm_tasks`) |

---

## Tabela 3: Inconsistências Detectadas

| Tipo | Onde Ocorre | Exemplo | Impacto | Ajuste Recomendado |
|------|-------------|---------|---------|-------------------|
| **Tabela Inexistente** | `useIndicadoresData.ts:78` | `supabase.from('chat_messages')` | 404, query falha silenciosamente | Usar `TABLES.CHAT_MESSAGES` = `vw_mod_attendance_messages` |
| **Tabela Inexistente** | `useIndicadoresData.ts:130` | `supabase.from('tasks')` | 404, query falha | Usar `vw_mod_comercial_crm_tasks` e criar entrada em TABLES |
| **Coluna Inexistente** | `useIndicadoresData.ts:98` | `select('conv_status')` | 406, header incompatível | Mudar para `status` |
| **Coluna Inexistente** | `useIndicadoresData.ts:120` | `.in('owner_id', owners)` | Query não filtra corretamente | Mudar para `assigned_to` |
| **Falta hub_company_id** | `useIndicadoresData.ts:78-140` | Nenhuma query filtra empresa | Retorna dados de todas empresas ou zerado por RLS | Adicionar `.eq('hub_company_id', currentCompanyId)` em todas as queries |
| **Status Inexistente** | `useIndicadoresData.ts:148` | `conv_status === 'assigned'` | Nunca match, sempre 0 | View usa `status` com valores `'pending'`, `'assigned'` - apenas nome da coluna está errado |
| **Dados Ausentes** | Banco de dados | Nenhum deal para MOVEIS | Leads sempre zerados | (1) Criar deals de teste ou (2) Aceitar como comportamento esperado até usuário cadastrar dados |

---

## Verificação de Dados no Banco (MOVEIS)

| Entidade | Tabela/View | Total Registros | Hub Company ID |
|----------|-------------|-----------------|----------------|
| Conversas | `vw_mod_attendance_conversations` | **951** | ✓ Filtrado por MOVEIS |
| Mensagens | `vw_mod_attendance_messages` | **923** | ✓ Filtrado por MOVEIS |
| Deals/Negócios | `vw_mod_comercial_crm_deals` | **0** (2 são de MADEIRAS) | ❌ Nenhum para MOVEIS |
| Propostas | `vw_mod_crm_proposals` | **13** (R$ 68.529,99) | ✓ Filtrado por MOVEIS |
| Tasks | `vw_mod_comercial_crm_tasks` | **0** (tabela sem hub_company_id) | ❌ Não filtrável |

---

## Lista de Prioridades

### P0 - Crítico (Bloqueia Gestão Comercial)

1. **Query para tabela inexistente `chat_messages`** (L78)
   - Arquivo: `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
   - Linha: 78-89
   - Correção: Substituir `'chat_messages'` por `TABLES.CHAT_MESSAGES`

2. **Coluna `conv_status` inexistente** (L98, L148-149)
   - Arquivo: `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
   - Linhas: 98, 148, 149
   - Correção: Substituir `conv_status` por `status`

3. **Query para tabela inexistente `tasks`** (L130)
   - Arquivo: `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
   - Linha: 130-144
   - Correção: Criar constante `CRM_TASKS` em `TABLES` apontando para `vw_mod_comercial_crm_tasks`

4. **Falta filtro `hub_company_id` em TODAS as queries**
   - Arquivo: `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
   - Linhas: 78, 96, 113, 130
   - Correção: Importar `useCompanyScope` e adicionar `.eq('hub_company_id', companyId)` em cada query

### P1 - Alto (Degrada Operação)

5. **Coluna `owner_id` inexistente em deals** (L120)
   - Arquivo: `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
   - Linha: 120
   - Correção: Substituir `owner_id` por `assigned_to`

6. **KPI Propostas Enviadas não implementado** (L214-218)
   - Arquivo: `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
   - Linhas: 214-218
   - Correção: Adicionar query para `vw_mod_crm_proposals` com status='sent' e filtro por `hub_company_id`

7. **Tabela `mod_crm.tasks` não tem coluna `hub_company_id`**
   - Local: Schema do banco de dados
   - Correção: Migração SQL para adicionar coluna `hub_company_id` à tabela `mod_crm.tasks` (requer análise de FK e RLS)

---

## Conclusão

A auditoria identificou que **100% dos KPIs zerados** são causados por problemas de código e schema, não por falta de dados (exceto deals que realmente não existem para MOVEIS). Os dados de conversas (951) e mensagens (923) e propostas (13) EXISTEM no banco, mas não são recuperados devido aos erros acima.

**Arquivos afetados exclusivamente no escopo Comercial > Indicadores:**
- `src/modules/gestao/indicadores/nicho/madereira/hooks/useIndicadoresData.ts`
- `src/core/utils/supabase-tables.ts` (adicionar constante `CRM_TASKS`)

**Migração SQL necessária (documentar, não executar):**
```sql
-- P1: Adicionar hub_company_id à tabela tasks para permitir filtro por empresa
ALTER TABLE mod_crm.tasks ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core.hub_companies(id);
```
