# Módulo Comercial (Super Módulo Guarda-chuva)

## Visão Geral

O **Módulo Comercial** é um super módulo guarda-chuva que agrupa todas as funcionalidades relacionadas à área comercial do sistema.

## Estrutura

```plaintext
src/modules/comercial/
├── config/              # Configuração e menu do super módulo
├── crm/                 # Submódulo CRM
├── atendimento/         # Submódulo Atendimento
├── vendas/              # Submódulo Vendas
├── disparo/             # Submódulo Disparo em Massa
├── indicadores/         # Submódulo Indicadores
└── shared/              # Recursos compartilhados entre submódulos
```

## Submódulos

### 1. CRM

Gestão completa de funis e negócios (deals):

- **Componentes**: Kanban, Cartões de negócio, Gestão de funis
- **Hooks**: useFunnels, useFunnelStages, useDealActivities
- **Services**: DealServiceAdapter
- **Páginas**: CRMPage, CRMSettings

### 2. Atendimento

Atendimento em tempo real via WhatsApp:

- **Componentes**: Chat, Lista de conversas, Mensagens
- **Hooks**: useConversations, useMessages
- **Services**: ConversationService, MessageService
- **Páginas**: AtendimentoLive

### 3. Vendas

Dashboard e gestão de vendas:

- **Páginas**: VendasPage

### 4. Disparo em Massa

Envio de mensagens em massa via WhatsApp:

- **Páginas**: DisparoPage

### 5. Indicadores

Métricas e indicadores de performance comercial:

- **Páginas**: IndicadoresPage

## Uso

### Importar do CRM

```typescript
import { CRMKanban, useFunnels } from '@/modules/comercial/crm';
```

### Importar do Atendimento

```typescript
import { ConversationChat } from '@/modules/comercial/atendimento/components';
```

### Importar Recursos Compartilhados

```typescript
import { ComercialCard } from '@/modules/comercial/shared/components';
```

## Rotas

As rotas do módulo comercial seguem o padrão:

- `/crm` - CRM
- `/comercial/atendimento-live` - Atendimento Live
- `/comercial/vendas` - Vendas
- `/comercial/disparo` - Disparo em Massa
- `/comercial/indicadores` - Indicadores

## Permissões

O acesso ao módulo comercial requer:

- `can_access_crm: true`
- Não ser usuário de marketing ou parceiro

Cada submódulo pode ter suas próprias verificações de permissão adicionais.

## Desenvolvimento

Para adicionar um novo submódulo:

1. Criar diretório `src/modules/comercial/[nome]/`
2. Seguir estrutura: `components/`, `hooks/`, `services/`, `pages/`
3. Criar `index.ts` para exports
4. Atualizar menu em `config/menu.config.ts`
5. Adicionar rotas no `App.tsx`

## Manutenção

Este módulo segue o padrão de **Super Módulo Guarda-chuva**, onde:

- Cada submódulo é independente mas relacionado
- Código compartilhado vai em `shared/`
- Menu hierárquico reflete a estrutura
- Imports facilitados via index.ts
