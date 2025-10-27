import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { DebugLogControl } from '@/core/modules/debug-control';
import { Bug, Settings, Database, Activity, Zap, FileCode } from 'lucide-react';
import { ScriptsPage } from '../scripts/pages/ScriptsPage';

// Componente para a aba de Logs de Debug
const DebugLogsContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center justify-between mb-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white flex items-center gap-2">
          <Bug className="h-5 w-5 text-blue-600" />
          Logs de Debug
        </h3>
        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mt-1">
          Visualize e gerencie todos os logs de debug do sistema
        </p>
      </div>
      <DebugLogControl />
    </div>
    
    <div className="space-y-4">
      <div className="bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 p-4 rounded-lg">
        <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Controles de Debug</h4>
        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
          Use o controle acima para ativar/desativar logs específicos e gerenciar o nível de debug.
        </p>
      </div>
      
      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Como usar</h4>
        <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
          <li>• Ative os tipos de log que deseja monitorar</li>
          <li>• Os logs aparecerão no console do navegador</li>
          <li>• Use o botão "Limpar" para remover logs antigos</li>
          <li>• Configure níveis específicos para diferentes módulos</li>
        </ul>
      </div>
    </div>
  </div>
);

// Componente para a aba de Configurações do Sistema
const SystemSettingsContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Settings className="h-5 w-5 text-green-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Configurações do Sistema
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Performance</h4>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mb-3">
            Configurações relacionadas ao desempenho da aplicação
          </p>
          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" />
              <span className="text-sm">Cache otimizado</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" />
              <span className="text-sm">Lazy loading</span>
            </label>
          </div>
        </div>
        
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Segurança</h4>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mb-3">
            Configurações de segurança e autenticação
          </p>
          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" />
              <span className="text-sm">2FA obrigatório</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded" />
              <span className="text-sm">Logs de auditoria</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Componente para a aba de Monitoramento
const MonitoringContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Activity className="h-5 w-5 text-purple-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Monitoramento em Tempo Real
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">98.5%</div>
          <div className="text-sm text-green-700 dark:text-green-300">Uptime</div>
        </div>
        
        <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">245ms</div>
          <div className="text-sm text-blue-700 dark:text-blue-300">Latência</div>
        </div>
        
        <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">1.2K</div>
          <div className="text-sm text-orange-700 dark:text-orange-300">Usuários ativos</div>
        </div>
      </div>
      
      <div className="bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 p-4 rounded-lg">
        <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Status dos Serviços</h4>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">API Principal</span>
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Banco de Dados</span>
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">Storage</span>
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Online</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Componente para a aba de Banco de Dados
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
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Operações</h4>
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

// Componente para a aba de Automações
const AutomationContent: React.FC = () => (
  <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
    <div className="flex items-center gap-2 mb-6">
      <Zap className="h-5 w-5 text-yellow-600" />
      <h3 className="text-lg font-semibold text-foreground dark:text-foreground dark:text-white">
        Automações e Workflows
      </h3>
    </div>
    
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border border-border/60 dark:border-border/40 dark:border-gray-700 rounded-lg">
          <h4 className="font-medium text-foreground dark:text-foreground dark:text-white mb-2">Workflows Ativos</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded">
              <span className="text-sm">Notificações de Venda</span>
              <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Ativo</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
              <span className="text-sm">Sincronização CRM</span>
              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">Ativo</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 rounded">
              <span className="text-sm">Backup Automático</span>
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

export const DebugAndSettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('debug-logs');

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Debug e Configurações
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Gerencie logs de debug, configurações do sistema e monitore performance
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-6 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="debug-logs" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Bug className="h-3 w-3" />
              Logs
            </TabsTrigger>
            <TabsTrigger 
              value="scripts" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <FileCode className="h-3 w-3" />
              Scripts
            </TabsTrigger>
            <TabsTrigger 
              value="system-settings" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Settings className="h-3 w-3" />
              Config
            </TabsTrigger>
            <TabsTrigger 
              value="monitoring" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Activity className="h-3 w-3" />
              Monitor
            </TabsTrigger>
            <TabsTrigger 
              value="database" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Database className="h-3 w-3" />
              Database
            </TabsTrigger>
            <TabsTrigger 
              value="automation" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Zap className="h-3 w-3" />
              Automações
            </TabsTrigger>
          </TabsList>

          <TabsContent value="debug-logs" className="mt-0 flex-1 min-h-0 overflow-auto">
            <DebugLogsContent />
          </TabsContent>

          <TabsContent value="scripts" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="p-6 bg-background dark:bg-background dark:bg-gray-800 rounded-lg shadow-sm border border-border/60 dark:border-border/40 dark:border-gray-700">
              <ScriptsPage />
            </div>
          </TabsContent>

          <TabsContent value="system-settings" className="mt-0 flex-1 min-h-0 overflow-auto">
            <SystemSettingsContent />
          </TabsContent>

          <TabsContent value="monitoring" className="mt-0 flex-1 min-h-0 overflow-auto">
            <MonitoringContent />
          </TabsContent>

          <TabsContent value="database" className="mt-0 flex-1 min-h-0 overflow-auto">
            <DatabaseContent />
          </TabsContent>

          <TabsContent value="automation" className="mt-0 flex-1 min-h-0 overflow-auto">
            <AutomationContent />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default DebugAndSettingsPage;
