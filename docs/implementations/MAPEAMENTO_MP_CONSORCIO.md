# 📋 Mapeamento Completo: MP Consórcio → Baron Hub

**Data:** 2025-12-04  
**Objetivo:** Replicar todas as funcionalidades do sistema mp-consorcio no baron-uni-nexus

---

## 🎯 Visão Geral

O sistema mp-consorcio possui **14 módulos principais** que precisam ser replicados/adaptados para o contexto de corretora no baron-uni-nexus.

---

## 📊 Módulos a Replicar

### 1. **CRM (Comercial/CRM)** ⚠️ CRÍTICO
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/comercial/crm/`

**Funcionalidades:**
- ✅ Kanban de negócios (RefactoredKanban)
- ✅ Gestão de funis customizáveis
- ✅ Estágios de vendas
- ✅ Gestão de empresas/clientes
- ✅ Tarefas e follow-ups
- ✅ Agendamentos (ScheduledContacts)
- ✅ Propostas (Proposals)
- ✅ Timeline de atividades
- ✅ Importação de leads (Excel/CSV)
- ✅ Conversão de leads em negócios
- ✅ Integração com Kommo
- ✅ Health check de negócios
- ✅ Sincronização de estágios
- ✅ Tags e categorização

**Hooks principais:**
- `useNegocios` - Listagem e gestão de negócios
- `useNegocio` - Detalhes de um negócio
- `useFunnels` - Gestão de funis
- `useFunnelStages` - Estágios do funil
- `useTasks` - Tarefas
- `useProposals` - Propostas
- `useActivityLog` - Log de atividades
- `useExcelLeadImport` - Importação Excel
- `useCreateNegocioFromConversation` - Criar negócio do chat

**Componentes principais:**
- `RefactoredKanban` - Kanban principal
- `ModernNegocioCard` - Card de negócio
- `DealActionsPanel` - Painel de ações
- `UnifiedClientDetailsModal` - Modal unificado de cliente
- `LeadImportModal` - Importação de leads
- `CreateNegocioForm` - Formulário de criação

**Status no Baron Hub:** 
- ❌ Não existe módulo CRM dedicado
- ✅ Existe módulo comercial em `src/modules/comercial/crm/nicho/madereira/comercial/`

**Ação:** Criar módulo completo ou adaptar existente

---

### 2. **Atendimento (Comercial/Atendimento)** ⚠️ CRÍTICO
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/comercial/atendimento/`

**Funcionalidades:**
- ✅ Chat em tempo real
- ✅ Integração WhatsApp (Evolution API)
- ✅ Segmentação de conversas
- ✅ Assumir atendimento
- ✅ Resumos automáticos (IA)
- ✅ Vinculação com empresas
- ✅ Criar negócios do chat
- ✅ Fila de atendimento
- ✅ Mensagens pendentes
- ✅ Histórico completo

**Hooks principais:**
- `useConversations` - Listagem de conversas
- `useConversationActions` - Ações nas conversas
- `useAssumeConversation` - Assumir conversa
- `usePendingMessages` - Mensagens pendentes
- `useUpdateConversationSummary` - Atualizar resumo

**Componentes principais:**
- `ConversationList` - Lista de conversas
- `MessageList` - Lista de mensagens
- `BusinessIntegration` - Integração com negócios

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/plataforma/atendimento/_base/whatsapp-live/`

**Ação:** Comparar e replicar funcionalidades faltantes

---

### 3. **Marketing** ⚠️ IMPORTANTE
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/marketing/`

**Funcionalidades:**
- ✅ Campanhas de marketing
- ✅ Gestão de criativos
- ✅ Integração Meta Ads
- ✅ Integração Google Ads
- ✅ Analytics e métricas
- ✅ A/B Testing
- ✅ Templates de campanha

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/comercial/marketing/nicho/madereira/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 4. **Parceiros** ⚠️ IMPORTANTE
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/parceiros/`

**Funcionalidades:**
- ✅ Gestão de parceiros
- ✅ Sistema de comissões
- ✅ Contratos e documentos
- ✅ Dashboard de performance
- ✅ Relatórios financeiros
- ✅ Histórico de pagamentos

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/gestao/parceiros/nicho/madereira/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 5. **Pós-venda**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/pos-venda/`

**Funcionalidades:**
- ✅ Acompanhamento de clientes
- ✅ Gestão de contratos
- ✅ Cobrança e parcelas
- ✅ Eventos e follow-ups
- ✅ Histórico de interações

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/comercial/pos-venda/nicho/madereira/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 6. **Financeiro**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/financeiro/`

**Funcionalidades:**
- ✅ Transações financeiras
- ✅ Categorias financeiras
- ✅ Centros de custo
- ✅ Relatórios financeiros
- ✅ Métricas e KPIs
- ✅ Exportação Excel

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/financeiro/financeiro/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 7. **Dashboard**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/dashboard/`

**Funcionalidades:**
- ✅ Métricas gerais
- ✅ KPIs principais
- ✅ Gráficos e visualizações
- ✅ Exportação de dados
- ✅ Filtros e segmentação

**Status no Baron Hub:**
- ✅ Existe módulo Home em `src/modules/plataforma/home/_base/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 8. **Vendas**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/comercial/vendas/`

**Funcionalidades:**
- ✅ Gestão de vendas
- ✅ Processo de venda
- ✅ Conversão de leads
- ✅ Pipeline de vendas

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/comercial/vendas/nicho/madereira/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 9. **Disparo**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/comercial/disparo/`

**Funcionalidades:**
- ✅ Disparo de mensagens
- ✅ Campanhas de disparo
- ✅ Templates de mensagem
- ✅ Agendamento de disparos

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/comercial/disparo/_base/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 10. **Indicadores**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/comercial/indicadores/`

**Funcionalidades:**
- ✅ Indicadores de performance
- ✅ Métricas comerciais
- ✅ Relatórios customizados
- ✅ Dashboards de indicadores

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/gestao/indicadores/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 11. **Indicações**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/indicacoes/`

**Funcionalidades:**
- ✅ Gestão de indicações
- ✅ Sistema de recompensas
- ✅ Rastreamento de indicações
- ✅ Relatórios de indicações

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/comercial/indicacoes/_base/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 12. **Planejamento**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/planejamento/`

**Funcionalidades:**
- ✅ Planejamento estratégico
- ✅ Metas e objetivos
- ✅ Acompanhamento de planejamento
- ✅ Relatórios de planejamento

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/gestao/gestao/nicho/madereira/planejamento/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 13. **Integrações**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/integracoes/`

**Funcionalidades:**
- ✅ Gestão de integrações
- ✅ Configuração de APIs
- ✅ Webhooks
- ✅ Sincronização de dados

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/plataforma/integracoes/nicho/madereira/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

### 14. **Gestão**
**Localização:** `_lab/sistemas-referencia/mp-consorcio/src/modules/gestao/`

**Funcionalidades:**
- ✅ Gestão geral do sistema
- ✅ Configurações
- ✅ Segurança
- ✅ Health dashboard

**Status no Baron Hub:**
- ✅ Existe módulo em `src/modules/gestao/gestao/nicho/madereira/`

**Ação:** Comparar e adicionar funcionalidades faltantes

---

## 🔄 Padrões de Migração

### 1. **Estrutura de Arquivos**
- Manter estrutura modular: `src/modules/[sistema]/[area]/[modulo]/`
- Seguir padrão: `components/`, `hooks/`, `pages/`, `config/`, `types/`

### 2. **Multi-tenancy**
- ✅ TODAS as queries devem usar `hub_company_id`
- ✅ Aplicar RLS policies corretas
- ✅ Usar `useCompanyScope()` para empresa atual

### 3. **Design System**
- ✅ Usar design tokens (`bg-[--color-primary]`)
- ✅ Usar `useTheme()` e `useSemanticColor()`
- ❌ NUNCA hardcode cores

### 4. **Imports**
- ✅ Sempre usar alias `@/`
- ❌ NUNCA usar `../../../`

### 5. **Nomenclatura**
- ✅ Componentes: PascalCase.tsx
- ✅ Hooks: camelCase.ts (prefixo 'use')
- ✅ Pastas: kebab-case
- ✅ Tabelas SQL: snake_case com prefixo

---

## 📝 Plano de Execução

### Fase 1: Análise Completa (Em andamento)
- [x] Mapear todos os módulos
- [ ] Analisar cada módulo em detalhes
- [ ] Identificar funcionalidades únicas
- [ ] Mapear dependências

### Fase 2: CRM (Prioridade 1)
- [ ] Replicar RefactoredKanban
- [ ] Replicar hooks de negócios
- [ ] Replicar sistema de funis
- [ ] Replicar importação de leads
- [ ] Adaptar para hub_company_id

### Fase 3: Atendimento (Prioridade 1)
- [ ] Comparar funcionalidades
- [ ] Replicar funcionalidades faltantes
- [ ] Integrar com Evolution API
- [ ] Adaptar para hub_company_id

### Fase 4: Outros Módulos (Prioridade 2)
- [ ] Marketing
- [ ] Parceiros
- [ ] Pós-venda
- [ ] Financeiro
- [ ] Dashboard
- [ ] Demais módulos

### Fase 5: Testes e Validação
- [ ] Testar todas as funcionalidades
- [ ] Validar multi-tenancy
- [ ] Validar RLS policies
- [ ] Validar design system

---

## ⚠️ Pontos de Atenção

1. **Multi-tenancy:** TODAS as queries devem usar `hub_company_id`
2. **RLS Policies:** Verificar e criar policies corretas
3. **Design System:** Manter consistência visual
4. **Performance:** Otimizar queries e componentes
5. **Documentação:** Documentar todas as mudanças

---

**Última atualização:** 2025-12-04

