import React from 'react';
import { StandardPage, TabPageSystem, createStructuredTab, createColumn } from '@/core/modules/page-system';
import { Bug, Settings, Database, Activity, Zap, Users, BarChart3, FileText } from 'lucide-react';

// ============================================================================
// EXEMPLO DE PÁGINA COM ABAS PADRONIZADAS
// ============================================================================

// Componente de exemplo para uma coluna
const StatsCard: React.FC<{ title: string; value: string; subtitle: string; color: string }> = ({ 
  title, 
  value, 
  subtitle, 
  color 
}) => (
  <div className={`p-4 rounded-lg border border-${color}-200 dark:border-${color}-700 bg-${color}-50 dark:bg-${color}-900/20`}>
    <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">{title}</h4>
    <div className={`text-2xl font-bold text-${color}-600 dark:text-${color}-400`}>{value}</div>
    <p className={`text-sm text-${color}-700 dark:text-${color}-300`}>{subtitle}</p>
  </div>
);

// Componente de exemplo para uma tabela
const DataTable: React.FC = () => (
  <div className="bg-background dark:bg-background dark:bg-gray-800 rounded-lg border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="p-4 border-b border-border/60 dark:border-border/40 dark:border-gray-700">
      <h3 className="font-medium text-foreground dark:text-foreground dark:text-white">Dados Recentes</h3>
    </div>
    <div className="p-4">
      <div className="space-y-3">
        {[
          { id: 1, name: 'Item 1', status: 'Ativo', value: 'R$ 100' },
          { id: 2, name: 'Item 2', status: 'Pendente', value: 'R$ 200' },
          { id: 3, name: 'Item 3', status: 'Ativo', value: 'R$ 150' },
        ].map((item) => (
          <div key={item.id} className="flex items-center justify-between p-3 bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 rounded-lg">
            <div>
              <div className="font-medium text-foreground dark:text-foreground dark:text-white">{item.name}</div>
              <div className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">{item.status}</div>
            </div>
            <div className="font-medium text-foreground dark:text-foreground dark:text-white">{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Componente de exemplo para um formulário
const SettingsForm: React.FC = () => (
  <div className="bg-background dark:bg-background dark:bg-gray-800 rounded-lg border border-border/60 dark:border-border/40 dark:border-gray-700 p-4">
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground dark:text-foreground dark:text-gray-300 mb-2">
          Nome da Configuração
        </label>
        <input
          type="text"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-background dark:bg-background dark:bg-gray-700 text-foreground dark:text-foreground dark:text-white"
          placeholder="Digite o nome..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground dark:text-foreground dark:text-gray-300 mb-2">
          Descrição
        </label>
        <textarea
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-background dark:bg-background dark:bg-gray-700 text-foreground dark:text-foreground dark:text-white"
          rows={3}
          placeholder="Digite a descrição..."
        />
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="enabled" className="rounded" />
        <label htmlFor="enabled" className="text-sm text-foreground dark:text-foreground dark:text-gray-300">
          Habilitar configuração
        </label>
      </div>
    </div>
  </div>
);

// ============================================================================
// DEFINIÇÃO DAS ABAS PADRONIZADAS
// ============================================================================

const tabSections = [
  // Aba 1: Dashboard com estrutura completa
  createStructuredTab('dashboard', 'Dashboard', {
    icon: <BarChart3 className="h-4 w-4" />,
    description: 'Visão geral do sistema',
    header: {
      title: 'Dashboard Principal',
      subtitle: 'Monitore os principais indicadores do sistema',
      actions: (
        <div className="flex gap-2">
          <button className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700">
            Atualizar
          </button>
          <button className="px-3 py-1 bg-gray-600 text-white rounded-md text-sm hover:bg-gray-700">
            Exportar
          </button>
        </div>
      )
    },
    content: {
      children: (
        <div className="space-y-4">
          <StatsCard title="Usuários Ativos" value="1,234" subtitle="+12% este mês" color="blue" />
          <StatsCard title="Vendas" value="R$ 45.6K" subtitle="+8% este mês" color="green" />
          <StatsCard title="Taxa de Conversão" value="3.2%" subtitle="+0.5% este mês" color="purple" />
        </div>
      ),
      padding: 'lg',
      columns: [
        // Coluna 1: Estatísticas principais
        createColumn('stats', (
          <div className="space-y-4">
            <StatsCard title="Usuários Ativos" value="1,234" subtitle="+12% este mês" color="blue" />
            <StatsCard title="Vendas" value="R$ 45.6K" subtitle="+8% este mês" color="green" />
            <StatsCard title="Taxa de Conversão" value="3.2%" subtitle="+0.5% este mês" color="purple" />
          </div>
        ), { span: 8, title: 'Estatísticas Principais' }),
        
        // Coluna 2: Gráfico de atividade
        createColumn('activity', (
          <div className="bg-background dark:bg-background dark:bg-gray-800 rounded-lg border border-border/60 dark:border-border/40 dark:border-gray-700 p-4">
            <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-3">Atividade Recente</h4>
            <div className="space-y-2">
              {['Login de usuário', 'Nova venda', 'Atualização de perfil', 'Relatório gerado'].map((activity, index) => (
                <div key={index} className="flex items-center gap-2 text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  {activity}
                </div>
              ))}
            </div>
          </div>
        ), { span: 4, title: 'Atividade' })
      ]
    },
    footer: {
      children: (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
            Última atualização: há 5 minutos
          </span>
          <button className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
            Ver histórico completo
          </button>
        </div>
      ),
      sticky: true
    }
  }),

  // Aba 2: Usuários com sub-abas
  createStructuredTab('users', 'Usuários', {
    icon: <Users className="h-4 w-4" />,
    description: 'Gerenciamento de usuários',
    header: {
      title: 'Gerenciamento de Usuários',
      subtitle: 'Visualize e gerencie todos os usuários do sistema',
      actions: (
        <button className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
          Novo Usuário
        </button>
      )
    },
    content: {
      children: (
        <div className="bg-background dark:bg-background dark:bg-gray-800 rounded-lg border border-border/60 dark:border-border/40 dark:border-gray-700 p-4">
          <p className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
            Esta aba demonstra como usar o sistema de sub-abas. 
            Aqui você pode implementar navegação interna ou usar o sistema de colunas.
          </p>
        </div>
      ),
      padding: 'lg'
    },
    children: [
      // Sub-aba: Lista de usuários
      createStructuredTab('user-list', 'Lista', {
        icon: <FileText className="h-4 w-4" />,
        content: {
          children: <DataTable />,
          padding: 'md'
        }
      }),
      
      // Sub-aba: Configurações de usuário
      createStructuredTab('user-settings', 'Configurações', {
        icon: <Settings className="h-4 w-4" />,
        content: {
          children: <SettingsForm />,
          padding: 'md'
        }
      })
    ]
  }),

  // Aba 3: Configurações simples
  createStructuredTab('settings', 'Configurações', {
    icon: <Settings className="h-4 w-4" />,
    description: 'Configurações do sistema',
    header: {
      title: 'Configurações do Sistema',
      subtitle: 'Gerencie as configurações globais'
    },
    content: {
      children: <SettingsForm />,
      padding: 'lg'
    },
    footer: {
      children: (
        <div className="flex justify-end gap-2">
          <button className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700">
            Cancelar
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Salvar Alterações
          </button>
        </div>
      )
    }
  }),

  // Aba 4: Monitoramento com colunas
  createStructuredTab('monitoring', 'Monitoramento', {
    icon: <Activity className="h-4 w-4" />,
    description: 'Monitoramento em tempo real',
    header: {
      title: 'Monitoramento do Sistema',
      subtitle: 'Acompanhe o status e performance em tempo real'
    },
    content: {
      children: (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">API Principal</span>
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Banco de Dados</span>
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Cache</span>
            <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">Instável</span>
          </div>
        </div>
      ),
      columns: [
        // Coluna 1: Status dos serviços
        createColumn('services', (
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">API Principal</span>
              <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Banco de Dados</span>
              <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Cache</span>
              <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">Instável</span>
            </div>
          </div>
        ), { span: 6, title: 'Status dos Serviços' }),
        
        // Coluna 2: Métricas de performance
        createColumn('performance', (
          <div className="space-y-3">
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">99.9%</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Uptime</div>
            </div>
            <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">150ms</div>
              <div className="text-sm text-purple-700 dark:text-purple-300">Latência</div>
            </div>
          </div>
        ), { span: 6, title: 'Métricas de Performance' })
      ],
      padding: 'lg'
    }
  }),

  // Aba 5: Debug (desabilitada para demonstração)
  createStructuredTab('debug', 'Debug', {
    icon: <Bug className="h-4 w-4" />,
    description: 'Ferramentas de debug',
    disabled: true, // Demonstra aba desabilitada
    content: {
      children: <div>Esta aba está desabilitada</div>
    }
  })
];

// ============================================================================
// PÁGINA PRINCIPAL
// ============================================================================

export const ExampleStructuredTabs: React.FC = () => {
  return (
    <StandardPage
      header={{
        title: "Exemplo: Sistema de Abas Padronizado",
        description: "Demonstração da estrutura Header + Content + Footer + Sistema de Colunas"
      }}
      content={{ padding: false }}
    >
      <TabPageSystem
        sections={tabSections}
        defaultSelected="dashboard"
        variant="tabs"
        layout="vertical"
        className="p-6"
        onSectionChange={(sectionId) => {
          console.log('Aba selecionada:', sectionId);
        }}
      />
    </StandardPage>
  );
};

export default ExampleStructuredTabs;
