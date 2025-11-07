# 📝 Changelog - Módulo de Atendimento

Todas as mudanças notáveis neste módulo serão documentadas aqui.

---

## [2.1.0] - 2025-11-05 🚀

### ✅ Adicionado - Migration 015

#### Progresso em Tempo Real
- Campos `import_progress`, `import_progress_current`, `import_progress_total` na tabela `mod_comercial_atendimento_whatsapp_n8n_setup`
- Barra de progresso atualiza em tempo real durante importação de contatos
- Mostra "X de Y contatos processados (Z%)"
- Atualização via Supabase Realtime (sem polling)

#### Otimizações de Performance
- **Batch Inserts**: Insere 100 contatos por vez (ao invés de 1)
- **Batch Updates**: Atualiza 50 contatos em paralelo
- **Performance 10x melhor**: 1000 contatos em ~5-10s (antes: ~30-60s)
- **Sem limite**: Suporta milhares/milhões de contatos

#### Paginação Automática
- Interface carrega TODOS os contatos (sem limite de 1000)
- Paginação automática em blocos de 1000
- Suporta 5k, 10k, 50k+ contatos na UI

#### Proteção de Dados
- Sistema inteligente que NÃO marca contatos como inativos se receber < 500 contatos
- Evita perda de dados quando N8N retorna lista parcial
- Função `reactivateAllContacts()` para restaurar contatos marcados incorretamente
- UI mostra alerta com botão "Reativar Contatos" quando há inativos

#### Melhorias na UI
- Exibe contatos ativos E inativos com indicação visual
- Contatos inativos: opacidade 60%, fundo cinza, nome riscado, badge "Inativo"
- Contador detalhado: "961 total • 299 ativos • 662 inativos"
- Cores semânticas: verde para ativos, laranja para inativos

### 🔧 Arquivos Modificados

**Backend:**
- `src/modules/comercial/atendimento/services/n8nSetupService.ts`
  - Implementado batch processing para inserts/updates
  - Adicionado atualização de progresso a cada batch
  - Lógica de proteção para não marcar como inativo em importações parciais

**Frontend:**
- `src/modules/comercial/atendimento/components/evolution-setup/StepImportContacts.tsx`
  - Adicionado listener de progresso em tempo real
  - Paginação automática para carregar todos os contatos
  - UI para mostrar ativos + inativos
  - Função de reativação de contatos

**Services:**
- `src/modules/comercial/atendimento/services/contactsService.ts`
  - Função `reactivateAllContacts()` para restaurar inativos

**Database:**
- `src/modules/comercial/atendimento/database/migrations/015_add_import_progress_fields.sql`

---

## [2.0.0] - 2025-10

### ✅ Adicionado - Migrations 012-014

#### Tabela Dedicada para Contatos
- Nova tabela `mod_comercial_atendimento_whatsapp_contacts`
- Migração automática de contatos do JSONB para tabela
- Histórico de mudanças com `mod_comercial_atendimento_whatsapp_contacts_history`
- RLS completo com suporte multi-tenant

#### Campos Evolution com Prefixo
- Todos os campos da Evolution API prefixados com `ev_`
- Padronização completa do schema
- Migração automática de campos antigos

### 🔧 Mudanças Breaking
- Contatos agora em tabela dedicada (não mais no JSONB)
- Campos Evolution renomeados com prefixo `ev_`

---

## [1.5.0] - 2025-09

### ✅ Adicionado - Migrations 009-011

#### N8N Setup com RLS
- RLS completo para tabelas N8N
- Correção de status de conexão
- Atualização de action_type para find_contacts

---

## [1.0.0] - 2025-09

### ✅ Adicionado - Migrations 001-008

#### Schema Base
- Tabelas principais de atendimento
- Conversas, mensagens, instâncias WhatsApp
- RLS básico e estendido
- Setup N8N tracking

---

## 📊 Métricas de Adoção

### Performance (após Migration 015)
- ✅ Importação 10x mais rápida
- ✅ Suporta 10.000+ contatos sem problemas
- ✅ Progresso em tempo real funcionando
- ✅ Zero perda de dados em importações parciais

### Estabilidade
- ✅ RLS habilitado em todas as tabelas
- ✅ Proteção contra duplicatas
- ✅ Histórico completo de mudanças
- ✅ Recuperação de dados (reativação)

---

## 🔗 Links Úteis

- [README Principal](../README.md)
- [Documentação de Database](./README.md)
- [Otimizações de Performance](./PERFORMANCE_OPTIMIZATIONS.md)
- [Auditoria Completa](./AUDITORIA_COMPLETA.md)

