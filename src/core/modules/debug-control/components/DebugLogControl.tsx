import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { 
  Settings, 
  Eye, 
  EyeOff, 
  MessageSquare, 
  Users, 
  Wifi, 
  Gauge,
  ChevronDown,
  ChevronRight,
  Globe,
  Database,
  MousePointer,
  RefreshCw,
  Activity,
  Zap,
  BarChart3,
  Image,
  TrendingUp,
  Briefcase,
  UserCheck,
  Shield,
  AlertCircle,
  CheckCircle,
  Edit,
  Trash2,
  Clock,
  Filter,
  Search,
  Download,
  List,
  Navigation,
  Move,
  Plus,
  Video,
  Volume2,
  Target,
  Info
} from 'lucide-react';
import { useLogControl } from '../hooks/useLogControl';
import { SidebarContainer, InfoPopup } from '@/core/modules/page-system';
import { SearchLogControls } from './SearchLogControls';
import { ContextFilters } from './ContextFilters';
import { LOG_CONTEXTS, searchLogControls } from '../config/logContexts';
import { useAutoDebugMapping } from '../hooks/useAutoDebugMapping';
import { usePageContext } from '../hooks/usePageContext';
import { cn } from "@/core/ui/utils";

/**
 * =============================================================================
 * SISTEMA DE CONTROLE DE LOGS DE DEBUG - DOCUMENTAÇÃO COMPLETA
 * =============================================================================
 * 
 * Este componente implementa um sistema hierárquico de controle de logs de debug
 * com 3 níveis de organização e popups informativos para cada categoria.
 * 
 * ?? ESTRUTURA HIERÁRQUICA:
 * 
 * 1?? NÍVEL 1 - CATEGORIAS PRINCIPAIS (Category)
 *    +-- ?? Mensagens & API (green)
 *    +-- ?? Conversas (purple)  
 *    +-- ?? Real-time (orange)
 *    +-- ? Performance (red)
 *    +-- ?? Business Logic (blue)
 *    +-- ?? Sistema Core (blue)
 * 
 * 2?? NÍVEL 2 - SUBCATEGORIAS (Subcategory)
 *    +-- Chamadas da API
 *    +-- Respostas da API
 *    +-- Operações de Cache
 *    +-- Envio de Áudio
 *    +-- Conversão de Formato
 *    +-- ...outras subcategorias
 * 
 * 3?? NÍVEL 3 - CONTROLES ESPECÍFICOS (ThirdLevel)
 *    +-- Headers HTTP
 *    +-- Parâmetros de Requisição
 *    +-- Status Codes
 *    +-- ...controles específicos
 * 
 * ?? COMO ADICIONAR NOVOS CONTROLES DE LOG:
 * 
 * 1. ADICIONAR ESTADO NO HOOK (useLogControl):
 *    +-- Adicionar propriedade booleana no DEFAULT_LOG_STATE
 *    +-- Adicionar no tipo LogControlState
 *    +-- Criar função toggle correspondente
 *    +-- Atualizar função shouldLog se necessário
 * 
 * 2. ESCOLHER O NÍVEL HIERÁRQUICO:
 *    +-- Nível 1: Nova categoria principal (ex: "?? Segurança")
 *    +-- Nível 2: Nova subcategoria em categoria existente
 *    +-- Nível 3: Novo controle específico em subcategoria existente
 * 
 * 3. IMPLEMENTAR O COMPONENTE:
 * 
 *    ?? PARA NÍVEL 1 (Category):
 *    Exemplo de implementação:
 *    - title: Nome da categoria
 *    - icon: Ícone do lucide-react
 *    - isEnabled: Estado do toggle (do hook)
 *    - onToggle: Função para alternar (do hook)
 *    - color: Cor da categoria (red, blue, green, etc.)
 *    - onToggleAll: Função "toggle all" (do hook)
 *    - allEnabled: Estado do "toggle all" (do hook)
 *    - description: Descrição para o popup
 * 
 *    ?? PARA NÍVEL 2 (Subcategory):
 *    Exemplo de implementação:
 *    - title: Nome da subcategoria
 *    - icon: Ícone menor (h-3 w-3)
 *    - isEnabled: Estado do toggle
 *    - onToggle: Função para alternar
 *    - description: Descrição curta
 *    - onToggleAll: Função "toggle all" (se tiver filhos)
 *    - allEnabled: Estado do "toggle all"
 *    - color: Mesma cor da categoria pai
 *    - detailedDescription: Descrição completa para popup
 * 
 *    ?? PARA NÍVEL 3 (ThirdLevel):
 *    Exemplo de implementação:
 *    - title: Nome do controle específico
 *    - icon: Ícone pequeno (h-2.5 w-2.5)
 *    - isEnabled: Estado do toggle
 *    - onToggle: Função para alternar
 *    - description: Descrição curta
 *    - color: Mesma cor da categoria pai
 *    - detailedDescription: Descrição completa para popup
 * 
 * 4. CONFIGURAR CORES POR CATEGORIA:
 *    +-- green: Mensagens & API
 *    +-- purple: Conversas
 *    +-- orange: Real-time
 *    +-- red: Performance
 *    +-- blue: Business Logic, Sistema Core
 *    +-- Outras cores: yellow, indigo, pink, gray
 * 
 * 5. ADICIONAR DESCRIÇÕES INFORMATIVAS:
 *    +-- description: Descrição curta para o título
 *    +-- detailedDescription: Descrição completa para o popup
 * 
 * ?? FUNCIONALIDADES IMPLEMENTADAS:
 * 
 * ? Toggle hierárquico (ativar/desativar categorias)
 * ? "Ligar Todos" por categoria e subcategoria
 * ? Indicadores visuais de status ativo/inativo
 * ? Popups informativos com InfoPopup component
 * ? Expansão/contração de seções
 * ? Cores diferenciadas por categoria
 * ? Responsividade e acessibilidade
 * ? Persistência via localStorage
 * 
 * ?? PADRÃO DE TOGGLE ALL:
 * 
 * Cada nível pode ter um "toggle all" que afeta todos os sub-níveis:
 * +-- toggleAllApi ? afeta todas as subcategorias de API
 * +-- toggleAllApiDetails ? afeta todos os controles de API
 * +-- toggleAllConversationDetails ? afeta todos os controles de Conversas
 * 
 * ?? EXEMPLO DE IMPLEMENTAÇÃO COMPLETA:
 * 
 * Para adicionar uma nova categoria "?? Segurança":
 * 
 * 1. useLogControl.ts:
 *    - securityDebugEnabled: false
 *    - authenticationEnabled: false  
 *    - jwtTokensEnabled: false
 *    - allSecurityEnabled: false
 * 
 * 2. DebugLogControl.tsx:
 *    - Adicionar <Category> com subcategorias
 *    - Implementar <Subcategory> para autenticação
 *    - Implementar <ThirdLevel> para JWT, OAuth, etc.
 * 
 * 3. shouldLog function:
 *    - Adicionar condições para os novos logs
 *    - Considerar hierarquia de ativação
 * 
 * ??  IMPORTANTE:
 * 
 * - Sempre testar a hierarquia completa após mudanças
 * - Verificar se o "toggle all" funciona corretamente
 * - Adicionar descrições informativas nos popups
 * - Manter consistência visual entre níveis
 * - Documentar novos logs no README do módulo
 * 
 * ?? COMPONENT TREE:
 * 
 * DebugLogControl
 * +-- SidebarContainer (trigger + sidebar)
 * +-- Category (Nível 1)
 * ¦   +-- InfoPopup (se description existir)
 * ¦   +-- Toggle Switch
 * ¦   +-- "Ligar Todos" switch
 * ¦   +-- Subcategory (Nível 2)
 * ¦       +-- InfoPopup (se detailedDescription existir)
 * ¦       +-- Toggle Switch  
 * ¦       +-- "Ligar Todos" switch (se tiver filhos)
 * ¦       +-- ThirdLevel (Nível 3)
 * ¦           +-- InfoPopup (se detailedDescription existir)
 * ¦           +-- Toggle Switch
 * +-- Footer com status global
 * 
 * =============================================================================
 */

interface CategoryProps {
  title: string;
  icon: React.ReactNode;
  isEnabled: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
  color?: string;
  onToggleAll?: () => void;
  allEnabled?: boolean;
  description?: string;
}

const Category = ({ title, icon, isEnabled, onToggle, children, color = "blue", onToggleAll, allEnabled, description }: CategoryProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Check if any subcategories are active
  const hasActiveSubcategories = children ? React.Children.toArray(children).some((child: any) => 
    child?.props?.isEnabled
  ) : false;
  
  const colorClasses = {
    blue: {
      bg: isEnabled ? 'bg-blue-500' : 'bg-blue-200',
      text: isEnabled ? 'text-blue-800' : 'text-blue-600',
      hover: 'hover:bg-blue-50'
    },
    green: {
      bg: isEnabled ? 'bg-green-500' : 'bg-green-200',
      text: isEnabled ? 'text-green-800' : 'text-green-600',
      hover: 'hover:bg-green-50'
    },
    orange: {
      bg: isEnabled ? 'bg-orange-500' : 'bg-orange-200',
      text: isEnabled ? 'text-orange-800' : 'text-orange-600',
      hover: 'hover:bg-orange-50'
    },
    red: {
      bg: isEnabled ? 'bg-red-500' : 'bg-red-200',
      text: isEnabled ? 'text-red-800' : 'text-red-600',
      hover: 'hover:bg-red-50'
    },
    purple: {
      bg: isEnabled ? 'bg-purple-500' : 'bg-purple-200',
      text: isEnabled ? 'text-purple-800' : 'text-purple-600',
      hover: 'hover:bg-purple-50'
    }
  };
  
  const colors = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;
  
  return (
    <div className="border border-border/60 dark:border-border/40 rounded-lg overflow-hidden">
      {/* Header */}
      <div className={`flex items-center justify-between p-3 ${isExpanded ? colors.hover.replace('hover:', '') : colors.hover}`}>
        <div className="flex items-center gap-2 flex-1" onClick={() => setIsExpanded(!isExpanded)}>
          <div className={`p-1 rounded ${colors.text}`}>
            {icon}
          </div>
          <div className="flex items-center gap-1">
          <span className={`text-sm font-medium ${colors.text}`}>{title}</span>
            {description && (
              <InfoPopup
                title={title}
                description={description}
                iconClassName={colors.text}
                iconSize="sm"
                useFixedPosition={true}
              />
            )}
          </div>
          <div className="flex-1" />
          
          {/* Indicator for active subcategories */}
          {hasActiveSubcategories && !isEnabled && (
            <div className="flex items-center gap-1 mr-0.5">
              <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
              <span className="text-xs text-orange-600 font-medium">Ativo</span>
            </div>
          )}
        
        {/* Toggle Switch */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
              isEnabled ? colors.bg : 'bg-gray-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-background dark:bg-background transition-transform ${
              isEnabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
          
          {children && (
            <>
              <div className="w-px h-6 bg-gray-300 mx-0.5" />
              <div className="text-gray-400 cursor-pointer">
                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </div>
            </>
          )}
        </div>
      </div>
      

      
      {/* Subcategories */}
      {children && isExpanded && (
        <div className="border-t border-border/60 dark:border-border/40 bg-muted/50 dark:bg-muted/30">
          {/* Switch "Todos" */}
          {onToggleAll && (
            <div className="flex items-center justify-between p-2 border-b border-gray-300 bg-muted dark:bg-muted/50">
              <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80">Switch Todos:</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                  {allEnabled ? 'Forçar Todos' : 'Individual'}
                </span>
                <button
                  onClick={onToggleAll}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                    allEnabled ? colors.bg : 'bg-gray-300'
                  }`}
                  title={allEnabled ? 'Desativar "Todos" e voltar controles individuais' : 'Ativar "Todos" - força todos ativos'}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-background dark:bg-background transition-transform ${
                      allEnabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}
          
          {/* Subcategory items */}
          <div className="p-3 space-y-2">
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

interface SubcategoryProps {
  title: string;
  icon: React.ReactNode;
  isEnabled: boolean;
  onToggle: () => void;
  description?: string;
  isLocked?: boolean;
  children?: React.ReactNode;
  onToggleAll?: () => void;
  allEnabled?: boolean;
  color?: string;
  detailedDescription?: string;
}

const Subcategory = ({ title, icon, isEnabled, onToggle, description, isLocked = false, children, onToggleAll, allEnabled, color = "blue", detailedDescription }: SubcategoryProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const colorClasses = {
    blue: {
      border: isEnabled ? 'border-blue-500' : 'border-gray-300'
    },
    green: {
      border: isEnabled ? 'border-green-500' : 'border-gray-300'
    },
    orange: {
      border: isEnabled ? 'border-orange-500' : 'border-gray-300'
    },
    red: {
      border: isEnabled ? 'border-red-500' : 'border-gray-300'
    },
    purple: {
      border: isEnabled ? 'border-purple-500' : 'border-gray-300'
    }
  };
  
  const colors = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;
  
  return (
    <div className={`rounded overflow-hidden transition-all duration-200 ${
      isExpanded 
        ? `border-2 ${colors.border}` 
        : 'border border-gray-300'
    }`}>
      <div className={`flex items-center justify-between p-2 rounded transition-colors ${isExpanded ? 'bg-white' : children ? 'hover:bg-white' : ''}`}>
                <div className={`flex items-center gap-2 flex-1`} onClick={() => children && setIsExpanded(!isExpanded)}>
        <div className={`text-xs ${isEnabled ? 'text-gray-700' : 'text-gray-400'}`}>
          {icon}
        </div>
        <div className="flex-1">
            <div className="flex items-center gap-1">
              <span className={`text-xs font-medium ${isEnabled ? 'text-gray-800' : 'text-gray-600'}`}>
            {title}
          </span>
              {detailedDescription && (
                <InfoPopup
                  title={title}
                  description={detailedDescription}
                  iconClassName="text-gray-400 hover:text-muted-foreground dark:text-muted-foreground/80"
                  iconSize="sm"
                  useFixedPosition={true}
                />
              )}
            </div>
            {description && (
              <div className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-0.5">{description}</div>
            )}
          </div>
          
          {/* Toggle Switch */}
          <button
            onClick={onToggle}
            disabled={isLocked}
            className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors ${
              isLocked 
                ? 'bg-gray-400 cursor-not-allowed' 
                : isEnabled 
                    ? 'bg-blue-500 cursor-pointer' 
                    : 'bg-muted dark:bg-muted/50 cursor-pointer'
            }`}
            title={isLocked ? 'Bloqueado pelo switch "Todos"' : undefined}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-background dark:bg-background transition-transform ${
                isEnabled ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
          
          {children && (
            <>
              <div className="w-px h-5 bg-gray-300 mx-1" />
              <div className="text-gray-400 cursor-pointer">
                {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              </div>
            </>
          )}
        </div>
      </div>
      
      {/* Third Level */}
      {children && isExpanded && (
        <div className="bg-background dark:bg-background">
          {/* Switch "Todos" do Terceiro Nível */}
          {onToggleAll && (
            <div className="flex items-center justify-between p-1.5 border-b border-border/60 dark:border-border/40 bg-muted/50 dark:bg-muted/30">
              <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80">Switch Todos (Terceiro Nível):</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                  {allEnabled ? 'Forçar Todos' : 'Individual'}
                </span>
                <button
                  onClick={onToggleAll}
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors cursor-pointer ${
                    allEnabled ? 'bg-blue-500' : 'bg-gray-300'
                  }`}
                  title={allEnabled ? 'Desativar "Todos" e voltar controles individuais' : 'Ativar "Todos" - força todos ativos'}
                >
                  <span
                    className={`inline-block h-2.5 w-2.5 transform rounded-full bg-background dark:bg-background transition-transform ${
                      allEnabled ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}
          
          <div className="p-1 space-y-1">
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

interface ThirdLevelProps {
  title: string;
  icon: React.ReactNode;
  isEnabled: boolean;
  onToggle: () => void;
  description?: string;
  isLocked?: boolean;
  color?: string;
  detailedDescription?: string;
}

const ThirdLevel = ({ title, icon, isEnabled, onToggle, description, isLocked = false, color = "blue", detailedDescription }: ThirdLevelProps) => {
  const colorClasses = {
    blue: {
      bg: isEnabled ? 'bg-indigo-500' : 'bg-indigo-200',
      text: isEnabled ? 'text-indigo-800' : 'text-indigo-600',
      border: 'border-indigo-200',
      hover: 'hover:bg-indigo-50'
    },
    green: {
      bg: isEnabled ? 'bg-emerald-500' : 'bg-emerald-200',
      text: isEnabled ? 'text-emerald-800' : 'text-emerald-600',
      border: 'border-emerald-200',
      hover: 'hover:bg-emerald-50'
    },
    orange: {
      bg: isEnabled ? 'bg-amber-500' : 'bg-amber-200',
      text: isEnabled ? 'text-amber-800' : 'text-amber-600',
      border: 'border-amber-200',
      hover: 'hover:bg-amber-50'
    },
    red: {
      bg: isEnabled ? 'bg-rose-500' : 'bg-rose-200',
      text: isEnabled ? 'text-rose-800' : 'text-rose-600',
      border: 'border-rose-200',
      hover: 'hover:bg-rose-50'
    },
    purple: {
      bg: isEnabled ? 'bg-violet-500' : 'bg-violet-200',
      text: isEnabled ? 'text-violet-800' : 'text-violet-600',
      border: 'border-violet-200',
      hover: 'hover:bg-violet-50'
    }
  };
  
  const colors = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;
  
  return (
            <div className={`flex items-center justify-between p-1.5 rounded border-2 ${colors.border} bg-background dark:bg-background hover:bg-muted/30 dark:bg-muted/20 transition-colors`}>
      <div className="flex items-center gap-2 flex-1">
        <div className={`text-xs ${isEnabled ? colors.text : 'text-gray-400'}`}>
          {icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1">
            <span className={`text-xs font-medium ${isEnabled ? colors.text : 'text-gray-500'}`}>
              {title}
            </span>
            {detailedDescription && (
              <InfoPopup
                title={title}
                description={detailedDescription}
                iconClassName="text-gray-400 hover:text-muted-foreground dark:text-muted-foreground/80"
                iconSize="sm"
                useFixedPosition={true}
              />
            )}
          </div>
          {description && (
            <div className="text-xs text-gray-400 mt-0.5">{description}</div>
          )}
        </div>
      </div>
      
      <div className="flex items-center gap-1">
        {isLocked && <span className="text-xs">??</span>}
        <button
          onClick={onToggle}
          disabled={isLocked}
          className={`relative inline-flex h-3 w-6 items-center rounded-full transition-colors ${
            isLocked 
              ? 'bg-gray-400 cursor-not-allowed' 
              : isEnabled 
                ? `${colors.bg} cursor-pointer`
                : 'bg-muted dark:bg-muted/50 cursor-pointer'
          }`}
          title={isLocked ? 'Bloqueado pelo switch "Todos"' : undefined}
        >
          <span
            className={`inline-block h-2 w-2 transform rounded-full bg-background dark:bg-background transition-transform ${
              isEnabled ? 'translate-x-3' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      

    </div>
  );
};

interface PopupState {
  isOpen: boolean;
  title: string;
  description: string;
  x: number;
  y: number;
}

export const DebugLogControl = () => {
  // ?? Estado para busca e filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContexts, setSelectedContexts] = useState<string[]>(['all']);
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const [isFiltersVisible, setIsFiltersVisible] = useState(true);

  const [activePopup, setActivePopup] = useState<PopupState | null>(null);
  const popupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const showPopup = useCallback((title: string, description: string, buttonElement: HTMLElement) => {
    const rect = buttonElement.getBoundingClientRect();
    const sidebarContainer = document.querySelector('[data-sidebar]') || document.body;
    const sidebarRect = sidebarContainer.getBoundingClientRect();
    
    // Ajustar posição para ficar dentro da área do sidebar, alinhado à margem esquerda
    let x = sidebarRect.left + 16; // 16px de margem da esquerda
    let y = rect.bottom + 8;
    
    // Se o popup sair da tela verticalmente, colocá-lo acima do botão
    if (y + 200 > window.innerHeight) { // Estimativa de altura do popup
      y = rect.top - 200 - 8;
    }
    
    setActivePopup({
      isOpen: true,
      title,
      description,
      x,
      y
    });
  }, []);

  const hidePopup = useCallback(() => {
    setActivePopup(null);
    if (popupTimeoutRef.current) {
      clearTimeout(popupTimeoutRef.current);
      popupTimeoutRef.current = null;
    }
  }, []);

  const scheduleHidePopup = useCallback(() => {
    if (popupTimeoutRef.current) {
      clearTimeout(popupTimeoutRef.current);
    }
    popupTimeoutRef.current = setTimeout(() => {
      hidePopup();
    }, 300);
  }, [hidePopup]);

  const cancelHidePopup = useCallback(() => {
    if (popupTimeoutRef.current) {
      clearTimeout(popupTimeoutRef.current);
      popupTimeoutRef.current = null;
    }
  }, []);

  const {
    logState,
    // Main toggles
    toggleDebug,
    toggleMessageDebug,
    toggleConversationDebug,
    toggleRealtimeDebug,
    togglePerformanceDebug,
    // Messages & API subcategories
    toggleApiCalls,
    toggleApiResponses,
    toggleCacheOperations,
    toggleAudioSend,
    toggleAudioConversion,
    // Conversations subcategories
    toggleConversationSelection,
    toggleConversationLoading,
    toggleConversationState,
    toggleSidebarActions,
    // Real-time subcategories
    toggleWebsocketEvents,
    toggleSubscriptionStatus,
    toggleLiveUpdates,
    // Performance subcategories
    toggleMediaLoading,
    toggleCachePerformance,
    toggleRenderingPerformance,
    // Business Logic subcategories
    toggleDealContext,
    toggleUserPermissions,
    toggleAuthEvents,
    // Sistema Core subcategories
    toggleViteConnection,
    toggleAuthState,
    toggleUserProfile,
    // "Todos" toggles com lógica inteligente (Segundo Nível)
    toggleAllApi,
    toggleAllConversation,
    toggleAllRealtime,
    toggleAllPerformance,
    toggleAllBusiness,
    toggleAllCore,
    // "Todos" toggles com lógica inteligente (Terceiro Nível)
    toggleAllApiDetails,
    toggleAllAudioSendDetails,
    toggleAllAudioConversionDetails,
    toggleAllConversationDetails,
    toggleAllRealtimeDetails,
    toggleAllPerformanceDetails,
    toggleAllBusinessDetails,
    toggleAllCoreDetails,
    // Contadores de subitens ativos
    getActiveApiCount,
    getActiveConversationCount,
    getActiveRealtimeCount,
    getActivePerformanceCount,
    getActiveBusinessCount,
    getActiveCoreCount,
  } = useLogControl();

  // ?? SISTEMA DE MAPEAMENTO AUTOMÁTICO
  // Mock dos itens do menu para demonstração (simulando estrutura real da sua aplicação)
  const mockMenuItems = useMemo(() => [
    {
      id: 'dashboard',
      label: 'Dashboard',
      component: () => null,
      description: 'Página inicial com indicadores gerais'
    },
    {
      id: 'comercial',
      label: 'Comercial',
      component: () => null,
      description: 'CRM, vendas e atendimento',
      children: [
        {
          id: 'indicadores',
          label: 'Indicadores',
          component: () => null,
          description: 'Métricas de vendas e performance'
        },
        {
          id: 'crm',
          label: 'CRM',
          component: () => null,
          description: 'Gestão de relacionamento com clientes'
        },
        {
          id: 'disparo',
          label: 'Disparo',
          component: () => null,
          description: 'Sistema de disparo de mensagens'
        },
        {
          id: 'atendimento-live',
          label: 'Atendimento Live',
          component: () => null,
          description: 'Atendimento em tempo real'
        }
      ]
    },
    {
      id: 'configuracoes',
      label: 'Configurações',
      component: () => null,
      description: 'Configurações do sistema',
      children: [
        {
          id: 'integracoes',
          label: 'Integrações',
          component: () => null,
          description: 'Integrações com sistemas externos',
          children: [
            { 
              id: 'whatsapp-evolution', 
              label: 'WhatsApp Evolution API', 
              component: () => null,
              description: 'Integração com WhatsApp Business API'
            },
            { 
              id: 'gestao-vendedores', 
              label: 'Gestão de Vendedores', 
              component: () => null,
              description: 'Sistema de gestão de equipe comercial'
            },
            { 
              id: 'chaves-api', 
              label: 'Chaves API', 
              component: () => null,
              description: 'Gestão de chaves de API'
            },
            { 
              id: 'outras-integracoes', 
              label: 'Outras Integrações', 
              component: () => null,
              description: 'Outras integrações disponíveis'
            }
          ]
        },
        { 
          id: 'permissoes', 
          label: 'Permissões de Usuário', 
          component: () => null,
          description: 'Gestão de permissões e roles'
        },
        { 
          id: 'sistema', 
          label: 'Configurações do Sistema', 
          component: () => null,
          description: 'Configurações gerais do sistema'
        }
      ]
    }
  ], []); // ? Dependências vazias = não recria a cada render

  const {
    autoMappings,
    debugContexts,
    isGenerating,
    lastUpdate,
    stats,
    getMappingSummary,
    regenerateMappings
  } = useAutoDebugMapping(mockMenuItems);

  // ?? HOOK DE CONTEXTO DE PÁGINA AUTOMÁTICO
  const {
    currentPage,
    currentContext,
    relevantControls,
    isControlRelevant,
    contextStats
  } = usePageContext(debugContexts);

  // ?? Limpar filtros
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedContexts(['all']);
    setSearchResults([]);
  };

  // ?? Funções para gerenciar múltiplos contextos
  const toggleContext = (contextId: string) => {
    if (contextId === 'all') {
      setSelectedContexts(['all']);
      return;
    }

    setSelectedContexts(prev => {
      // Remove 'all' se estiver presente
      const withoutAll = prev.filter(id => id !== 'all');
      
      if (withoutAll.includes(contextId)) {
        // Remove o contexto se já estiver selecionado
        const newContexts = withoutAll.filter(id => id !== contextId);
        return newContexts.length === 0 ? ['all'] : newContexts;
      } else {
        // Adiciona o contexto
        return [...withoutAll, contextId];
      }
    });
  };

  const isContextSelected = (contextId: string) => {
    return selectedContexts.includes(contextId);
  };

  // ?? Alternar visibilidade dos filtros de contexto
  const toggleFilters = () => {
    setIsFiltersVisible(!isFiltersVisible);
  };

  // ?? Filtrar categorias baseado na busca e contextos múltiplos
  const filteredCategories = useMemo(() => {
    // Se não há filtros, mostrar todas
    if (!searchTerm && selectedContexts.includes('all')) {
      return true; // true = mostrar todas
    }

    // Se há busca ou contexto, aplicar filtros
    const firstContext = selectedContexts[0] || 'all';
    const results = searchLogControls(searchTerm, firstContext);
    
    return results.length > 0 ? results : [];
  }, [searchTerm, selectedContexts]);

  // ? CORRIGIDO: Move a atualização de estado para useEffect
  useEffect(() => {
    if (!searchTerm && selectedContexts.includes('all')) {
      setSearchResults([]);
      return;
    }
    
    const firstContext = selectedContexts[0] || 'all';
    const results = searchLogControls(searchTerm, firstContext);
    setSearchResults(results);
  }, [searchTerm, selectedContexts]);

  // ?? Verificar se uma categoria deve ser mostrada baseada nos contextos múltiplos E página atual
  const shouldShowCategory = useCallback((categoryId: string) => {
    // Se há contexto de página ativo, usar ele primeiro
    if (currentContext && relevantControls.categories.length > 0) {
      return relevantControls.categories.includes(categoryId);
    }
    
    // Fallback para filtros manuais
    if (selectedContexts.includes('all')) return true;
    
    // Verificar se a categoria está relacionada a pelo menos um dos contextos selecionados
    return selectedContexts.some(contextId => {
      const context = LOG_CONTEXTS.find(c => c.id === contextId);
      return context?.relevantCategories.includes(categoryId);
    });
  }, [selectedContexts, currentContext, relevantControls.categories]);

  // ?? Verificar se uma subcategoria deve ser mostrada baseada nos contextos múltiplos E página atual
  const shouldShowSubcategory = useCallback((subcategoryId: string) => {
    // Se há contexto de página ativo, usar ele primeiro
    if (currentContext && relevantControls.subcategories.length > 0) {
      return relevantControls.subcategories.includes(subcategoryId);
    }
    
    // Fallback para filtros manuais
    if (selectedContexts.includes('all')) return true;
    
    // Verificar se a subcategoria está relacionada a pelo menos um dos contextos selecionados
    return selectedContexts.some(contextId => {
      const context = LOG_CONTEXTS.find(c => c.id === contextId);
      return context?.relevantSubcategories.includes(subcategoryId);
    });
  }, [selectedContexts, currentContext, relevantControls.subcategories]);

  // ?? Verificar se um terceiro nível deve ser mostrado baseado nos contextos múltiplos
  const shouldShowThirdLevel = useCallback((thirdLevelId: string) => {
    // Se há contexto de página ativo, usar ele primeiro
    if (currentContext && relevantControls.thirdLevel.length > 0) {
      return relevantControls.thirdLevel.includes(thirdLevelId);
    }
    
    // Fallback para filtros manuais
    if (selectedContexts.includes('all')) return true;
    
    // Verificar se o terceiro nível está relacionado a pelo menos um dos contextos selecionados
    return selectedContexts.some(contextId => {
      const context = LOG_CONTEXTS.find(c => c.id === contextId);
      return context?.relevantThirdLevel.includes(thirdLevelId);
    });
  }, [selectedContexts, currentContext, relevantControls.thirdLevel]);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <SidebarContainer
        trigger={({ open, isOpen }) => (
                  <button
          onClick={open}
          className={`p-3 rounded-full shadow-lg transition-all duration-200 ${
            logState.debugEnabled 
              ? 'bg-background dark:bg-background hover:bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground border border-gray-300' 
              : 'bg-muted/50 dark:bg-muted/30 hover:bg-muted dark:bg-muted/50 text-muted-foreground dark:text-muted-foreground/80 border border-gray-200'
          }`}
          title="Controle de Logs de Debug"
        >
          <Settings className="h-5 w-5" />
        </button>
        )}
        side="right"
        size="md"
        title="?? Controle de Logs"
        description="Configure as categorias de debug do sistema"
      >
        <div className="space-y-6">
          {/* ?? Sistema de Busca e Filtros */}
          <div className="bg-gradient-to-br from-gray-50 to-blue-50 border border-border/60 dark:border-border/40 rounded-2xl p-4">
            <SearchLogControls
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              selectedContexts={selectedContexts}
              toggleContext={toggleContext}
              onSearchResults={setSearchResults}
              onToggleFilters={toggleFilters}
              isFiltersVisible={isFiltersVisible}
            />

            {/* ?? Filtros de Contexto - OCULTÁVEIS pelo botão Filtros */}
            {isFiltersVisible && (
            <ContextFilters
              selectedContexts={selectedContexts}
              toggleContext={toggleContext}
              isContextSelected={isContextSelected}
              onClearFilters={clearFilters}
              showOnlyFilters={true}
            />
            )}

            {/* ?? Contexto Ativo Detalhado - SEMPRE VISÍVEL quando não for apenas 'all' */}
            {(!selectedContexts.includes('all') || selectedContexts.length > 1) && (
              <div className="mt-4">
                <ContextFilters
                  selectedContexts={selectedContexts}
                  toggleContext={toggleContext}
                  isContextSelected={isContextSelected}
                  onClearFilters={clearFilters}
                  showOnlyFilters={false}
                />
              </div>
            )}
          </div>

          {/* ??? Controles de Debug */}
        <div className="space-y-4">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl shadow-md">
                <Settings className="h-4 w-4" />
                <h2 className="text-base font-semibold">Controles de Debug</h2>
              </div>
            </div>

        <div className="space-y-4">
            {/* Master Control */}
            <Category
              title="Master - Todos os Logs"
              icon={<Eye className="h-4 w-4" />}
              isEnabled={logState.debugEnabled}
              onToggle={toggleDebug}
              color="blue"
            />

            {/* Messages & API */}
            {shouldShowCategory('messageDebugEnabled') && (
            <Category
              title="Mensagens & API"
              icon={<MessageSquare className="h-4 w-4" />}
              isEnabled={logState.messageDebugEnabled}
              onToggle={toggleMessageDebug}
              color="green"
              onToggleAll={toggleAllApi}
              allEnabled={logState.allApiEnabled}
              description="Controla todos os logs relacionados a chamadas de API, respostas e operações de cache. Útil para debugar problemas de comunicação com o backend e performance de cache."

            >
              <Subcategory
                title="Chamadas da API"
                icon={<Globe className="h-3 w-3" />}
                isEnabled={logState.apiCallsEnabled}
                onToggle={toggleApiCalls}
                description="Requisições para Evolution API"
                onToggleAll={toggleAllApiDetails}
                allEnabled={logState.allApiDetailsEnabled}
                color="green"
                detailedDescription="Monitora todas as requisições HTTP enviadas para a Evolution API, incluindo detalhes de URL, métodos, parâmetros, headers e timing. Essencial para debugar problemas de comunicação e performance."
              >
                <ThirdLevel
                  title="Detalhes das Requisições"
                  icon={<Activity className="h-2 w-2" />}
                  isEnabled={logState.apiCallsDetailsEnabled}
                  onToggle={() => {}}
                  description="URLs, métodos, parâmetros"
                  color="green"
                  detailedDescription="Registra URLs completas, métodos HTTP (GET, POST, PUT, DELETE), parâmetros de query e body das requisições. Útil para verificar se as chamadas estão sendo feitas corretamente."
                />
                <ThirdLevel
                  title="Headers das Requisições"
                  icon={<Shield className="h-2 w-2" />}
                  isEnabled={logState.apiCallsHeadersEnabled}
                  onToggle={() => {}}
                  description="Authorization, Content-Type"
                  color="green"
                />
                <ThirdLevel
                  title="Timing das Requisições"
                  icon={<Gauge className="h-2 w-2" />}
                  isEnabled={logState.apiCallsTimingEnabled}
                  onToggle={() => {}}
                  description="Tempo de resposta, latência"
                  color="green"
                />
              </Subcategory>
              <Subcategory
                title="Respostas da API"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.apiResponsesEnabled}
                onToggle={toggleApiResponses}
                description="Dados retornados pela API"
                onToggleAll={toggleAllApiDetails}
                allEnabled={logState.allApiDetailsEnabled}
                color="green"
                detailedDescription="Monitora todas as respostas recebidas da Evolution API, incluindo dados retornados, códigos de status HTTP, headers de resposta e mensagens de erro. Fundamental para debugar problemas de dados e validação."
              >
                <ThirdLevel
                  title="Dados das Respostas"
                  icon={<Database className="h-2 w-2" />}
                  isEnabled={logState.apiResponsesDataEnabled}
                  onToggle={() => {}}
                  description="Payload, estrutura dos dados"
                  color="green"
                  detailedDescription="Registra o conteúdo completo das respostas da API, incluindo payload, estrutura dos dados retornados e formato das informações. Essencial para verificar se os dados estão sendo processados corretamente."
                />
                <ThirdLevel
                  title="Erros da API"
                  icon={<AlertCircle className="h-2 w-2" />}
                  isEnabled={logState.apiResponsesErrorsEnabled}
                  onToggle={() => {}}
                  description="Status codes, mensagens de erro"
                  color="green"
                  detailedDescription="Monitora todos os erros retornados pela API, incluindo códigos de status HTTP, mensagens de erro detalhadas e stack traces. Fundamental para identificar e corrigir problemas de comunicação."
                />
                <ThirdLevel
                  title="Status das Respostas"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.apiResponsesStatusEnabled}
                  onToggle={() => {}}
                  description="HTTP status, headers de resposta"
                  color="green"
                  detailedDescription="Registra códigos de status HTTP, headers de resposta e metadados das requisições. Útil para verificar se as respostas estão sendo processadas com o status correto."
                />
              </Subcategory>
              <Subcategory
                title="Operações de Cache"
                icon={<Database className="h-3 w-3" />}
                isEnabled={logState.cacheOperationsEnabled}
                onToggle={toggleCacheOperations}
                description="IndexedDB e localStorage"
                onToggleAll={toggleAllApiDetails}
                allEnabled={logState.allApiDetailsEnabled}
                color="green"
                detailedDescription="Monitora todas as operações de cache local, incluindo leitura, escrita, exclusão e expiração de dados no IndexedDB e localStorage. Essencial para debugar problemas de persistência e performance de cache."
              >
                <ThirdLevel
                  title="Leitura do Cache"
                  icon={<Eye className="h-2 w-2" />}
                  isEnabled={logState.cacheReadEnabled}
                  onToggle={() => {}}
                  description="GET operations, cache hits/misses"
                  color="green"
                  detailedDescription="Monitora todas as operações de leitura do cache, incluindo hits, misses e tempo de resposta. Essencial para otimizar a estratégia de cache e identificar dados frequentemente acessados."
                />
                <ThirdLevel
                  title="Escrita no Cache"
                  icon={<Edit className="h-2 w-2" />}
                  isEnabled={logState.cacheWriteEnabled}
                  onToggle={() => {}}
                  description="SET operations, updates"
                  color="green"
                  detailedDescription="Registra todas as operações de escrita no cache, incluindo inserções, atualizações e sobrescritas. Fundamental para rastrear mudanças nos dados e identificar padrões de atualização."
                />
                <ThirdLevel
                  title="Exclusão do Cache"
                  icon={<Trash2 className="h-2 w-2" />}
                  isEnabled={logState.cacheDeleteEnabled}
                  onToggle={() => {}}
                  description="DELETE operations, cleanup"
                  color="green"
                  detailedDescription="Monitora operações de exclusão e limpeza do cache, incluindo remoção de dados expirados e limpeza automática. Útil para gerenciar o tamanho do cache e evitar vazamentos de memória."
                />
                <ThirdLevel
                  title="Expiração do Cache"
                  icon={<Clock className="h-2 w-2" />}
                  isEnabled={logState.cacheExpiryEnabled}
                  onToggle={() => {}}
                  description="TTL, invalidação automática"
                  color="green"
                  detailedDescription="Controla o tempo de vida (TTL) dos dados em cache e a invalidação automática. Essencial para manter a consistência dos dados e evitar informações desatualizadas."
                />
              </Subcategory>
              <Subcategory
                title="Envio de Áudio"
                icon={<Volume2 className="h-3 w-3" />}
                isEnabled={logState.audioSendEnabled}
                onToggle={toggleAudioSend}
                description="Logs de envio de mensagens de áudio"
                color="green"
                onToggleAll={toggleAllAudioSendDetails}
                allEnabled={logState.allAudioSendDetailsEnabled}
                detailedDescription="Controla todos os logs relacionados ao envio de mensagens de áudio, incluindo validação, requisições e status. Fundamental para debugar problemas no envio de áudio via WhatsApp."
              >
                <ThirdLevel
                  title="Validação de Áudio"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.audioSendValidationEnabled}
                  onToggle={() => {}}
                  description="Validação de formato e tamanho"
                  color="green"
                  detailedDescription="Monitora a validação de arquivos de áudio antes do envio, incluindo verificação de formato, tamanho, duração e compatibilidade. Essencial para identificar problemas de validação."
                />
                <ThirdLevel
                  title="Requisição de Envio"
                  icon={<Navigation className="h-2 w-2" />}
                  isEnabled={logState.audioSendRequestEnabled}
                  onToggle={() => {}}
                  description="Dados da requisição API"
                  color="green"
                  detailedDescription="Registra as requisições de envio de áudio para a API, incluindo headers, payload e configurações. Fundamental para debugar problemas de comunicação com a API."
                />
                <ThirdLevel
                  title="Status do Envio"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.audioSendStatusEnabled}
                  onToggle={() => {}}
                  description="Resultado e confirmações"
                  color="green"
                  detailedDescription="Monitora o status e resultado do envio de áudio, incluindo confirmações de entrega, erros e tempo de resposta. Essencial para rastrear o sucesso do envio."
                />
              </Subcategory>
              <Subcategory
                title="Conversão de Formato"
                icon={<RefreshCw className="h-3 w-3" />}
                isEnabled={logState.audioConversionEnabled}
                onToggle={toggleAudioConversion}
                description="Logs de conversão de formato de áudio"
                color="green"
                onToggleAll={toggleAllAudioConversionDetails}
                allEnabled={logState.allAudioConversionDetailsEnabled}
                detailedDescription="Controla todos os logs relacionados à conversão de formato de áudio para compatibilidade com WhatsApp, incluindo detecção, processamento e resultado. Fundamental para debugar problemas de conversão."
              >
                <ThirdLevel
                  title="Detecção de Formato"
                  icon={<Search className="h-2 w-2" />}
                  isEnabled={logState.audioConversionDetectionEnabled}
                  onToggle={() => {}}
                  description="Identificação de tipos MIME"
                  color="green"
                  detailedDescription="Monitora a detecção e análise de formatos de áudio, incluindo identificação de MIME types, codecs e compatibilidade com WhatsApp. Essencial para identificar formatos não suportados."
                />
                <ThirdLevel
                  title="Processo de Conversão"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.audioConversionProcessEnabled}
                  onToggle={() => {}}
                  description="Algoritmos de conversão"
                  color="green"
                  detailedDescription="Registra o processo de conversão de áudio, incluindo algoritmos utilizados, tempo de processamento e recursos consumidos. Fundamental para otimizar a performance da conversão."
                />
                <ThirdLevel
                  title="Resultado da Conversão"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.audioConversionResultEnabled}
                  onToggle={() => {}}
                  description="Arquivo final e métricas"
                  color="green"
                  detailedDescription="Monitora o resultado da conversão de áudio, incluindo tamanho do arquivo final, qualidade, tempo total e sucesso da operação. Essencial para validar a eficácia da conversão."
                />
              </Subcategory>
            </Category>
            )}

            {/* Conversations */}
            {shouldShowCategory('conversationDebugEnabled') && (
            <Category
              title="Conversas"
              icon={<Users className="h-4 w-4" />}
              isEnabled={logState.conversationDebugEnabled}
              onToggle={toggleConversationDebug}
              color="purple"
              onToggleAll={toggleAllConversation}
              allEnabled={logState.allConversationEnabled}
              description="Controla todos os logs relacionados ao gerenciamento de conversas, incluindo seleção, carregamento, estado e ações da sidebar. Essencial para debugar problemas de interface e navegação."

            >
              <Subcategory
                title="Seleção de Conversa"
                icon={<MousePointer className="h-3 w-3" />}
                isEnabled={logState.conversationSelectionEnabled}
                onToggle={toggleConversationSelection}
                description="Cliques e seleções na sidebar"
                color="purple"
                onToggleAll={toggleAllConversationDetails}
                allEnabled={logState.allConversationDetailsEnabled}
                detailedDescription="Monitora todas as interações de seleção de conversas na sidebar, incluindo cliques, filtros e buscas. Essencial para debugar problemas de navegação e seleção de conversas."
              >
                <ThirdLevel
                  title="Cliques em Conversas"
                  icon={<MousePointer className="h-2 w-2" />}
                  isEnabled={logState.conversationClickEnabled}
                  onToggle={() => {}}
                  description="Eventos de clique e seleção"
                  color="purple"
                  detailedDescription="Registra todos os eventos de clique e seleção de conversas na sidebar, incluindo coordenadas do mouse e conversa selecionada. Útil para debugar problemas de interação do usuário."
                />
                <ThirdLevel
                  title="Filtros de Conversa"
                  icon={<Filter className="h-2 w-2" />}
                  isEnabled={logState.conversationFilterEnabled}
                  onToggle={() => {}}
                  description="Aplicação de filtros"
                  color="purple"
                  detailedDescription="Monitora a aplicação de filtros nas conversas, incluindo critérios de filtro, resultados filtrados e performance da filtragem. Essencial para otimizar a experiência de busca."
                />
                <ThirdLevel
                  title="Busca de Conversas"
                  icon={<Search className="h-2 w-2" />}
                  isEnabled={logState.conversationSearchEnabled}
                  onToggle={() => {}}
                  description="Pesquisas e buscas"
                  color="purple"
                  detailedDescription="Registra todas as operações de busca e pesquisa de conversas, incluindo termos pesquisados, resultados encontrados e tempo de resposta. Fundamental para melhorar a funcionalidade de busca."
                />
              </Subcategory>
              <Subcategory
                title="Carregamento"
                icon={<RefreshCw className="h-3 w-3" />}
                isEnabled={logState.conversationLoadingEnabled}
                onToggle={toggleConversationLoading}
                description="Estados de loading e fetch"
                color="purple"
                onToggleAll={toggleAllConversationDetails}
                allEnabled={logState.allConversationDetailsEnabled}
                detailedDescription="Controla todos os logs relacionados ao carregamento de conversas, incluindo estados de loading, fetch de dados e paginação. Fundamental para debugar problemas de performance e carregamento."
              >
                <ThirdLevel
                  title="Fetch de Conversas"
                  icon={<Download className="h-2 w-2" />}
                  isEnabled={logState.conversationFetchEnabled}
                  onToggle={() => {}}
                  description="Requisições de dados"
                  color="purple"
                  detailedDescription="Monitora todas as requisições de dados de conversas, incluindo endpoints chamados, parâmetros e tempo de resposta. Essencial para debugar problemas de carregamento de dados."
                />
                <ThirdLevel
                  title="Paginação"
                  icon={<List className="h-2 w-2" />}
                  isEnabled={logState.conversationPaginationEnabled}
                  onToggle={() => {}}
                  description="Navegação entre páginas"
                  color="purple"
                  detailedDescription="Controla a navegação entre páginas de conversas, incluindo mudanças de página, tamanho da página e total de resultados. Útil para otimizar a paginação e performance."
                />
                <ThirdLevel
                  title="Cache de Conversas"
                  icon={<Database className="h-2 w-2" />}
                  isEnabled={logState.conversationCacheEnabled}
                  onToggle={() => {}}
                  description="Armazenamento em cache"
                  color="purple"
                  detailedDescription="Monitora o armazenamento em cache das conversas, incluindo hits, misses e estratégias de cache. Fundamental para otimizar a performance de carregamento."
                />
              </Subcategory>
              <Subcategory
                title="Estado das Mensagens"
                icon={<BarChart3 className="h-3 w-3" />}
                isEnabled={logState.conversationStateEnabled}
                onToggle={toggleConversationState}
                description="React state updates"
                color="purple"
                onToggleAll={toggleAllConversationDetails}
                allEnabled={logState.allConversationDetailsEnabled}
                detailedDescription="Monitora todas as mudanças de estado relacionadas às conversas, incluindo atualizações, sincronização e otimizações. Essencial para debugar problemas de estado e re-renderizações."
              >
                <ThirdLevel
                  title="Updates de Conversa"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.conversationUpdatesEnabled}
                  onToggle={() => {}}
                  description="Mudanças de estado"
                  color="purple"
                  detailedDescription="Registra todas as mudanças de estado das conversas, incluindo atualizações de mensagens, mudanças de status e modificações de dados. Essencial para debugar problemas de sincronização."
                />
                <ThirdLevel
                  title="Sincronização"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.conversationSyncEnabled}
                  onToggle={() => {}}
                  description="Sincronização de dados"
                  color="purple"
                  detailedDescription="Monitora a sincronização de dados entre diferentes partes da aplicação, incluindo conflitos de sincronização e resolução de dados. Essencial para manter a consistência dos dados."
                />
                <ThirdLevel
                  title="Otimizações"
                  icon={<Zap className="h-2 w-2" />}
                  isEnabled={logState.conversationOptimisticEnabled}
                  onToggle={() => {}}
                  description="Updates otimistas"
                  color="purple"
                  detailedDescription="Controla as atualizações otimistas de conversas, incluindo previsões de estado e correções quando necessário. Fundamental para melhorar a responsividade da interface."
                />
              </Subcategory>
              <Subcategory
                title="Ações da Sidebar"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.sidebarActionsEnabled}
                onToggle={toggleSidebarActions}
                description="Filtros e navegação"
                color="purple"
                onToggleAll={toggleAllConversationDetails}
                allEnabled={logState.allConversationDetailsEnabled}
                detailedDescription="Monitora todas as ações realizadas na sidebar, incluindo filtros, navegação e redimensionamento. Essencial para debugar problemas de interface e usabilidade."
              >
                <ThirdLevel
                  title="Filtros da Sidebar"
                  icon={<Filter className="h-2 w-2" />}
                  isEnabled={logState.sidebarFiltersEnabled}
                  onToggle={() => {}}
                  description="Aplicação de filtros"
                  color="purple"
                  detailedDescription="Registra a aplicação de filtros na sidebar, incluindo critérios selecionados e resultados filtrados. Útil para otimizar a funcionalidade de filtros."
                />
                <ThirdLevel
                  title="Navegação"
                  icon={<Navigation className="h-2 w-2" />}
                  isEnabled={logState.sidebarNavigationEnabled}
                  onToggle={() => {}}
                  description="Navegação entre seções"
                  color="purple"
                  detailedDescription="Monitora a navegação entre diferentes seções da sidebar, incluindo mudanças de contexto e histórico de navegação. Essencial para debugar problemas de roteamento."
                />
                <ThirdLevel
                  title="Redimensionamento"
                  icon={<Move className="h-2 w-2" />}
                  isEnabled={logState.sidebarResizeEnabled}
                  onToggle={() => {}}
                  description="Ajuste de tamanho"
                  color="purple"
                  detailedDescription="Controla o redimensionamento da sidebar, incluindo mudanças de largura e ajustes de layout. Útil para debugar problemas de responsividade."
                />
              </Subcategory>
            </Category>
            )}

            {/* Real-time */}
            {shouldShowCategory('realtimeDebugEnabled') && (
            <Category
              title="Real-time"
              icon={<Wifi className="h-4 w-4" />}
              isEnabled={logState.realtimeDebugEnabled}
              onToggle={toggleRealtimeDebug}
              color="orange"
              onToggleAll={toggleAllRealtime}
              allEnabled={logState.allRealtimeEnabled}
              description="Controla todos os logs relacionados a conexões WebSocket, status de assinaturas e atualizações em tempo real. Fundamental para debugar problemas de conectividade e sincronização."

            >
              <Subcategory
                title="Eventos WebSocket"
                icon={<Zap className="h-3 w-3" />}
                isEnabled={logState.websocketEventsEnabled}
                onToggle={toggleWebsocketEvents}
                description="Conexões e desconexões"
                color="orange"
                detailedDescription="Monitora todos os eventos relacionados ao WebSocket, incluindo conexões, desconexões, mensagens e erros. Fundamental para debugar problemas de conectividade em tempo real."
              >
                <ThirdLevel
                  title="Conexão WebSocket"
                  icon={<Wifi className="h-2 w-2" />}
                  isEnabled={logState.websocketConnectionEnabled}
                  onToggle={() => {}}
                  description="Estados de conexão"
                  color="orange"
                  detailedDescription="Registra os estados de conexão do WebSocket, incluindo tentativas de conexão, estabelecimento e desconexão. Essencial para debugar problemas de conectividade."
                />
                <ThirdLevel
                  title="Mensagens WebSocket"
                  icon={<MessageSquare className="h-2 w-2" />}
                  isEnabled={logState.websocketMessagesEnabled}
                  onToggle={() => {}}
                  description="Tráfego de mensagens"
                  color="orange"
                  detailedDescription="Monitora todo o tráfego de mensagens WebSocket, incluindo mensagens enviadas e recebidas. Fundamental para debugar problemas de comunicação em tempo real."
                />
                <ThirdLevel
                  title="Erros WebSocket"
                  icon={<AlertCircle className="h-2 w-2" />}
                  isEnabled={logState.websocketErrorsEnabled}
                  onToggle={() => {}}
                  description="Tratamento de erros"
                  color="orange"
                  detailedDescription="Registra todos os erros relacionados ao WebSocket, incluindo falhas de conexão, timeouts e problemas de comunicação. Essencial para identificar e corrigir problemas de conectividade."
                />
              </Subcategory>
              <Subcategory
                title="Status de Subscription"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.subscriptionStatusEnabled}
                onToggle={toggleSubscriptionStatus}
                description="Supabase subscriptions"
                color="orange"
                detailedDescription="Monitora o status e ciclo de vida das subscriptions do Supabase, incluindo criação, atualização, exclusão e estado de conexão. Essencial para debugar problemas de sincronização em tempo real."
              >
                <ThirdLevel
                  title="Criação de Subscription"
                  icon={<Plus className="h-2 w-2" />}
                  isEnabled={logState.subscriptionCreateEnabled}
                  onToggle={() => {}}
                  description="Nova subscription"
                  color="orange"
                  detailedDescription="Monitora a criação de novas subscriptions do Supabase, incluindo parâmetros de configuração, eventos registrados e status de inicialização. Essencial para debugar problemas na criação de subscriptions."
                />
                <ThirdLevel
                  title="Atualização de Subscription"
                  icon={<Edit className="h-2 w-2" />}
                  isEnabled={logState.subscriptionUpdateEnabled}
                  onToggle={() => {}}
                  description="Modificação de subscription"
                  color="orange"
                  detailedDescription="Controla as modificações em subscriptions existentes, incluindo mudanças de parâmetros, eventos e configurações. Fundamental para rastrear alterações em subscriptions ativas."
                />
                <ThirdLevel
                  title="Exclusão de Subscription"
                  icon={<Trash2 className="h-2 w-2" />}
                  isEnabled={logState.subscriptionDeleteEnabled}
                  onToggle={() => {}}
                  description="Remoção de subscription"
                  color="orange"
                  detailedDescription="Monitora a remoção e limpeza de subscriptions, incluindo eventos de cleanup e liberação de recursos. Essencial para verificar se as subscriptions estão sendo removidas corretamente."
                />
              </Subcategory>
              <Subcategory
                title="Updates em Tempo Real"
                icon={<RefreshCw className="h-3 w-3" />}
                isEnabled={logState.liveUpdatesEnabled}
                onToggle={toggleLiveUpdates}
                description="Sincronização automática"
                color="orange"
                detailedDescription="Controla todos os logs relacionados a atualizações em tempo real, incluindo sincronização de dados, resolução de conflitos e processamento de filas. Fundamental para debugar problemas de sincronização e consistência de dados."
              >
                <ThirdLevel
                  title="Sincronização"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.liveUpdatesSyncEnabled}
                  onToggle={() => {}}
                  description="Sincronização de dados"
                  color="orange"
                  detailedDescription="Controla o processo de sincronização de dados em tempo real, incluindo frequência de sincronização, dados sincronizados e status de conectividade. Fundamental para debugar problemas de sincronização."
                />
                <ThirdLevel
                  title="Conflitos"
                  icon={<AlertCircle className="h-2 w-2" />}
                  isEnabled={logState.liveUpdatesConflictEnabled}
                  onToggle={() => {}}
                  description="Resolução de conflitos"
                  color="orange"
                  detailedDescription="Monitora a detecção e resolução de conflitos durante atualizações em tempo real, incluindo tipos de conflito, estratégias de resolução e resultados. Essencial para debugar problemas de consistência de dados."
                />
                <ThirdLevel
                  title="Fila de Updates"
                  icon={<List className="h-2 w-2" />}
                  isEnabled={logState.liveUpdatesQueueEnabled}
                  onToggle={() => {}}
                  description="Processamento em fila"
                  color="orange"
                  detailedDescription="Controla o processamento de updates em fila, incluindo tamanho da fila, tempo de processamento e priorização de updates. Fundamental para debugar gargalos no processamento de atualizações."
                />
              </Subcategory>
            </Category>
            )}

            {/* Performance */}
            {shouldShowCategory('performanceDebugEnabled') && (
            <Category
              title="Performance"
              icon={<Gauge className="h-4 w-4" />}
              isEnabled={logState.performanceDebugEnabled}
              onToggle={togglePerformanceDebug}
              color="red"
              onToggleAll={toggleAllPerformance}
              allEnabled={logState.allPerformanceEnabled}
              description="Controla todos os logs relacionados a performance, incluindo carregamento de mídia, operações de cache e renderização. Essencial para identificar gargalos e otimizações."

            >
              <Subcategory
                title="Carregamento de Mídia"
                icon={<Image className="h-3 w-3" />}
                isEnabled={logState.mediaLoadingEnabled}
                onToggle={toggleMediaLoading}
                description="Imagens e vídeos"
                color="red"
                detailedDescription="Monitora o carregamento e processamento de arquivos de mídia, incluindo imagens, vídeos e áudios. Essencial para identificar gargalos no carregamento de mídia e otimizar a experiência do usuário."
              >
                <ThirdLevel
                  title="Carregamento de Imagens"
                  icon={<Image className="h-2 w-2" />}
                  isEnabled={logState.mediaImageLoadingEnabled}
                  onToggle={() => {}}
                  description="Processamento de imagens"
                  color="red"
                  detailedDescription="Monitora o carregamento e processamento de imagens, incluindo formatos, compressão, lazy loading e otimizações. Essencial para debugar problemas de carregamento de imagens."
                />
                <ThirdLevel
                  title="Carregamento de Vídeos"
                  icon={<Video className="h-2 w-2" />}
                  isEnabled={logState.mediaVideoLoadingEnabled}
                  onToggle={() => {}}
                  description="Processamento de vídeos"
                  color="red"
                  detailedDescription="Controla o carregamento e streaming de vídeos, incluindo formatos, qualidade, buffering e reprodução. Fundamental para debugar problemas de carregamento de vídeos."
                />
                <ThirdLevel
                  title="Carregamento de Áudio"
                  icon={<Volume2 className="h-2 w-2" />}
                  isEnabled={logState.mediaAudioLoadingEnabled}
                  onToggle={() => {}}
                  description="Processamento de áudio"
                  color="red"
                  detailedDescription="Monitora o carregamento e processamento de arquivos de áudio, incluindo formatos, compressão e reprodução. Essencial para debugar problemas de carregamento de áudio."
                />
                <ThirdLevel
                  title="Thumbnails"
                  icon={<Image className="h-2 w-2" />}
                  isEnabled={logState.mediaThumbnailEnabled}
                  onToggle={() => {}}
                  description="Geração de thumbnails"
                  color="red"
                  detailedDescription="Controla a geração e cache de thumbnails para mídia, incluindo criação, armazenamento e carregamento. Fundamental para otimizar a visualização de listas de mídia."
                />
              </Subcategory>
              <Subcategory
                title="Performance do Cache"
                icon={<TrendingUp className="h-3 w-3" />}
                isEnabled={logState.cachePerformanceEnabled}
                onToggle={toggleCachePerformance}
                description="Tempos de resposta"
                color="red"
                detailedDescription="Analisa a performance das operações de cache, incluindo tempos de resposta, hit rates e eficiência das estratégias de cache. Fundamental para otimizar a performance geral da aplicação."
              >
                <ThirdLevel
                  title="Taxa de Hit"
                  icon={<Target className="h-2 w-2" />}
                  isEnabled={logState.cacheHitRateEnabled}
                  onToggle={() => {}}
                  description="Eficiência do cache"
                  color="red"
                  detailedDescription="Monitora a taxa de sucesso do cache (hit rate), incluindo estatísticas de hits vs misses e eficiência das estratégias de cache. Essencial para otimizar a performance do cache."
                />
                <ThirdLevel
                  title="Tamanho do Cache"
                  icon={<Database className="h-2 w-2" />}
                  isEnabled={logState.cacheSizeEnabled}
                  onToggle={() => {}}
                  description="Uso de memória"
                  color="red"
                  detailedDescription="Controla o tamanho e uso de memória do cache, incluindo crescimento, limites e otimizações de espaço. Fundamental para evitar vazamentos de memória e otimizar o uso de recursos."
                />
                <ThirdLevel
                  title="Evicção de Cache"
                  icon={<Trash2 className="h-2 w-2" />}
                  isEnabled={logState.cacheEvictionEnabled}
                  onToggle={() => {}}
                  description="Remoção automática"
                  color="red"
                  detailedDescription="Monitora a remoção automática de dados do cache, incluindo políticas de evicção, critérios de remoção e limpeza automática. Essencial para gerenciar o ciclo de vida do cache."
                />
              </Subcategory>
              <Subcategory
                title="Performance de Renderização"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.renderingPerformanceEnabled}
                onToggle={toggleRenderingPerformance}
                description="React rendering"
                color="red"
                detailedDescription="Monitora a performance de renderização do React, incluindo re-renders, tempo de renderização e otimizações de componentes. Essencial para identificar componentes que causam lentidão na interface."
              >
                <ThirdLevel
                  title="Re-renders"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.renderingReRendersEnabled}
                  onToggle={() => {}}
                  description="Ciclos de renderização"
                  color="red"
                  detailedDescription="Monitora os ciclos de re-renderização dos componentes React, incluindo frequência, causas e impacto na performance. Essencial para identificar componentes que renderizam desnecessariamente."
                />
                <ThirdLevel
                  title="Memoização"
                  icon={<Zap className="h-2 w-2" />}
                  isEnabled={logState.renderingMemoizationEnabled}
                  onToggle={() => {}}
                  description="Otimizações de memo"
                  color="red"
                  detailedDescription="Controla a eficácia das otimizações de memoização (useMemo, useCallback, React.memo), incluindo cache hits e impacto na performance. Fundamental para otimizar componentes React."
                />
                <ThirdLevel
                  title="Virtualização"
                  icon={<List className="h-2 w-2" />}
                  isEnabled={logState.renderingVirtualizationEnabled}
                  onToggle={() => {}}
                  description="Renderização virtual"
                  color="red"
                  detailedDescription="Monitora a performance da renderização virtual de listas grandes, incluindo viewport, scroll performance e otimizações de DOM. Essencial para otimizar listas com muitos itens."
                />
              </Subcategory>
            </Category>
            )}

            {/* Business Logic */}
            {shouldShowCategory('businessDebugEnabled') && (
            <Category
              title="Lógica de Negócio"
              icon={<Briefcase className="h-4 w-4" />}
              isEnabled={false}
              onToggle={() => {}}
              color="purple"
              onToggleAll={toggleAllBusiness}
              allEnabled={logState.allBusinessEnabled}
              description="Controla todos os logs relacionados à lógica de negócio, incluindo contexto de deals, permissões de usuário e eventos de autenticação. Essencial para debugar regras de negócio e segurança."

            >
              <Subcategory
                title="Contexto de Deals"
                icon={<Briefcase className="h-3 w-3" />}
                isEnabled={logState.dealContextEnabled}
                onToggle={toggleDealContext}
                description="DealContext e QuickActions"
                detailedDescription="Monitora o contexto e estado dos deals, incluindo mudanças de estado, ações rápidas e transições. Essencial para debugar problemas na lógica de negócio relacionada a deals."
              />
              <Subcategory
                title="Permissões de Usuário"
                icon={<UserCheck className="h-3 w-3" />}
                isEnabled={logState.userPermissionsEnabled}
                onToggle={toggleUserPermissions}
                description="useUserPermissions hooks"
                detailedDescription="Controla todos os logs relacionados às permissões de usuário, incluindo verificações de acesso, mudanças de perfil e validações de segurança. Fundamental para debugar problemas de autorização e controle de acesso."
              />
              <Subcategory
                title="Eventos de Autenticação"
                icon={<Shield className="h-3 w-3" />}
                isEnabled={logState.authEventsEnabled}
                onToggle={toggleAuthEvents}
                description="Login/logout/token refresh"
                detailedDescription="Monitora todos os eventos relacionados à autenticação, incluindo login, logout, refresh de tokens e mudanças de estado de autenticação. Essencial para debugar problemas de segurança e sessão."
              />
            </Category>
            )}

            {/* Sistema Core */}
            {shouldShowCategory('coreDebugEnabled') && (
            <Category
              title="Sistema Core"
              icon={<Settings className="h-4 w-4" />}
              isEnabled={false}
              onToggle={() => {}}
              color="blue"
              onToggleAll={toggleAllCore}
              allEnabled={logState.allCoreEnabled}
              description="Controla todos os logs relacionados ao sistema core, incluindo conexões Vite, estado de autenticação e perfil do usuário. Fundamental para debugar problemas de infraestrutura e configuração."

            >
              <Subcategory
                title="Conexão Vite"
                icon={<Zap className="h-3 w-3" />}
                isEnabled={logState.viteConnectionEnabled}
                onToggle={toggleViteConnection}
                description="[vite] connecting/connected"
                detailedDescription="Monitora a conexão com o servidor de desenvolvimento Vite, incluindo status de conexão, hot reload e mensagens de build. Essencial para debugar problemas de desenvolvimento e hot reload."
              />
              <Subcategory
                title="Estado de Autenticação"
                icon={<Shield className="h-3 w-3" />}
                isEnabled={logState.authStateEnabled}
                onToggle={toggleAuthState}
                description="AuthContext state changes"
                detailedDescription="Controla todas as mudanças de estado no contexto de autenticação, incluindo transições de estado, persistência e sincronização. Fundamental para debugar problemas de estado de autenticação."
              />
              <Subcategory
                title="Perfil do Usuário"
                icon={<UserCheck className="h-3 w-3" />}
                isEnabled={logState.userProfileEnabled}
                onToggle={toggleUserProfile}
                description="useUserPermissions profile/loading"
                detailedDescription="Monitora o carregamento e atualização do perfil do usuário, incluindo estados de loading, dados do perfil e mudanças de informações. Essencial para debugar problemas de carregamento de dados do usuário."
              />
            </Category>
            )}
          </div>
          </div>

          {/* ?? CONTEXTO AUTOMÁTICO DA PÁGINA ATUAL */}
          {currentContext && (
            <div className="border-t border-slate-700/50 p-3 bg-gradient-to-r from-blue-900/50 to-purple-900/50">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-blue-200 flex items-center gap-2">
                  ?? Contexto Automático da Página
                  <div className="text-xs text-blue-300 bg-blue-800/50 px-2 py-1 rounded">
                    {currentPage}
                  </div>
                </h3>
                
                <div className="bg-blue-800/30 p-2 rounded border border-blue-600/50">
                  <div className="text-xs text-blue-200 mb-2">
                    <strong>Contexto:</strong> {currentContext.name}
                  </div>
                  <div className="text-xs text-blue-300">
                    {currentContext.description}
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="bg-blue-700/50 p-2 rounded border border-blue-600/50">
                    <div className="font-medium text-green-400">{contextStats.categories}</div>
                    <div className="text-blue-300">Categorias</div>
                  </div>
                  <div className="bg-blue-700/50 p-2 rounded border border-blue-600/50">
                    <div className="font-medium text-blue-400">{contextStats.subcategories}</div>
                    <div className="text-blue-300">Subcategorias</div>
                  </div>
                  <div className="bg-blue-700/50 p-2 rounded border border-blue-600/50">
                    <div className="font-medium text-purple-400">{contextStats.thirdLevel}</div>
                    <div className="text-blue-300">Terceiro Nível</div>
                  </div>
                </div>
                
                <div className="text-xs text-blue-400">
                  ? Controles filtrados automaticamente para esta página
                </div>
              </div>
            </div>
          )}

          {/* ?? SISTEMA DE MAPEAMENTO AUTOMÁTICO */}
          <div className="border-t border-slate-700/50 p-3 bg-slate-800/50">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                ?? Mapeamento Automático
                {isGenerating && <div className="animate-spin">??</div>}
              </h3>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-700/50 p-2 rounded border border-slate-600/50">
                  <div className="font-medium text-green-400">{autoMappings.length}</div>
                  <div className="text-slate-300">Mapeamentos</div>
                </div>
                <div className="bg-slate-700/50 p-2 rounded border border-slate-600/50">
                  <div className="font-medium text-blue-400">{debugContexts.length}</div>
                  <div className="text-slate-300">Contextos</div>
                </div>
              </div>
              
              {lastUpdate && (
                <div className="text-xs text-slate-400">
                  ?? {lastUpdate.toLocaleTimeString()}
                </div>
              )}
              
              <button
                onClick={() => {
                  console.log('?? Regenerando mapeamentos automáticos...');
                  regenerateMappings();
                }}
                className="w-full px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition-colors"
              >
                ?? Regenerar
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-slate-700/50 p-3 bg-slate-800/50 rounded-b-lg">
            <div className="text-xs text-slate-400 text-center">
              {logState.debugEnabled ? (
                <span className="text-green-400">?? Logs ativos globalmente</span>
              ) : (
                <span className="text-slate-400">? Logs controlados por categoria</span>
              )}
            </div>
          </div>
        </div>
      </SidebarContainer>

      {/* Global Popup */}
      {activePopup && (
        <div
          className="fixed z-[10000] bg-background dark:bg-background border border-border/60 dark:border-border/40 rounded-lg shadow-xl p-3 w-80"
          style={{
            left: `${activePopup.x}px`,
            top: `${activePopup.y}px`
          }}
          onMouseEnter={cancelHidePopup}
          onMouseLeave={scheduleHidePopup}
        >
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h4 className="font-medium text-foreground dark:text-foreground text-sm mb-1">{activePopup.title}</h4>
              <p className="text-muted-foreground dark:text-muted-foreground/80 text-xs leading-relaxed">{activePopup.description}</p>
            </div>
            <button
              onClick={hidePopup}
              className="text-gray-400 hover:text-muted-foreground dark:text-muted-foreground/80 transition-colors ml-2"
              title="Fechar"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};