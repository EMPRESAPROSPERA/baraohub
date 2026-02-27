/**
 * 🎨 INTERFACE PARA GERENCIAR CONTEXTOS DE DEBUG
 * 
 * @description Permite visualizar, editar e gerenciar contextos de debug
 * @location src/modules/debug-control/components/ContextManager.tsx
 */

import React, { useMemo, useState } from 'react';
import { 
  Calendar, 
  Code, 
  Download, 
  Edit, 
  Eye, 
  EyeOff, 
  Filter, 
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  Upload,
  User,
  Zap
} from 'lucide-react';
import type { LogContextFilter } from '../types/logControl';
import { mappingRulesManager } from '../utils/mappingRules';
import type { CustomMappingRule } from '../utils/mappingRules';

interface ContextManagerProps {
  debugContexts: LogContextFilter[];
  onContextUpdate?: (contexts: LogContextFilter[]) => void;
}

export const ContextManager: React.FC<ContextManagerProps> = ({
  debugContexts,
  onContextUpdate
}) => {
  const [activeTab, setActiveTab] = useState<'contexts' | 'rules' | 'templates'>('contexts');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContext, setSelectedContext] = useState<LogContextFilter | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Filtra contextos baseado na busca
  const filteredContexts = useMemo(() => {
    if (!searchTerm) return debugContexts;
    
    return debugContexts.filter(context => 
      context.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      context.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      context.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [debugContexts, searchTerm]);

  // Obtém estatísticas das regras
  const rulesStats = useMemo(() => mappingRulesManager.getRulesStats(), []);

  // Obtém todas as regras
  const allRules = useMemo(() => mappingRulesManager.getAllRules(), []);

  // Filtra regras baseado na busca
  const filteredRules = useMemo(() => {
    if (!searchTerm) return allRules;
    
    return allRules.filter(rule => 
      rule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.metadata.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [allRules, searchTerm]);

  // Exporta contextos para JSON
  const exportContexts = () => {
    const data = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      contexts: debugContexts
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debug-contexts-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Exporta regras para JSON
  const exportRules = () => {
    const data = mappingRulesManager.exportRules();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mapping-rules-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Importa regras de JSON
  const importRules = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonData = e.target?.result as string;
        const result = mappingRulesManager.importRules(jsonData);
        
        if (result.success) {
          alert(`✅ ${result.imported} regras importadas com sucesso!`);
          // Força re-render
          window.location.reload();
        } else {
          alert(`❌ Erro ao importar: ${result.errors.join(', ')}`);
        }
      } catch (error) {
        alert(`❌ Erro ao processar arquivo: ${error}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* 🎨 Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground dark:text-foreground">Gerenciador de Contextos</h2>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Gerencie contextos, regras e templates de debug</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={exportContexts}
            className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Exportar Contextos
          </button>
          
          <button
            onClick={exportRules}
            className="px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Exportar Regras
          </button>
        </div>
      </div>

      {/* 🎯 Tabs */}
      <div className="border-b border-border/60 dark:border-border/40">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('contexts')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'contexts'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-muted-foreground dark:text-muted-foreground/70 hover:text-foreground dark:text-foreground hover:border-gray-300'
            }`}
          >
            📋 Contextos ({debugContexts.length})
          </button>
          
          <button
            onClick={() => setActiveTab('rules')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'rules'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-muted-foreground dark:text-muted-foreground/70 hover:text-foreground dark:text-foreground hover:border-gray-300'
            }`}
          >
            🎛️ Regras ({rulesStats.total})
          </button>
          
          <button
            onClick={() => setActiveTab('templates')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'templates'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-muted-foreground dark:text-muted-foreground/70 hover:text-foreground dark:text-foreground hover:border-gray-300'
            }`}
          >
            📝 Templates
          </button>
        </nav>
      </div>

      {/* 🔍 Barra de Busca */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder={`Buscar em ${activeTab === 'contexts' ? 'contextos' : 'regras'}...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-background dark:bg-background placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
        />
      </div>

      {/* 📋 Conteúdo das Tabs */}
      {activeTab === 'contexts' && (
        <div className="space-y-4">
          {/* 📊 Estatísticas */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-600">{debugContexts.length}</div>
              <div className="text-sm text-blue-600">Total de Contextos</div>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-600">
                {debugContexts.filter(c => c.relevantCategories?.length).length}
              </div>
              <div className="text-sm text-green-600">Com Categorias</div>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <div className="text-2xl font-bold text-purple-600">
                {debugContexts.filter(c => c.relevantSubcategories?.length).length}
              </div>
              <div className="text-sm text-purple-600">Com Subcategorias</div>
            </div>
            
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <div className="text-2xl font-bold text-orange-600">
                {debugContexts.filter(c => c.relevantThirdLevel?.length).length}
              </div>
              <div className="text-sm text-orange-600">Com Terceiro Nível</div>
            </div>
          </div>

          {/* 📋 Lista de Contextos */}
          <div className="bg-background dark:bg-background shadow rounded-lg">
            <div className="px-6 py-4 border-b border-border/60 dark:border-border/40">
              <h3 className="text-lg font-medium text-foreground dark:text-foreground">Contextos de Debug</h3>
            </div>
            
            <div className="divide-y divide-gray-200">
              {filteredContexts.map((context) => (
                <div key={context.id} className="px-6 py-4 hover:bg-muted/30 dark:bg-muted/20">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{context.icon}</div>
                        <div>
                          <h4 className="text-sm font-medium text-foreground dark:text-foreground">{context.name}</h4>
                          <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">{context.description}</p>
                          <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                            <span>ID: {context.id}</span>
                            <span>📄 {context.pages?.length || 0} páginas</span>
                            <span>🏷️ {context.relevantCategories?.length || 0} categorias</span>
                            <span>🔧 {context.relevantSubcategories?.length || 0} subcategorias</span>
                            <span>⚙️ {context.relevantThirdLevel?.length || 0} terceiro nível</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedContext(context);
                          setIsEditing(true);
                        }}
                        className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                        title="Editar contexto"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      
                      <button
                        onClick={() => {
                          setSelectedContext(context);
                          setIsEditing(false);
                        }}
                        className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                        title="Visualizar contexto"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="space-y-4">
          {/* 📊 Estatísticas das Regras */}
          <div className="grid grid-cols-5 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-600">{rulesStats.total}</div>
              <div className="text-sm text-blue-600">Total de Regras</div>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-600">{rulesStats.enabled}</div>
              <div className="text-sm text-green-600">Ativas</div>
            </div>
            
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <div className="text-2xl font-bold text-red-600">{rulesStats.disabled}</div>
              <div className="text-sm text-red-600">Inativas</div>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <div className="text-2xl font-bold text-purple-600">
                {Object.keys(rulesStats.byPriority).length}
              </div>
              <div className="text-sm text-purple-600">Níveis de Prioridade</div>
            </div>
            
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <div className="text-2xl font-bold text-orange-600">
                {Object.keys(rulesStats.byTag).length}
              </div>
              <div className="text-sm text-orange-600">Tags Únicas</div>
            </div>
          </div>

          {/* 📋 Lista de Regras */}
          <div className="bg-background dark:bg-background shadow rounded-lg">
            <div className="px-6 py-4 border-b border-border/60 dark:border-border/40">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-foreground dark:text-foreground">Regras de Mapeamento</h3>
                
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".json"
                      onChange={importRules}
                      className="hidden"
                    />
                    <span className="px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors flex items-center gap-2 cursor-pointer">
                      <Upload className="h-4 w-4" />
                      Importar Regras
                    </span>
                  </label>
                </div>
              </div>
            </div>
            
            <div className="divide-y divide-gray-200">
              {filteredRules.map((rule) => (
                <div key={rule.id} className="px-6 py-4 hover:bg-muted/30 dark:bg-muted/20">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${rule.enabled ? 'bg-green-500' : 'bg-red-500'}`} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-medium text-foreground dark:text-foreground">{rule.name}</h4>
                            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                              Prioridade: {rule.priority}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">{rule.description}</p>
                          <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                            <span>🏷️ {rule.metadata.tags.join(', ')}</span>
                            <span>👤 {rule.metadata.author}</span>
                            <span>📅 {rule.metadata.modified.toLocaleDateString()}</span>
                            <span>📊 {rule.conditions.length} condições</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          // Implementar edição de regra
                          console.log('Editar regra:', rule.id);
                        }}
                        className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                        title="Editar regra"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      
                      <button
                        onClick={() => {
                          // Implementar toggle de regra
                          mappingRulesManager.updateRule(rule.id, { enabled: !rule.enabled });
                          window.location.reload();
                        }}
                        className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                        title={rule.enabled ? 'Desativar regra' : 'Ativar regra'}
                      >
                        {rule.enabled ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="bg-background dark:bg-background shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-foreground dark:text-foreground mb-4">Templates de Contexto</h3>
            <p className="text-muted-foreground dark:text-muted-foreground/80 mb-4">
              Templates predefinidos para criar novos contextos de debug rapidamente.
            </p>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-border/60 dark:border-border/40 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="h-5 w-5 text-blue-600" />
                  <h4 className="font-medium text-foreground dark:text-foreground">Integração API</h4>
                </div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Template para integrações com APIs externas, incluindo logs de requisições, respostas e websockets.
                </p>
              </div>
              
              <div className="border border-border/60 dark:border-border/40 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer">
                <div className="flex items-center gap-2 mb-2">
                  <Code className="h-5 w-5 text-green-600" />
                  <h4 className="font-medium text-foreground dark:text-foreground">Página de Sistema</h4>
                </div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Template para páginas de configuração do sistema, incluindo logs de performance e estado.
                </p>
              </div>
              
              <div className="border border-border/60 dark:border-border/40 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer">
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="h-5 w-5 text-purple-600" />
                  <h4 className="font-medium text-foreground dark:text-foreground">Funcionalidade Comercial</h4>
                </div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Template para funcionalidades comerciais, incluindo logs de negócio e performance.
                </p>
              </div>
              
              <div className="border border-border/60 dark:border-border/40 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer">
                <div className="flex items-center gap-2 mb-2">
                  <User className="h-5 w-5 text-orange-600" />
                  <h4 className="font-medium text-foreground dark:text-foreground">Autenticação</h4>
                </div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Template para funcionalidades de autenticação, incluindo logs de login, logout e tokens.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
