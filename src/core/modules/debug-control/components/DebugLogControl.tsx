import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { 
  Activity, 
  AlertCircle, 
  BarChart3, 
  Briefcase, 
  CheckCircle, 
  ChevronDown, 
  ChevronRight,
  Clock,
  Database,
  Download,
  Edit,
  Eye,
  EyeOff,
  Filter,
  Gauge,
  Globe,
  Image,
  Info,
  List,
  MessageSquare,
  MousePointer,
  Move,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Target,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  Video,
  Volume2,
  Wifi,
  Zap
} from 'lucide-react';
import { useLogControl } from '../hooks/useLogControl';
import { InfoPopup, SidebarContainer } from '@/core/modules/page-system';
import { SearchLogControls } from './SearchLogControls';
import { ContextFilters } from './ContextFilters';
import { LOG_CONTEXTS, searchLogControls } from '../config/logContexts';
import { useAutoDebugMapping } from '../hooks/useAutoDebugMapping';
import { usePageContext } from '../hooks/usePageContext';
import { cn } from "@/core/ui/utils";

/**
 * =============================================================================
 * SISTEMA DE CONTROLE DE LOGS DE DEBUG - DOCUMENTA��O COMPLETA
 * =============================================================================
 * 
 * Este componente implementa um sistema hier�rquico de controle de logs de debug
 * com 3 n�veis de organiza��o e popups informativos para cada categoria.
 * 
 * ?? ESTRUTURA HIER�RQUICA:
 * 
 * 1?? N�VEL 1 - CATEGORIAS PRINCIPAIS (Category)
 *    +-- ?? Mensagens & API (green)
 *    +-- ?? Conversas (purple)  
 *    +-- ?? Real-time (orange)
 *    +-- ? Performance (red)
 *    +-- ?? Business Logic (blue)
 *    +-- ?? Sistema Core (blue)
 * 
 * 2?? N�VEL 2 - SUBCATEGORIAS (Subcategory)
 *    +-- Chamadas da API
 *    +-- Respostas da API
 *    +-- Opera��es de Cache
 *    +-- Envio de �udio
 *    +-- Convers�o de Formato
 *    +-- ...outras subcategorias
 * 
 * 3?? N�VEL 3 - CONTROLES ESPEC�FICOS (ThirdLevel)
 *    +-- Headers HTTP
 *    +-- Par�metros de Requisi��o
 *    +-- Status Codes
 *    +-- ...controles espec�ficos
 * 
 * ?? COMO ADICIONAR NOVOS CONTROLES DE LOG:
 * 
 * 1. ADICIONAR ESTADO NO HOOK (useLogControl):
 *    +-- Adicionar propriedade booleana no DEFAULT_LOG_STATE
 *    +-- Adicionar no tipo LogControlState
 *    +-- Criar fun��o toggle correspondente
 *    +-- Atualizar fun��o shouldLog se necess�rio
 * 
 * 2. ESCOLHER O N�VEL HIER�RQUICO:
 *    +-- N�vel 1: Nova categoria principal (ex: "?? Seguran�a")
 *    +-- N�vel 2: Nova subcategoria em categoria existente
 *    +-- N�vel 3: Novo controle espec�fico em subcategoria existente
 * 
 * 3. IMPLEMENTAR O COMPONENTE:
 * 
 *    ?? PARA N�VEL 1 (Category):
 *    Exemplo de implementa��o:
 *    - title: Nome da categoria
 *    - icon: �cone do lucide-react
 *    - isEnabled: Estado do toggle (do hook)
 *    - onToggle: Fun��o para alternar (do hook)
 *    - color: Cor da categoria (red, blue, green, etc.)
 *    - onToggleAll: Fun��o "toggle all" (do hook)
 *    - allEnabled: Estado do "toggle all" (do hook)
 *    - description: Descri��o para o popup
 * 
 *    ?? PARA N�VEL 2 (Subcategory):
 *    Exemplo de implementa��o:
 *    - title: Nome da subcategoria
 *    - icon: �cone menor (h-3 w-3)
 *    - isEnabled: Estado do toggle
 *    - onToggle: Fun��o para alternar
 *    - description: Descri��o curta
 *    - onToggleAll: Fun��o "toggle all" (se tiver filhos)
 *    - allEnabled: Estado do "toggle all"
 *    - color: Mesma cor da categoria pai
 *    - detailedDescription: Descri��o completa para popup
 * 
 *    ?? PARA N�VEL 3 (ThirdLevel):
 *    Exemplo de implementa��o:
 *    - title: Nome do controle espec�fico
 *    - icon: �cone pequeno (h-2.5 w-2.5)
 *    - isEnabled: Estado do toggle
 *    - onToggle: Fun��o para alternar
 *    - description: Descri��o curta
 *    - color: Mesma cor da categoria pai
 *    - detailedDescription: Descri��o completa para popup
 * 
 * 4. CONFIGURAR CORES POR CATEGORIA:
 *    +-- green: Mensagens & API
 *    +-- purple: Conversas
 *    +-- orange: Real-time
 *    +-- red: Performance
 *    +-- blue: Business Logic, Sistema Core
 *    +-- Outras cores: yellow, indigo, pink, gray
 * 
 * 5. ADICIONAR DESCRI��ES INFORMATIVAS:
 *    +-- description: Descri��o curta para o t�tulo
 *    +-- detailedDescription: Descri��o completa para o popup
 * 
 * ?? FUNCIONALIDADES IMPLEMENTADAS:
 * 
 * ? Toggle hier�rquico (ativar/desativar categorias)
 * ? "Ligar Todos" por categoria e subcategoria
 * ? Indicadores visuais de status ativo/inativo
 * ? Popups informativos com InfoPopup component
 * ? Expans�o/contra��o de se��es
 * ? Cores diferenciadas por categoria
 * ? Responsividade e acessibilidade
 * ? Persist�ncia via localStorage
 * 
 * ?? PADR�O DE TOGGLE ALL:
 * 
 * Cada n�vel pode ter um "toggle all" que afeta todos os sub-n�veis:
 * +-- toggleAllApi ? afeta todas as subcategorias de API
 * +-- toggleAllApiDetails ? afeta todos os controles de API
 * +-- toggleAllConversationDetails ? afeta todos os controles de Conversas
 * 
 * ?? EXEMPLO DE IMPLEMENTA��O COMPLETA:
 * 
 * Para adicionar uma nova categoria "?? Seguran�a":
 * 
 * 1. useLogControl.ts:
 *    - securityDebugEnabled: false
 *    - authenticationEnabled: false  
 *    - jwtTokensEnabled: false
 *    - allSecurityEnabled: false
 * 
 * 2. DebugLogControl.tsx:
 *    - Adicionar <Category> com subcategorias
 *    - Implementar <Subcategory> para autentica��o
 *    - Implementar <ThirdLevel> para JWT, OAuth, etc.
 * 
 * 3. shouldLog function:
 *    - Adicionar condi��es para os novos logs
 *    - Considerar hierarquia de ativa��o
 * 
 * ??  IMPORTANTE:
 * 
 * - Sempre testar a hierarquia completa ap�s mudan�as
 * - Verificar se o "toggle all" funciona corretamente
 * - Adicionar descri��es informativas nos popups
 * - Manter consist�ncia visual entre n�veis
 * - Documentar novos logs no README do m�dulo
 * 
 * ?? COMPONENT TREE:
 * 
 * DebugLogControl
 * +-- SidebarContainer (trigger + sidebar)
 * +-- Category (N�vel 1)
 * �   +-- InfoPopup (se description existir)
 * �   +-- Toggle Switch
 * �   +-- "Ligar Todos" switch
 * �   +-- Subcategory (N�vel 2)
 * �       +-- InfoPopup (se detailedDescription existir)
 * �       +-- Toggle Switch  
 * �       +-- "Ligar Todos" switch (se tiver filhos)
 * �       +-- ThirdLevel (N�vel 3)
 * �           +-- InfoPopup (se detailedDescription existir)
 * �           +-- Toggle Switch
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
  const hasActiveSubcategories = children ? React.Children.toArray(children).some((child) => 
    React.isValidElement(child) && (child.props as Record<string, unknown>)?.isEnabled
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
                  {allEnabled ? 'For�ar Todos' : 'Individual'}
                </span>
                <button
                  onClick={onToggleAll}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                    allEnabled ? colors.bg : 'bg-gray-300'
                  }`}
                  title={allEnabled ? 'Desativar "Todos" e voltar controles individuais' : 'Ativar "Todos" - for�a todos ativos'}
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
          {/* Switch "Todos" do Terceiro N�vel */}
          {onToggleAll && (
            <div className="flex items-center justify-between p-1.5 border-b border-border/60 dark:border-border/40 bg-muted/50 dark:bg-muted/30">
              <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80">Switch Todos (Terceiro N�vel):</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                  {allEnabled ? 'For�ar Todos' : 'Individual'}
                </span>
                <button
                  onClick={onToggleAll}
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors cursor-pointer ${
                    allEnabled ? 'bg-blue-500' : 'bg-gray-300'
                  }`}
                  title={allEnabled ? 'Desativar "Todos" e voltar controles individuais' : 'Ativar "Todos" - for�a todos ativos'}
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
    
    // Ajustar posi��o para ficar dentro da �rea do sidebar, alinhado � margem esquerda
    const x = sidebarRect.left + 16; // 16px de margem da esquerda
    let y = rect.bottom + 8;
    
    // Se o popup sair da tela verticalmente, coloc�-lo acima do bot�o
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
    // "Todos" toggles com l�gica inteligente (Segundo N�vel)
    toggleAllApi,
    toggleAllConversation,
    toggleAllRealtime,
    toggleAllPerformance,
    toggleAllBusiness,
    toggleAllCore,
    // "Todos" toggles com l�gica inteligente (Terceiro N�vel)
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

  // ?? SISTEMA DE MAPEAMENTO AUTOM�TICO
  // Mock dos itens do menu para demonstra��o (simulando estrutura real da sua aplica��o)
  const mockMenuItems = useMemo(() => [
    {
      id: 'dashboard',
      label: 'Dashboard',
      component: () => null,
      description: 'P�gina inicial com indicadores gerais'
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
          description: 'M�tricas de vendas e performance'
        },
        {
          id: 'crm',
          label: 'CRM',
          component: () => null,
          description: 'Gest�o de relacionamento com clientes'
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
      label: 'Configura��es',
      component: () => null,
      description: 'Configura��es do sistema',
      children: [
        {
          id: 'integracoes',
          label: 'Integra��es',
          component: () => null,
          description: 'Integra��es com sistemas externos',
          children: [
            { 
              id: 'whatsapp-evolution', 
              label: 'WhatsApp Evolution API', 
              component: () => null,
              description: 'Integra��o com WhatsApp Business API'
            },
            { 
              id: 'gestao-vendedores', 
              label: 'Gest�o de Vendedores', 
              component: () => null,
              description: 'Sistema de gest�o de equipe comercial'
            },
            { 
              id: 'chaves-api', 
              label: 'Chaves API', 
              component: () => null,
              description: 'Gest�o de chaves de API'
            },
            { 
              id: 'outras-integracoes', 
              label: 'Outras Integra��es', 
              component: () => null,
              description: 'Outras integra��es dispon�veis'
            }
          ]
        },
        { 
          id: 'permissoes', 
          label: 'Permiss�es de Usu�rio', 
          component: () => null,
          description: 'Gest�o de permiss�es e roles'
        },
        { 
          id: 'sistema', 
          label: 'Configura��es do Sistema', 
          component: () => null,
          description: 'Configura��es gerais do sistema'
        }
      ]
    }
  ], []); // ? Depend�ncias vazias = n�o recria a cada render

  const {
    autoMappings,
    debugContexts,
    isGenerating,
    lastUpdate,
    stats,
    getMappingSummary,
    regenerateMappings
  } = useAutoDebugMapping(mockMenuItems);

  // ?? HOOK DE CONTEXTO DE P�GINA AUTOM�TICO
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

  // ?? Fun��es para gerenciar m�ltiplos contextos
  const toggleContext = (contextId: string) => {
    if (contextId === 'all') {
      setSelectedContexts(['all']);
      return;
    }

    setSelectedContexts(prev => {
      // Remove 'all' se estiver presente
      const withoutAll = prev.filter(id => id !== 'all');
      
      if (withoutAll.includes(contextId)) {
        // Remove o contexto se j� estiver selecionado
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

  // ?? Filtrar categorias baseado na busca e contextos m�ltiplos
  const filteredCategories = useMemo(() => {
    // Se n�o h� filtros, mostrar todas
    if (!searchTerm && selectedContexts.includes('all')) {
      return true; // true = mostrar todas
    }

    // Se h� busca ou contexto, aplicar filtros
    const firstContext = selectedContexts[0] || 'all';
    const results = searchLogControls(searchTerm, firstContext);
    
    return results.length > 0 ? results : [];
  }, [searchTerm, selectedContexts]);

  // ? CORRIGIDO: Move a atualiza��o de estado para useEffect
  useEffect(() => {
    if (!searchTerm && selectedContexts.includes('all')) {
      setSearchResults([]);
      return;
    }
    
    const firstContext = selectedContexts[0] || 'all';
    const results = searchLogControls(searchTerm, firstContext);
    setSearchResults(results);
  }, [searchTerm, selectedContexts]);

  // ?? Verificar se uma categoria deve ser mostrada baseada nos contextos m�ltiplos E p�gina atual
  const shouldShowCategory = useCallback((categoryId: string) => {
    // Se h� contexto de p�gina ativo, usar ele primeiro
    if (currentContext && relevantControls.categories.length > 0) {
      return relevantControls.categories.includes(categoryId);
    }
    
    // Fallback para filtros manuais
    if (selectedContexts.includes('all')) return true;
    
    // Verificar se a categoria est� relacionada a pelo menos um dos contextos selecionados
    return selectedContexts.some(contextId => {
      const context = LOG_CONTEXTS.find(c => c.id === contextId);
      return context?.relevantCategories.includes(categoryId);
    });
  }, [selectedContexts, currentContext, relevantControls.categories]);

  // ?? Verificar se uma subcategoria deve ser mostrada baseada nos contextos m�ltiplos E p�gina atual
  const shouldShowSubcategory = useCallback((subcategoryId: string) => {
    // Se h� contexto de p�gina ativo, usar ele primeiro
    if (currentContext && relevantControls.subcategories.length > 0) {
      return relevantControls.subcategories.includes(subcategoryId);
    }
    
    // Fallback para filtros manuais
    if (selectedContexts.includes('all')) return true;
    
    // Verificar se a subcategoria est� relacionada a pelo menos um dos contextos selecionados
    return selectedContexts.some(contextId => {
      const context = LOG_CONTEXTS.find(c => c.id === contextId);
      return context?.relevantSubcategories.includes(subcategoryId);
    });
  }, [selectedContexts, currentContext, relevantControls.subcategories]);

  // ?? Verificar se um terceiro n�vel deve ser mostrado baseado nos contextos m�ltiplos
  const shouldShowThirdLevel = useCallback((thirdLevelId: string) => {
    // Se h� contexto de p�gina ativo, usar ele primeiro
    if (currentContext && relevantControls.thirdLevel.length > 0) {
      return relevantControls.thirdLevel.includes(thirdLevelId);
    }
    
    // Fallback para filtros manuais
    if (selectedContexts.includes('all')) return true;
    
    // Verificar se o terceiro n�vel est� relacionado a pelo menos um dos contextos selecionados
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

            {/* ?? Filtros de Contexto - OCULT�VEIS pelo bot�o Filtros */}
            {isFiltersVisible && (
            <ContextFilters
              selectedContexts={selectedContexts}
              toggleContext={toggleContext}
              isContextSelected={isContextSelected}
              onClearFilters={clearFilters}
              showOnlyFilters={true}
            />
            )}

            {/* ?? Contexto Ativo Detalhado - SEMPRE VIS�VEL quando n�o for apenas 'all' */}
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
              description="Controla todos os logs relacionados a chamadas de API, respostas e opera��es de cache. �til para debugar problemas de comunica��o com o backend e performance de cache."

            >
              <Subcategory
                title="Chamadas da API"
                icon={<Globe className="h-3 w-3" />}
                isEnabled={logState.apiCallsEnabled}
                onToggle={toggleApiCalls}
                description="Requisi��es para Evolution API"
                onToggleAll={toggleAllApiDetails}
                allEnabled={logState.allApiDetailsEnabled}
                color="green"
                detailedDescription="Monitora todas as requisi��es HTTP enviadas para a Evolution API, incluindo detalhes de URL, m�todos, par�metros, headers e timing. Essencial para debugar problemas de comunica��o e performance."
              >
                <ThirdLevel
                  title="Detalhes das Requisi��es"
                  icon={<Activity className="h-2 w-2" />}
                  isEnabled={logState.apiCallsDetailsEnabled}
                  onToggle={() => {}}
                  description="URLs, m�todos, par�metros"
                  color="green"
                  detailedDescription="Registra URLs completas, m�todos HTTP (GET, POST, PUT, DELETE), par�metros de query e body das requisi��es. �til para verificar se as chamadas est�o sendo feitas corretamente."
                />
                <ThirdLevel
                  title="Headers das Requisi��es"
                  icon={<Shield className="h-2 w-2" />}
                  isEnabled={logState.apiCallsHeadersEnabled}
                  onToggle={() => {}}
                  description="Authorization, Content-Type"
                  color="green"
                />
                <ThirdLevel
                  title="Timing das Requisi��es"
                  icon={<Gauge className="h-2 w-2" />}
                  isEnabled={logState.apiCallsTimingEnabled}
                  onToggle={() => {}}
                  description="Tempo de resposta, lat�ncia"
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
                detailedDescription="Monitora todas as respostas recebidas da Evolution API, incluindo dados retornados, c�digos de status HTTP, headers de resposta e mensagens de erro. Fundamental para debugar problemas de dados e valida��o."
              >
                <ThirdLevel
                  title="Dados das Respostas"
                  icon={<Database className="h-2 w-2" />}
                  isEnabled={logState.apiResponsesDataEnabled}
                  onToggle={() => {}}
                  description="Payload, estrutura dos dados"
                  color="green"
                  detailedDescription="Registra o conte�do completo das respostas da API, incluindo payload, estrutura dos dados retornados e formato das informa��es. Essencial para verificar se os dados est�o sendo processados corretamente."
                />
                <ThirdLevel
                  title="Erros da API"
                  icon={<AlertCircle className="h-2 w-2" />}
                  isEnabled={logState.apiResponsesErrorsEnabled}
                  onToggle={() => {}}
                  description="Status codes, mensagens de erro"
                  color="green"
                  detailedDescription="Monitora todos os erros retornados pela API, incluindo c�digos de status HTTP, mensagens de erro detalhadas e stack traces. Fundamental para identificar e corrigir problemas de comunica��o."
                />
                <ThirdLevel
                  title="Status das Respostas"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.apiResponsesStatusEnabled}
                  onToggle={() => {}}
                  description="HTTP status, headers de resposta"
                  color="green"
                  detailedDescription="Registra c�digos de status HTTP, headers de resposta e metadados das requisi��es. �til para verificar se as respostas est�o sendo processadas com o status correto."
                />
              </Subcategory>
              <Subcategory
                title="Opera��es de Cache"
                icon={<Database className="h-3 w-3" />}
                isEnabled={logState.cacheOperationsEnabled}
                onToggle={toggleCacheOperations}
                description="IndexedDB e localStorage"
                onToggleAll={toggleAllApiDetails}
                allEnabled={logState.allApiDetailsEnabled}
                color="green"
                detailedDescription="Monitora todas as opera��es de cache local, incluindo leitura, escrita, exclus�o e expira��o de dados no IndexedDB e localStorage. Essencial para debugar problemas de persist�ncia e performance de cache."
              >
                <ThirdLevel
                  title="Leitura do Cache"
                  icon={<Eye className="h-2 w-2" />}
                  isEnabled={logState.cacheReadEnabled}
                  onToggle={() => {}}
                  description="GET operations, cache hits/misses"
                  color="green"
                  detailedDescription="Monitora todas as opera��es de leitura do cache, incluindo hits, misses e tempo de resposta. Essencial para otimizar a estrat�gia de cache e identificar dados frequentemente acessados."
                />
                <ThirdLevel
                  title="Escrita no Cache"
                  icon={<Edit className="h-2 w-2" />}
                  isEnabled={logState.cacheWriteEnabled}
                  onToggle={() => {}}
                  description="SET operations, updates"
                  color="green"
                  detailedDescription="Registra todas as opera��es de escrita no cache, incluindo inser��es, atualiza��es e sobrescritas. Fundamental para rastrear mudan�as nos dados e identificar padr�es de atualiza��o."
                />
                <ThirdLevel
                  title="Exclus�o do Cache"
                  icon={<Trash2 className="h-2 w-2" />}
                  isEnabled={logState.cacheDeleteEnabled}
                  onToggle={() => {}}
                  description="DELETE operations, cleanup"
                  color="green"
                  detailedDescription="Monitora opera��es de exclus�o e limpeza do cache, incluindo remo��o de dados expirados e limpeza autom�tica. �til para gerenciar o tamanho do cache e evitar vazamentos de mem�ria."
                />
                <ThirdLevel
                  title="Expira��o do Cache"
                  icon={<Clock className="h-2 w-2" />}
                  isEnabled={logState.cacheExpiryEnabled}
                  onToggle={() => {}}
                  description="TTL, invalida��o autom�tica"
                  color="green"
                  detailedDescription="Controla o tempo de vida (TTL) dos dados em cache e a invalida��o autom�tica. Essencial para manter a consist�ncia dos dados e evitar informa��es desatualizadas."
                />
              </Subcategory>
              <Subcategory
                title="Envio de �udio"
                icon={<Volume2 className="h-3 w-3" />}
                isEnabled={logState.audioSendEnabled}
                onToggle={toggleAudioSend}
                description="Logs de envio de mensagens de �udio"
                color="green"
                onToggleAll={toggleAllAudioSendDetails}
                allEnabled={logState.allAudioSendDetailsEnabled}
                detailedDescription="Controla todos os logs relacionados ao envio de mensagens de �udio, incluindo valida��o, requisi��es e status. Fundamental para debugar problemas no envio de �udio via WhatsApp."
              >
                <ThirdLevel
                  title="Valida��o de �udio"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.audioSendValidationEnabled}
                  onToggle={() => {}}
                  description="Valida��o de formato e tamanho"
                  color="green"
                  detailedDescription="Monitora a valida��o de arquivos de �udio antes do envio, incluindo verifica��o de formato, tamanho, dura��o e compatibilidade. Essencial para identificar problemas de valida��o."
                />
                <ThirdLevel
                  title="Requisi��o de Envio"
                  icon={<Navigation className="h-2 w-2" />}
                  isEnabled={logState.audioSendRequestEnabled}
                  onToggle={() => {}}
                  description="Dados da requisi��o API"
                  color="green"
                  detailedDescription="Registra as requisi��es de envio de �udio para a API, incluindo headers, payload e configura��es. Fundamental para debugar problemas de comunica��o com a API."
                />
                <ThirdLevel
                  title="Status do Envio"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.audioSendStatusEnabled}
                  onToggle={() => {}}
                  description="Resultado e confirma��es"
                  color="green"
                  detailedDescription="Monitora o status e resultado do envio de �udio, incluindo confirma��es de entrega, erros e tempo de resposta. Essencial para rastrear o sucesso do envio."
                />
              </Subcategory>
              <Subcategory
                title="Convers�o de Formato"
                icon={<RefreshCw className="h-3 w-3" />}
                isEnabled={logState.audioConversionEnabled}
                onToggle={toggleAudioConversion}
                description="Logs de convers�o de formato de �udio"
                color="green"
                onToggleAll={toggleAllAudioConversionDetails}
                allEnabled={logState.allAudioConversionDetailsEnabled}
                detailedDescription="Controla todos os logs relacionados � convers�o de formato de �udio para compatibilidade com WhatsApp, incluindo detec��o, processamento e resultado. Fundamental para debugar problemas de convers�o."
              >
                <ThirdLevel
                  title="Detec��o de Formato"
                  icon={<Search className="h-2 w-2" />}
                  isEnabled={logState.audioConversionDetectionEnabled}
                  onToggle={() => {}}
                  description="Identifica��o de tipos MIME"
                  color="green"
                  detailedDescription="Monitora a detec��o e an�lise de formatos de �udio, incluindo identifica��o de MIME types, codecs e compatibilidade com WhatsApp. Essencial para identificar formatos n�o suportados."
                />
                <ThirdLevel
                  title="Processo de Convers�o"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.audioConversionProcessEnabled}
                  onToggle={() => {}}
                  description="Algoritmos de convers�o"
                  color="green"
                  detailedDescription="Registra o processo de convers�o de �udio, incluindo algoritmos utilizados, tempo de processamento e recursos consumidos. Fundamental para otimizar a performance da convers�o."
                />
                <ThirdLevel
                  title="Resultado da Convers�o"
                  icon={<CheckCircle className="h-2 w-2" />}
                  isEnabled={logState.audioConversionResultEnabled}
                  onToggle={() => {}}
                  description="Arquivo final e m�tricas"
                  color="green"
                  detailedDescription="Monitora o resultado da convers�o de �udio, incluindo tamanho do arquivo final, qualidade, tempo total e sucesso da opera��o. Essencial para validar a efic�cia da convers�o."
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
              description="Controla todos os logs relacionados ao gerenciamento de conversas, incluindo sele��o, carregamento, estado e a��es da sidebar. Essencial para debugar problemas de interface e navega��o."

            >
              <Subcategory
                title="Sele��o de Conversa"
                icon={<MousePointer className="h-3 w-3" />}
                isEnabled={logState.conversationSelectionEnabled}
                onToggle={toggleConversationSelection}
                description="Cliques e sele��es na sidebar"
                color="purple"
                onToggleAll={toggleAllConversationDetails}
                allEnabled={logState.allConversationDetailsEnabled}
                detailedDescription="Monitora todas as intera��es de sele��o de conversas na sidebar, incluindo cliques, filtros e buscas. Essencial para debugar problemas de navega��o e sele��o de conversas."
              >
                <ThirdLevel
                  title="Cliques em Conversas"
                  icon={<MousePointer className="h-2 w-2" />}
                  isEnabled={logState.conversationClickEnabled}
                  onToggle={() => {}}
                  description="Eventos de clique e sele��o"
                  color="purple"
                  detailedDescription="Registra todos os eventos de clique e sele��o de conversas na sidebar, incluindo coordenadas do mouse e conversa selecionada. �til para debugar problemas de intera��o do usu�rio."
                />
                <ThirdLevel
                  title="Filtros de Conversa"
                  icon={<Filter className="h-2 w-2" />}
                  isEnabled={logState.conversationFilterEnabled}
                  onToggle={() => {}}
                  description="Aplica��o de filtros"
                  color="purple"
                  detailedDescription="Monitora a aplica��o de filtros nas conversas, incluindo crit�rios de filtro, resultados filtrados e performance da filtragem. Essencial para otimizar a experi�ncia de busca."
                />
                <ThirdLevel
                  title="Busca de Conversas"
                  icon={<Search className="h-2 w-2" />}
                  isEnabled={logState.conversationSearchEnabled}
                  onToggle={() => {}}
                  description="Pesquisas e buscas"
                  color="purple"
                  detailedDescription="Registra todas as opera��es de busca e pesquisa de conversas, incluindo termos pesquisados, resultados encontrados e tempo de resposta. Fundamental para melhorar a funcionalidade de busca."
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
                detailedDescription="Controla todos os logs relacionados ao carregamento de conversas, incluindo estados de loading, fetch de dados e pagina��o. Fundamental para debugar problemas de performance e carregamento."
              >
                <ThirdLevel
                  title="Fetch de Conversas"
                  icon={<Download className="h-2 w-2" />}
                  isEnabled={logState.conversationFetchEnabled}
                  onToggle={() => {}}
                  description="Requisi��es de dados"
                  color="purple"
                  detailedDescription="Monitora todas as requisi��es de dados de conversas, incluindo endpoints chamados, par�metros e tempo de resposta. Essencial para debugar problemas de carregamento de dados."
                />
                <ThirdLevel
                  title="Pagina��o"
                  icon={<List className="h-2 w-2" />}
                  isEnabled={logState.conversationPaginationEnabled}
                  onToggle={() => {}}
                  description="Navega��o entre p�ginas"
                  color="purple"
                  detailedDescription="Controla a navega��o entre p�ginas de conversas, incluindo mudan�as de p�gina, tamanho da p�gina e total de resultados. �til para otimizar a pagina��o e performance."
                />
                <ThirdLevel
                  title="Cache de Conversas"
                  icon={<Database className="h-2 w-2" />}
                  isEnabled={logState.conversationCacheEnabled}
                  onToggle={() => {}}
                  description="Armazenamento em cache"
                  color="purple"
                  detailedDescription="Monitora o armazenamento em cache das conversas, incluindo hits, misses e estrat�gias de cache. Fundamental para otimizar a performance de carregamento."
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
                detailedDescription="Monitora todas as mudan�as de estado relacionadas �s conversas, incluindo atualiza��es, sincroniza��o e otimiza��es. Essencial para debugar problemas de estado e re-renderiza��es."
              >
                <ThirdLevel
                  title="Updates de Conversa"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.conversationUpdatesEnabled}
                  onToggle={() => {}}
                  description="Mudan�as de estado"
                  color="purple"
                  detailedDescription="Registra todas as mudan�as de estado das conversas, incluindo atualiza��es de mensagens, mudan�as de status e modifica��es de dados. Essencial para debugar problemas de sincroniza��o."
                />
                <ThirdLevel
                  title="Sincroniza��o"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.conversationSyncEnabled}
                  onToggle={() => {}}
                  description="Sincroniza��o de dados"
                  color="purple"
                  detailedDescription="Monitora a sincroniza��o de dados entre diferentes partes da aplica��o, incluindo conflitos de sincroniza��o e resolu��o de dados. Essencial para manter a consist�ncia dos dados."
                />
                <ThirdLevel
                  title="Otimiza��es"
                  icon={<Zap className="h-2 w-2" />}
                  isEnabled={logState.conversationOptimisticEnabled}
                  onToggle={() => {}}
                  description="Updates otimistas"
                  color="purple"
                  detailedDescription="Controla as atualiza��es otimistas de conversas, incluindo previs�es de estado e corre��es quando necess�rio. Fundamental para melhorar a responsividade da interface."
                />
              </Subcategory>
              <Subcategory
                title="A��es da Sidebar"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.sidebarActionsEnabled}
                onToggle={toggleSidebarActions}
                description="Filtros e navega��o"
                color="purple"
                onToggleAll={toggleAllConversationDetails}
                allEnabled={logState.allConversationDetailsEnabled}
                detailedDescription="Monitora todas as a��es realizadas na sidebar, incluindo filtros, navega��o e redimensionamento. Essencial para debugar problemas de interface e usabilidade."
              >
                <ThirdLevel
                  title="Filtros da Sidebar"
                  icon={<Filter className="h-2 w-2" />}
                  isEnabled={logState.sidebarFiltersEnabled}
                  onToggle={() => {}}
                  description="Aplica��o de filtros"
                  color="purple"
                  detailedDescription="Registra a aplica��o de filtros na sidebar, incluindo crit�rios selecionados e resultados filtrados. �til para otimizar a funcionalidade de filtros."
                />
                <ThirdLevel
                  title="Navega��o"
                  icon={<Navigation className="h-2 w-2" />}
                  isEnabled={logState.sidebarNavigationEnabled}
                  onToggle={() => {}}
                  description="Navega��o entre se��es"
                  color="purple"
                  detailedDescription="Monitora a navega��o entre diferentes se��es da sidebar, incluindo mudan�as de contexto e hist�rico de navega��o. Essencial para debugar problemas de roteamento."
                />
                <ThirdLevel
                  title="Redimensionamento"
                  icon={<Move className="h-2 w-2" />}
                  isEnabled={logState.sidebarResizeEnabled}
                  onToggle={() => {}}
                  description="Ajuste de tamanho"
                  color="purple"
                  detailedDescription="Controla o redimensionamento da sidebar, incluindo mudan�as de largura e ajustes de layout. �til para debugar problemas de responsividade."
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
              description="Controla todos os logs relacionados a conex�es WebSocket, status de assinaturas e atualiza��es em tempo real. Fundamental para debugar problemas de conectividade e sincroniza��o."

            >
              <Subcategory
                title="Eventos WebSocket"
                icon={<Zap className="h-3 w-3" />}
                isEnabled={logState.websocketEventsEnabled}
                onToggle={toggleWebsocketEvents}
                description="Conex�es e desconex�es"
                color="orange"
                detailedDescription="Monitora todos os eventos relacionados ao WebSocket, incluindo conex�es, desconex�es, mensagens e erros. Fundamental para debugar problemas de conectividade em tempo real."
              >
                <ThirdLevel
                  title="Conex�o WebSocket"
                  icon={<Wifi className="h-2 w-2" />}
                  isEnabled={logState.websocketConnectionEnabled}
                  onToggle={() => {}}
                  description="Estados de conex�o"
                  color="orange"
                  detailedDescription="Registra os estados de conex�o do WebSocket, incluindo tentativas de conex�o, estabelecimento e desconex�o. Essencial para debugar problemas de conectividade."
                />
                <ThirdLevel
                  title="Mensagens WebSocket"
                  icon={<MessageSquare className="h-2 w-2" />}
                  isEnabled={logState.websocketMessagesEnabled}
                  onToggle={() => {}}
                  description="Tr�fego de mensagens"
                  color="orange"
                  detailedDescription="Monitora todo o tr�fego de mensagens WebSocket, incluindo mensagens enviadas e recebidas. Fundamental para debugar problemas de comunica��o em tempo real."
                />
                <ThirdLevel
                  title="Erros WebSocket"
                  icon={<AlertCircle className="h-2 w-2" />}
                  isEnabled={logState.websocketErrorsEnabled}
                  onToggle={() => {}}
                  description="Tratamento de erros"
                  color="orange"
                  detailedDescription="Registra todos os erros relacionados ao WebSocket, incluindo falhas de conex�o, timeouts e problemas de comunica��o. Essencial para identificar e corrigir problemas de conectividade."
                />
              </Subcategory>
              <Subcategory
                title="Status de Subscription"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.subscriptionStatusEnabled}
                onToggle={toggleSubscriptionStatus}
                description="Supabase subscriptions"
                color="orange"
                detailedDescription="Monitora o status e ciclo de vida das subscriptions do Supabase, incluindo cria��o, atualiza��o, exclus�o e estado de conex�o. Essencial para debugar problemas de sincroniza��o em tempo real."
              >
                <ThirdLevel
                  title="Cria��o de Subscription"
                  icon={<Plus className="h-2 w-2" />}
                  isEnabled={logState.subscriptionCreateEnabled}
                  onToggle={() => {}}
                  description="Nova subscription"
                  color="orange"
                  detailedDescription="Monitora a cria��o de novas subscriptions do Supabase, incluindo par�metros de configura��o, eventos registrados e status de inicializa��o. Essencial para debugar problemas na cria��o de subscriptions."
                />
                <ThirdLevel
                  title="Atualiza��o de Subscription"
                  icon={<Edit className="h-2 w-2" />}
                  isEnabled={logState.subscriptionUpdateEnabled}
                  onToggle={() => {}}
                  description="Modifica��o de subscription"
                  color="orange"
                  detailedDescription="Controla as modifica��es em subscriptions existentes, incluindo mudan�as de par�metros, eventos e configura��es. Fundamental para rastrear altera��es em subscriptions ativas."
                />
                <ThirdLevel
                  title="Exclus�o de Subscription"
                  icon={<Trash2 className="h-2 w-2" />}
                  isEnabled={logState.subscriptionDeleteEnabled}
                  onToggle={() => {}}
                  description="Remo��o de subscription"
                  color="orange"
                  detailedDescription="Monitora a remo��o e limpeza de subscriptions, incluindo eventos de cleanup e libera��o de recursos. Essencial para verificar se as subscriptions est�o sendo removidas corretamente."
                />
              </Subcategory>
              <Subcategory
                title="Updates em Tempo Real"
                icon={<RefreshCw className="h-3 w-3" />}
                isEnabled={logState.liveUpdatesEnabled}
                onToggle={toggleLiveUpdates}
                description="Sincroniza��o autom�tica"
                color="orange"
                detailedDescription="Controla todos os logs relacionados a atualiza��es em tempo real, incluindo sincroniza��o de dados, resolu��o de conflitos e processamento de filas. Fundamental para debugar problemas de sincroniza��o e consist�ncia de dados."
              >
                <ThirdLevel
                  title="Sincroniza��o"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.liveUpdatesSyncEnabled}
                  onToggle={() => {}}
                  description="Sincroniza��o de dados"
                  color="orange"
                  detailedDescription="Controla o processo de sincroniza��o de dados em tempo real, incluindo frequ�ncia de sincroniza��o, dados sincronizados e status de conectividade. Fundamental para debugar problemas de sincroniza��o."
                />
                <ThirdLevel
                  title="Conflitos"
                  icon={<AlertCircle className="h-2 w-2" />}
                  isEnabled={logState.liveUpdatesConflictEnabled}
                  onToggle={() => {}}
                  description="Resolu��o de conflitos"
                  color="orange"
                  detailedDescription="Monitora a detec��o e resolu��o de conflitos durante atualiza��es em tempo real, incluindo tipos de conflito, estrat�gias de resolu��o e resultados. Essencial para debugar problemas de consist�ncia de dados."
                />
                <ThirdLevel
                  title="Fila de Updates"
                  icon={<List className="h-2 w-2" />}
                  isEnabled={logState.liveUpdatesQueueEnabled}
                  onToggle={() => {}}
                  description="Processamento em fila"
                  color="orange"
                  detailedDescription="Controla o processamento de updates em fila, incluindo tamanho da fila, tempo de processamento e prioriza��o de updates. Fundamental para debugar gargalos no processamento de atualiza��es."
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
              description="Controla todos os logs relacionados a performance, incluindo carregamento de m�dia, opera��es de cache e renderiza��o. Essencial para identificar gargalos e otimiza��es."

            >
              <Subcategory
                title="Carregamento de M�dia"
                icon={<Image className="h-3 w-3" />}
                isEnabled={logState.mediaLoadingEnabled}
                onToggle={toggleMediaLoading}
                description="Imagens e v�deos"
                color="red"
                detailedDescription="Monitora o carregamento e processamento de arquivos de m�dia, incluindo imagens, v�deos e �udios. Essencial para identificar gargalos no carregamento de m�dia e otimizar a experi�ncia do usu�rio."
              >
                <ThirdLevel
                  title="Carregamento de Imagens"
                  icon={<Image className="h-2 w-2" />}
                  isEnabled={logState.mediaImageLoadingEnabled}
                  onToggle={() => {}}
                  description="Processamento de imagens"
                  color="red"
                  detailedDescription="Monitora o carregamento e processamento de imagens, incluindo formatos, compress�o, lazy loading e otimiza��es. Essencial para debugar problemas de carregamento de imagens."
                />
                <ThirdLevel
                  title="Carregamento de V�deos"
                  icon={<Video className="h-2 w-2" />}
                  isEnabled={logState.mediaVideoLoadingEnabled}
                  onToggle={() => {}}
                  description="Processamento de v�deos"
                  color="red"
                  detailedDescription="Controla o carregamento e streaming de v�deos, incluindo formatos, qualidade, buffering e reprodu��o. Fundamental para debugar problemas de carregamento de v�deos."
                />
                <ThirdLevel
                  title="Carregamento de �udio"
                  icon={<Volume2 className="h-2 w-2" />}
                  isEnabled={logState.mediaAudioLoadingEnabled}
                  onToggle={() => {}}
                  description="Processamento de �udio"
                  color="red"
                  detailedDescription="Monitora o carregamento e processamento de arquivos de �udio, incluindo formatos, compress�o e reprodu��o. Essencial para debugar problemas de carregamento de �udio."
                />
                <ThirdLevel
                  title="Thumbnails"
                  icon={<Image className="h-2 w-2" />}
                  isEnabled={logState.mediaThumbnailEnabled}
                  onToggle={() => {}}
                  description="Gera��o de thumbnails"
                  color="red"
                  detailedDescription="Controla a gera��o e cache de thumbnails para m�dia, incluindo cria��o, armazenamento e carregamento. Fundamental para otimizar a visualiza��o de listas de m�dia."
                />
              </Subcategory>
              <Subcategory
                title="Performance do Cache"
                icon={<TrendingUp className="h-3 w-3" />}
                isEnabled={logState.cachePerformanceEnabled}
                onToggle={toggleCachePerformance}
                description="Tempos de resposta"
                color="red"
                detailedDescription="Analisa a performance das opera��es de cache, incluindo tempos de resposta, hit rates e efici�ncia das estrat�gias de cache. Fundamental para otimizar a performance geral da aplica��o."
              >
                <ThirdLevel
                  title="Taxa de Hit"
                  icon={<Target className="h-2 w-2" />}
                  isEnabled={logState.cacheHitRateEnabled}
                  onToggle={() => {}}
                  description="Efici�ncia do cache"
                  color="red"
                  detailedDescription="Monitora a taxa de sucesso do cache (hit rate), incluindo estat�sticas de hits vs misses e efici�ncia das estrat�gias de cache. Essencial para otimizar a performance do cache."
                />
                <ThirdLevel
                  title="Tamanho do Cache"
                  icon={<Database className="h-2 w-2" />}
                  isEnabled={logState.cacheSizeEnabled}
                  onToggle={() => {}}
                  description="Uso de mem�ria"
                  color="red"
                  detailedDescription="Controla o tamanho e uso de mem�ria do cache, incluindo crescimento, limites e otimiza��es de espa�o. Fundamental para evitar vazamentos de mem�ria e otimizar o uso de recursos."
                />
                <ThirdLevel
                  title="Evic��o de Cache"
                  icon={<Trash2 className="h-2 w-2" />}
                  isEnabled={logState.cacheEvictionEnabled}
                  onToggle={() => {}}
                  description="Remo��o autom�tica"
                  color="red"
                  detailedDescription="Monitora a remo��o autom�tica de dados do cache, incluindo pol�ticas de evic��o, crit�rios de remo��o e limpeza autom�tica. Essencial para gerenciar o ciclo de vida do cache."
                />
              </Subcategory>
              <Subcategory
                title="Performance de Renderiza��o"
                icon={<Activity className="h-3 w-3" />}
                isEnabled={logState.renderingPerformanceEnabled}
                onToggle={toggleRenderingPerformance}
                description="React rendering"
                color="red"
                detailedDescription="Monitora a performance de renderiza��o do React, incluindo re-renders, tempo de renderiza��o e otimiza��es de componentes. Essencial para identificar componentes que causam lentid�o na interface."
              >
                <ThirdLevel
                  title="Re-renders"
                  icon={<RefreshCw className="h-2 w-2" />}
                  isEnabled={logState.renderingReRendersEnabled}
                  onToggle={() => {}}
                  description="Ciclos de renderiza��o"
                  color="red"
                  detailedDescription="Monitora os ciclos de re-renderiza��o dos componentes React, incluindo frequ�ncia, causas e impacto na performance. Essencial para identificar componentes que renderizam desnecessariamente."
                />
                <ThirdLevel
                  title="Memoiza��o"
                  icon={<Zap className="h-2 w-2" />}
                  isEnabled={logState.renderingMemoizationEnabled}
                  onToggle={() => {}}
                  description="Otimiza��es de memo"
                  color="red"
                  detailedDescription="Controla a efic�cia das otimiza��es de memoiza��o (useMemo, useCallback, React.memo), incluindo cache hits e impacto na performance. Fundamental para otimizar componentes React."
                />
                <ThirdLevel
                  title="Virtualiza��o"
                  icon={<List className="h-2 w-2" />}
                  isEnabled={logState.renderingVirtualizationEnabled}
                  onToggle={() => {}}
                  description="Renderiza��o virtual"
                  color="red"
                  detailedDescription="Monitora a performance da renderiza��o virtual de listas grandes, incluindo viewport, scroll performance e otimiza��es de DOM. Essencial para otimizar listas com muitos itens."
                />
              </Subcategory>
            </Category>
            )}

            {/* Business Logic */}
            {shouldShowCategory('businessDebugEnabled') && (
            <Category
              title="L�gica de Neg�cio"
              icon={<Briefcase className="h-4 w-4" />}
              isEnabled={false}
              onToggle={() => {}}
              color="purple"
              onToggleAll={toggleAllBusiness}
              allEnabled={logState.allBusinessEnabled}
              description="Controla todos os logs relacionados � l�gica de neg�cio, incluindo contexto de deals, permiss�es de usu�rio e eventos de autentica��o. Essencial para debugar regras de neg�cio e seguran�a."

            >
              <Subcategory
                title="Contexto de Deals"
                icon={<Briefcase className="h-3 w-3" />}
                isEnabled={logState.dealContextEnabled}
                onToggle={toggleDealContext}
                description="DealContext e QuickActions"
                detailedDescription="Monitora o contexto e estado dos deals, incluindo mudan�as de estado, a��es r�pidas e transi��es. Essencial para debugar problemas na l�gica de neg�cio relacionada a deals."
              />
              <Subcategory
                title="Permiss�es de Usu�rio"
                icon={<UserCheck className="h-3 w-3" />}
                isEnabled={logState.userPermissionsEnabled}
                onToggle={toggleUserPermissions}
                description="useUserPermissions hooks"
                detailedDescription="Controla todos os logs relacionados �s permiss�es de usu�rio, incluindo verifica��es de acesso, mudan�as de perfil e valida��es de seguran�a. Fundamental para debugar problemas de autoriza��o e controle de acesso."
              />
              <Subcategory
                title="Eventos de Autentica��o"
                icon={<Shield className="h-3 w-3" />}
                isEnabled={logState.authEventsEnabled}
                onToggle={toggleAuthEvents}
                description="Login/logout/token refresh"
                detailedDescription="Monitora todos os eventos relacionados � autentica��o, incluindo login, logout, refresh de tokens e mudan�as de estado de autentica��o. Essencial para debugar problemas de seguran�a e sess�o."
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
              description="Controla todos os logs relacionados ao sistema core, incluindo conex�es Vite, estado de autentica��o e perfil do usu�rio. Fundamental para debugar problemas de infraestrutura e configura��o."

            >
              <Subcategory
                title="Conex�o Vite"
                icon={<Zap className="h-3 w-3" />}
                isEnabled={logState.viteConnectionEnabled}
                onToggle={toggleViteConnection}
                description="[vite] connecting/connected"
                detailedDescription="Monitora a conex�o com o servidor de desenvolvimento Vite, incluindo status de conex�o, hot reload e mensagens de build. Essencial para debugar problemas de desenvolvimento e hot reload."
              />
              <Subcategory
                title="Estado de Autentica��o"
                icon={<Shield className="h-3 w-3" />}
                isEnabled={logState.authStateEnabled}
                onToggle={toggleAuthState}
                description="AuthContext state changes"
                detailedDescription="Controla todas as mudan�as de estado no contexto de autentica��o, incluindo transi��es de estado, persist�ncia e sincroniza��o. Fundamental para debugar problemas de estado de autentica��o."
              />
              <Subcategory
                title="Perfil do Usu�rio"
                icon={<UserCheck className="h-3 w-3" />}
                isEnabled={logState.userProfileEnabled}
                onToggle={toggleUserProfile}
                description="useUserPermissions profile/loading"
                detailedDescription="Monitora o carregamento e atualiza��o do perfil do usu�rio, incluindo estados de loading, dados do perfil e mudan�as de informa��es. Essencial para debugar problemas de carregamento de dados do usu�rio."
              />
            </Category>
            )}
          </div>
          </div>

          {/* ?? CONTEXTO AUTOM�TICO DA P�GINA ATUAL */}
          {currentContext && (
            <div className="border-t border-slate-700/50 p-3 bg-gradient-to-r from-blue-900/50 to-purple-900/50">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-blue-200 flex items-center gap-2">
                  ?? Contexto Autom�tico da P�gina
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
                    <div className="text-blue-300">Terceiro N�vel</div>
                  </div>
                </div>
                
                <div className="text-xs text-blue-400">
                  ? Controles filtrados automaticamente para esta p�gina
                </div>
              </div>
            </div>
          )}

          {/* ?? SISTEMA DE MAPEAMENTO AUTOM�TICO */}
          <div className="border-t border-slate-700/50 p-3 bg-slate-800/50">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                ?? Mapeamento Autom�tico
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
                  console.log('?? Regenerando mapeamentos autom�ticos...');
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
              �
            </button>
          </div>
        </div>
      )}
    </div>
  );
};