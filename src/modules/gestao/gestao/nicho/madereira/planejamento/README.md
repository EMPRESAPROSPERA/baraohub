# 📅 Módulo Planejamento

**Versão**: 1.0.0  
**Tipo**: Módulo de Gestão  
**Status**: Ativo

---

## 📝 Descrição

Módulo responsável pelo planejamento estratégico e operacional, permitindo definir metas, criar planos de ação, acompanhar progresso e gerenciar OKRs (Objectives and Key Results).

---

## ✨ Funcionalidades

- 🎯 Definição de metas e objetivos
- 📊 Dashboard de acompanhamento
- ✅ Planos de ação e tasks
- 📈 OKRs (Objectives and Key Results)
- 📅 Timeline e cronogramas
- 👥 Atribuição de responsáveis
- 📝 Notas e documentação
- 🔔 Alertas e notificações de prazos

---

## 🏗️ Estrutura

```
planejamento/
├── config/
│   ├── module.config.ts      # Configuração do módulo
│   ├── menu.config.ts         # Menu de planejamento
│   └── index.ts
│
├── components/
│   ├── CreateGoalModal.tsx          # Modal de criação de meta
│   ├── GoalCard.tsx                 # Card de meta
│   ├── GoalProgress.tsx             # Progresso
│   ├── OKRBoard.tsx                 # Board de OKRs
│   ├── PlanningDashboard.tsx        # Dashboard
│   ├── PlanningTimeline.tsx         # Timeline
│   └── TaskList.tsx                 # Lista de tasks
│
├── hooks/
│   ├── usePlanning.ts               # Hook principal
│   ├── useGoals.ts                  # Metas
│   └── index.ts
│
├── pages/
│   ├── Planejamento.tsx             # Página principal
│   └── index.ts
│
└── README.md                         # Este arquivo
```

---

## 🚀 Como Usar

### Acessar o Módulo

1. No menu lateral, clique em **Planejamento**
2. Visualize o dashboard com metas ativas
3. Crie novas metas através do botão "Nova Meta"
4. Acompanhe o progresso de cada objetivo

### Criar Meta

```typescript
import { useGoals } from '@/modules/planejamento/hooks';

function MyComponent() {
  const { createGoal } = useGoals();
  
  const handleCreate = async () => {
    await createGoal({
      title: 'Aumentar vendas em 20%',
      description: 'Meta trimestral de crescimento',
      type: 'revenue',
      target_value: 120000,
      current_value: 0,
      deadline: '2025-12-31',
      assigned_to: userId,
      status: 'in_progress'
    });
  };
}
```

### Atualizar Progresso

```typescript
import { useGoals } from '@/modules/planejamento/hooks';

function GoalProgress({ goalId }) {
  const { updateGoal } = useGoals();
  
  const handleUpdateProgress = async (newValue: number) => {
    await updateGoal(goalId, {
      current_value: newValue,
      progress_percentage: (newValue / targetValue) * 100
    });
  };
}
```

### Criar OKR

```typescript
import { usePlanning } from '@/modules/planejamento/hooks';

function OKRCreation() {
  const { createOKR } = usePlanning();
  
  const handleCreate = async () => {
    await createOKR({
      objective: 'Melhorar satisfação do cliente',
      key_results: [
        { description: 'NPS acima de 8', target: 8, current: 6.5 },
        { description: 'Tempo de resposta < 2h', target: 120, current: 180 },
        { description: '95% de resoluções no primeiro contato', target: 95, current: 78 }
      ],
      quarter: 'Q4 2025',
      owner: userId
    });
  };
}
```

---

## 🔗 Dependências

### Dependências Permitidas (Core)

- `@/core/auth` - Autenticação de usuários
- `@/core/page-system` - Sistema de páginas
- `@/core/kanban` - Board de OKRs
- `@/integrations/supabase` - Banco de dados
- `@/components/ui/*` - Componentes UI (shadcn)
- `@/shared/utils` - Utilitários compartilhados
- `@/lib/utils` - Utilitários gerais
- `react-query` - Gerenciamento de estado
- `lucide-react` - Ícones
- `date-fns` - Manipulação de datas

### ⚠️ Dependências Cross-Module Detectadas

Durante a auditoria, foram detectadas **7 dependências cross-module**:

- `@/modules/planejamento` - Imports circulares internos (7)

**Status:** Em refatoração para eliminar dependências externas.  
**Prioridade:** Baixa (apenas imports circulares internos)

**Plano de Ação:**
1. Revisar barrel exports (index.ts)
2. Evitar imports circulares entre componentes
3. Extrair types compartilhados para pasta types/
4. Usar composição em vez de herança

---

## 📊 Banco de Dados

### Tabelas Utilizadas

- `planning_goals` - Metas e objetivos
- `planning_okrs` - OKRs
- `planning_key_results` - Key Results
- `planning_tasks` - Tasks e ações
- `planning_milestones` - Marcos importantes

### Schema Simplificado

```sql
-- Tabela de metas
CREATE TABLE planning_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT, -- revenue, growth, quality, etc
  target_value DECIMAL(12,2),
  current_value DECIMAL(12,2) DEFAULT 0,
  progress_percentage DECIMAL(5,2) DEFAULT 0,
  deadline DATE,
  assigned_to UUID REFERENCES profiles(id),
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de OKRs
CREATE TABLE planning_okrs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  objective TEXT NOT NULL,
  quarter TEXT, -- Q1 2025, Q2 2025, etc
  owner_id UUID REFERENCES profiles(id),
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Key Results
CREATE TABLE planning_key_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  okr_id UUID REFERENCES planning_okrs(id),
  description TEXT NOT NULL,
  target_value DECIMAL(12,2),
  current_value DECIMAL(12,2) DEFAULT 0,
  unit TEXT, -- percentage, number, currency, etc
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Tasks
CREATE TABLE planning_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id UUID REFERENCES planning_goals(id),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES profiles(id),
  due_date DATE,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🎯 Roadmap

### Em Desenvolvimento

- [ ] Integração com calendário (Google Calendar, Outlook)
- [ ] Gráficos de burndown e burnup
- [ ] Templates de planos de ação

### Planejado

- [ ] IA para sugestão de metas SMART
- [ ] Análise preditiva de atingimento
- [ ] Integração com ferramentas de projeto (Jira, Trello)
- [ ] Relatórios customizáveis

---

## 📈 Métricas

O módulo rastreia automaticamente:

- Total de metas (ativas, concluídas, atrasadas)
- Taxa de atingimento de metas
- Progresso médio
- OKRs por trimestre
- Tempo médio de conclusão
- Metas por responsável

---

## 🔒 Permissões

- **Vendedores**: Podem visualizar metas atribuídas a eles
- **Gerentes**: Podem criar e gerenciar metas da equipe
- **Admin**: Pode criar OKRs estratégicos e visualizar todos
- **SuperAdmin**: Acesso total + configurações globais

---

## 🎓 Metodologias Suportadas

### OKRs (Objectives and Key Results)
- Definição de objetivos qualitativos
- Key Results quantitativos e mensuráveis
- Acompanhamento por trimestre

### SMART Goals
- **S**pecific (Específico)
- **M**easurable (Mensurável)
- **A**chievable (Alcançável)
- **R**elevant (Relevante)
- **T**ime-bound (Temporal)

### KPIs (Key Performance Indicators)
- Indicadores-chave de performance
- Dashboards de acompanhamento
- Alertas de desvios

---

## 🐛 Troubleshooting

### Meta não atualiza progresso

**Causa:** Valor atual não sendo sincronizado

**Solução:**
1. Verificar se `current_value` está sendo atualizado
2. Verificar cálculo de `progress_percentage`
3. Forçar refresh do cache

### OKR não aparece no board

**Causa:** Filtro de trimestre ou status

**Solução:**
1. Verificar filtro de trimestre selecionado
2. Verificar se status é 'active'
3. Limpar filtros e tentar novamente

---

## 🔄 Changelog

### v1.0.0 (Atual)
- ✅ CRUD de metas e objetivos
- ✅ Sistema de OKRs completo
- ✅ Dashboard de acompanhamento
- ✅ Timeline de progresso
- ✅ Notificações de prazos
- ✅ Atribuição de responsáveis

---

## 📞 Suporte

Para dúvidas ou problemas:

1. Consulte a documentação geral: `docs/MODULOS_INDEX.md`
2. Verifique exemplos: `src/modules/__template__/`
3. Revise o código fonte do módulo

---

**Desenvolvido por:** Equipe de Desenvolvimento  
**Última atualização:** 16/10/2025  
**Versão:** 1.0.0

