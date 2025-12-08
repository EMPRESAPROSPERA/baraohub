# 🚀 Plano de Execução: Replicação MP Consórcio → Baron Hub

**Data:** 2025-12-04  
**Status:** Em Execução

---

## 📋 Resumo Executivo

Replicar **TODAS** as funcionalidades do sistema mp-consorcio no baron-uni-nexus, adaptando para:
- ✅ Padrão `hub_company_id` (multi-tenancy)
- ✅ Estrutura modular do Baron Hub
- ✅ Design system do Baron Hub
- ✅ Contexto de corretora

---

## 🎯 Priorização

### 🔴 Prioridade 1 (Crítico - Implementar Primeiro)
1. **CRM** - Sistema completo de gestão de negócios
2. **Atendimento** - Chat WhatsApp com Evolution API

### 🟡 Prioridade 2 (Importante - Implementar Depois)
3. **Marketing** - Campanhas e criativos
4. **Parceiros** - Sistema de comissões
5. **Pós-venda** - Acompanhamento de clientes

### 🟢 Prioridade 3 (Complementar)
6. **Financeiro** - Transações e relatórios
7. **Dashboard** - Métricas e KPIs
8. **Vendas** - Processo de vendas
9. **Disparo** - Campanhas de mensagens
10. **Indicadores** - Métricas comerciais
11. **Indicações** - Sistema de indicações
12. **Planejamento** - Planejamento estratégico
13. **Integrações** - Gestão de integrações
14. **Gestão** - Configurações gerais

---

## 📝 Detalhamento por Módulo

### 1. CRM (Prioridade 1) 🔴

#### Funcionalidades a Replicar:
- [ ] **RefactoredKanban** - Kanban moderno com drag & drop
- [ ] **Sistema de Funis** - Funis customizáveis por empresa
- [ ] **Estágios** - Estágios de vendas configuráveis
- [ ] **Gestão de Negócios** - CRUD completo
- [ ] **Importação de Leads** - Excel/CSV com validação
- [ ] **Conversão de Leads** - Leads → Negócios
- [ ] **Tarefas e Follow-ups** - Sistema de tarefas
- [ ] **Agendamentos** - ScheduledContacts
- [ ] **Propostas** - Gestão de propostas
- [ ] **Timeline de Atividades** - ActivityTimeline
- [ ] **Tags** - Sistema de tags
- [ ] **Integração Kommo** - Sincronização
- [ ] **Health Check** - Validação de dados
- [ ] **UnifiedClientDetailsModal** - Modal unificado

#### Hooks a Replicar:
- [ ] `useNegociosList` - Listagem otimizada
- [ ] `useNegocio` - Detalhes de negócio
- [ ] `useNegocioMutations` - CRUD mutations
- [ ] `useFunnels` - Gestão de funis
- [ ] `useFunnelStages` - Estágios
- [ ] `useTasks` - Tarefas
- [ ] `useProposals` - Propostas
- [ ] `useActivityLog` - Log de atividades
- [ ] `useExcelLeadImport` - Importação Excel
- [ ] `useCreateNegocioFromConversation` - Criar do chat
- [ ] `useTags` - Tags
- [ ] `useCompanies` - Empresas/clientes

#### Componentes a Replicar:
- [ ] `RefactoredKanban` - Kanban principal
- [ ] `ModernNegocioCard` - Card moderno
- [ ] `KanbanColumn` - Coluna do kanban
- [ ] `KanbanHeader` - Cabeçalho
- [ ] `DealActionsPanel` - Painel de ações
- [ ] `UnifiedClientDetailsModal` - Modal unificado
- [ ] `LeadImportModal` - Importação
- [ ] `CreateNegocioForm` - Formulário
- [ ] `ProposalsManager` - Gestão de propostas
- [ ] `ActivityTimeline` - Timeline
- [ ] `TagManager` - Gestão de tags

#### Adaptações Necessárias:
- ✅ Converter `company_id` → `hub_company_id`
- ✅ Aplicar RLS policies corretas
- ✅ Usar `useCompanyScope()` para empresa atual
- ✅ Adaptar queries para multi-tenancy
- ✅ Usar design tokens do Baron Hub

---

### 2. Atendimento (Prioridade 1) 🔴

#### Funcionalidades a Replicar:
- [ ] **Chat em Tempo Real** - WebSocket/Realtime
- [ ] **Integração Evolution API** - WhatsApp
- [ ] **Segmentação de Conversas** - Filtros e categorias
- [ ] **Assumir Atendimento** - Atribuição de conversas
- [ ] **Resumos Automáticos** - IA para resumos
- [ ] **Vinculação com Empresas** - Link com CRM
- [ ] **Criar Negócios do Chat** - Conversão direta
- [ ] **Fila de Atendimento** - Distribuição inteligente
- [ ] **Mensagens Pendentes** - Queue de mensagens
- [ ] **Histórico Completo** - Timeline de conversas

#### Hooks a Replicar:
- [ ] `useConversations` - Listagem
- [ ] `useConversationActions` - Ações
- [ ] `useAssumeConversation` - Assumir
- [ ] `usePendingMessages` - Pendentes
- [ ] `useUpdateConversationSummary` - Resumos

#### Componentes a Replicar:
- [ ] `ConversationList` - Lista de conversas
- [ ] `MessageList` - Lista de mensagens
- [ ] `BusinessIntegration` - Integração CRM

#### Adaptações Necessárias:
- ✅ Verificar integração Evolution API existente
- ✅ Adaptar para `hub_company_id`
- ✅ Integrar com módulo CRM

---

## 🔄 Processo de Replicação

### Passo 1: Análise
1. Ler arquivo original do mp-consorcio
2. Identificar dependências
3. Mapear para estrutura Baron Hub
4. Identificar adaptações necessárias

### Passo 2: Adaptação
1. Converter `company_id` → `hub_company_id`
2. Aplicar design tokens
3. Ajustar imports para alias `@/`
4. Adaptar queries para multi-tenancy
5. Aplicar RLS policies

### Passo 3: Implementação
1. Criar/atualizar arquivos
2. Testar funcionalidades
3. Validar multi-tenancy
4. Validar design system

### Passo 4: Documentação
1. Atualizar README do módulo
2. Documentar mudanças
3. Criar guias de uso

---

## ⚠️ Regras de Adaptação

### 1. Multi-tenancy
```typescript
// ❌ ERRADO (mp-consorcio)
.eq('company_id', companyId)

// ✅ CORRETO (baron-uni-nexus)
.eq('hub_company_id', companyId)
```

### 2. Design System
```typescript
// ❌ ERRADO
className="bg-blue-500"

// ✅ CORRETO
className="bg-[--color-primary]"
```

### 3. Imports
```typescript
// ❌ ERRADO
import { Button } from '../../../core/ui/library/button'

// ✅ CORRETO
import { Button } from '@/core/ui/library/button'
```

### 4. Hooks de Empresa
```typescript
// ✅ SEMPRE USAR
const { data: companyData } = useCompanyScope();
const companyId = companyData?.companyId;
```

---

## 📊 Progresso

### CRM
- [ ] Análise completa
- [ ] RefactoredKanban
- [ ] Sistema de Funis
- [ ] Hooks principais
- [ ] Componentes principais
- [ ] Testes e validação

### Atendimento
- [ ] Análise completa
- [ ] Integração Evolution
- [ ] Chat em tempo real
- [ ] Hooks principais
- [ ] Componentes principais
- [ ] Testes e validação

---

**Última atualização:** 2025-12-04

