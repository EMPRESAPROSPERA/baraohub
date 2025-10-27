import React from 'react';
import { StandardPage, ContentWithMenu, ContentMenuItem } from '@/core/modules/page-system';
import { DebugLogControl } from '@/core/modules/debug-control';
import { Bug, Settings, Database, Activity, Zap } from 'lucide-react';

// Exemplo de componente que usa o sistema de debug
const DebugEnabledContent: React.FC = () => {
  // Este componente pode usar hooks de debug
  const debugEnabled = true; // Simular estado de debug

  return (
    <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white flex items-center gap-2">
            <Bug className="h-5 w-5 text-blue-600" />
            Debug Habilitado
          </h3>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mt-1">
            Esta aba demonstra como integrar debug com o sistema de abas
          </p>
        </div>
        <DebugLogControl />
      </div>
      
      <div className="space-y-4">
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-medium text-green-900 dark:text-green-100 mb-2">Status do Debug</h4>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${debugEnabled ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm text-green-800 dark:text-green-200">
              {debugEnabled ? 'Debug Ativo' : 'Debug Inativo'}
            </span>
          </div>
        </div>
        
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Como Funciona</h4>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>• O <code>DebugLogControl</code> é integrado na aba</li>
            <li>• Cada aba pode ter seu próprio controle de debug</li>
            <li>• O estado de debug é sincronizado entre abas</li>
            <li>• Use <code>useDebugSync()</code> para sincronização global</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

// Exemplo de componente de configurações
const SettingsContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Settings className="h-5 w-5 text-green-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Configurações
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Debug</h4>
          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" defaultChecked />
              <span className="text-sm">Habilitar logs de debug</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" />
              <span className="text-sm">Logs em produção</span>
            </label>
          </div>
        </div>
        
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Performance</h4>
          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" defaultChecked />
              <span className="text-sm">Cache otimizado</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" />
              <span className="text-sm">Lazy loading</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Exemplo de componente de monitoramento
const MonitoringContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Activity className="h-5 w-5 text-purple-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Monitoramento
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">99.9%</div>
          <div className="text-sm text-green-700 dark:text-green-300">Uptime</div>
        </div>
        
        <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">150ms</div>
          <div className="text-sm text-blue-700 dark:text-blue-300">Latência</div>
        </div>
        
        <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">2.1K</div>
          <div className="text-sm text-orange-700 dark:text-orange-300">Usuários</div>
        </div>
      </div>
      
      <div className="bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 p-4 rounded-lg">
        <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Logs de Sistema</h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Erros</span>
            <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">0</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Avisos</span>
            <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">2</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Info</span>
            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">15</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Exemplo de componente de banco de dados
const DatabaseContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Database className="h-5 w-5 text-indigo-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Banco de Dados
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Estatísticas</h4>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Tabelas</span>
              <span className="font-medium">24</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Registros</span>
              <span className="font-medium">1.2M</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Tamanho</span>
              <span className="font-medium">2.4GB</span>
            </div>
          </div>
        </div>
        
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Performance</h4>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Queries/min</span>
              <span className="font-medium">1.8K</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Conexões</span>
              <span className="font-medium">45</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Cache hit</span>
              <span className="font-medium">94%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Exemplo de componente de automações
const AutomationContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Zap className="h-5 w-5 text-yellow-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Automações
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Workflows Ativos</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded">
              <span className="text-sm">Backup Automático</span>
              <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Ativo</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
              <span className="text-sm">Limpeza de Logs</span>
              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">Ativo</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 rounded">
              <span className="text-sm">Sincronização</span>
              <span className="px-2 py-1 text-xs bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground rounded-full">Pausado</span>
            </div>
          </div>
        </div>
        
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Agendamentos</h4>
          <div className="space-y-2">
            <div className="text-sm">
              <div className="font-medium text-foreground dark:text-foreground dark:text-white">Backup Diário</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Todos os dias às 02:00</div>
            </div>
            <div className="text-sm">
              <div className="font-medium text-foreground dark:text-foreground dark:text-white">Limpeza de Logs</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Sextas às 23:00</div>
            </div>
            <div className="text-sm">
              <div className="font-medium text-foreground dark:text-foreground dark:text-white">Relatórios</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Mensal no dia 1º</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Configuração das abas com integração de debug
const tabItems: ContentMenuItem[] = [
  {
    id: 'debug',
    label: 'Debug',
    icon: <Bug className="h-4 w-4" />,
    component: DebugEnabledContent,
    description: 'Controle e monitoramento de debug',
  },
  {
    id: 'settings',
    label: 'Configurações',
    icon: <Settings className="h-4 w-4" />,
    component: SettingsContent,
    description: 'Configurações do sistema',
  },
  {
    id: 'monitoring',
    label: 'Monitoramento',
    icon: <Activity className="h-4 w-4" />,
    component: MonitoringContent,
    description: 'Monitoramento em tempo real',
  },
  {
    id: 'database',
    label: 'Banco de Dados',
    icon: <Database className="h-4 w-4" />,
    component: DatabaseContent,
    description: 'Estatísticas do banco',
  },
  {
    id: 'automation',
    label: 'Automações',
    icon: <Zap className="h-4 w-4" />,
    component: AutomationContent,
    description: 'Workflows e automações',
  },
];

// Página de exemplo que integra debug com abas
export const ExampleTabsWithDebug: React.FC = () => {
  return (
    <StandardPage
      header={{
        title: "Exemplo: Debug + Sistema de Abas",
        description: "Demonstração de como integrar o sistema de debug com páginas que usam abas"
      }}
      content={{ padding: false }}
    >
      <ContentWithMenu
        items={tabItems}
        defaultSelected="debug"
        menuVariant="tabs"
        layout="vertical"
        className="p-6"
      />
    </StandardPage>
  );
};

export default ExampleTabsWithDebug;
