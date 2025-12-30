/**
 * AtendimentoLiveSidebar - Componente Refatorado ✨
 * 
 * REFATORAÇÃO COMPLETA:
 * ❌ ANTES: 1.080 linhas monolíticas
 * ✅ DEPOIS: ~150 linhas (orquestrador) + subcomponentes modulares
 * 
 * Arquitetura:
 * ✅ Component Folder Pattern
 * ✅ Hooks privados (lógica de negócio)
 * ✅ Subcomponentes reutilizáveis
 * ✅ Utils organizados
 * ✅ CSS Module integrado
 * ✅ Totalmente testável
 */

import React, { useCallback } from 'react';
import { Badge } from "@/core/ui/library/badge";
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import type { ConversationSelection } from '../../../whatsapp-live/types/index';
import { useUserRole } from '@/core/modules/users/hooks/useUserRole';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

// Subcomponentes PRIVADOS
import { FilterButtons } from './components/FilterButtons';
import { InstanceSelect } from './components/InstanceSelect';
import { SellerSelect } from './components/SellerSelect';
import { SearchBar } from './components/SearchBar';
import { ConversationsList } from './components/ConversationsList';
import { InstanceSettingsDialog } from './components/InstanceSettingsDialog';
import { Settings } from 'lucide-react';
import { Button } from "@/core/ui/library/button";

// Hooks PRIVADOS
import { useSidebarState } from './hooks/useSidebarState';
import { useConversationData } from './hooks/useConversationData';
import { useConversationFilters } from './hooks/useConversationFilters';

// CSS Module
import styles from './AtendimentoLiveSidebar.module.css';

export interface AtendimentoLiveSidebarProps {
  instanceName: string;
  instanceId?: string;
  allConversations: ChatConversation[];
  queueConversations: ChatConversation[];
  activeConversations: ChatConversation[];
  selected: ConversationSelection | null;
  onSelectConversation: (selection: ConversationSelection) => void;
  onRefreshQueue?: () => void;
  onLoadMore?: () => Promise<number | void>;
  hasMore?: () => Promise<boolean>;
}

/**
 * Sidebar de conversas para Atendimento Live
 * Combina filtros, busca e lista de conversas do WhatsApp
 */
export const AtendimentoLiveSidebar: React.FC<AtendimentoLiveSidebarProps> = ({
  instanceName: activeInstanceName,
  instanceId: activeInstanceId,
  allConversations,
  queueConversations,
  activeConversations,
  selected,
  onSelectConversation,
  onRefreshQueue,
  onLoadMore,
  hasMore,
}) => {
  // ===== HOOKS =====
  const { isAdmin } = useUserRole();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  
  // Estado local
  const {
    filter,
    setFilter,
    search,
    setSearch,
    selectedUserId,
    setSelectedUserId,
    selectedInstance,
    setSelectedInstance,
    adminAccordionOpen,
    setAdminAccordionOpen,
    vendedoresAccordionOpen,
    setVendedoresAccordionOpen,
  } = useSidebarState();

  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);

  // Dados e queries
  const {
    chats,
    loading,
    todasCount,
    conversationsByIdentifier,
    instances,
    sellers,
  } = useConversationData({
    instanceName: activeInstanceName,
    selectedInstance,
    allConversations,
    isAdmin,
    companyId,
  });

  // Identificar a instância ativa para mostrar o badge "Ativa" no select
  const currentInstanceInfo = instances.find(inst => 
    (activeInstanceId && inst.id === activeInstanceId) || 
    (activeInstanceName && inst.name === activeInstanceName)
  );
  const currentInstanceName = currentInstanceInfo?.name || activeInstanceName;

  // Filtros e conversas filtradas
  const { counts, filtered } = useConversationFilters({
    filter,
    search,
    selectedUserId,
    selectedInstance,
    chats,
    queueConversations,
    activeConversations,
    allConversations,
    conversationsByIdentifier,
    sellers,
    isAdmin,
    todasCount,
    instances,
    companyId,
  });

  // Implementar hasMore e onLoadMore se não fornecidos
  // Comparar quantidade carregada do banco com total disponível
  const hasMoreConversations = React.useCallback(async () => {
    if (hasMore) {
      return await hasMore(); // Se fornecido, usar o fornecido
    }
    // Caso contrário, verificar se há mais conversas disponíveis
    // O useLiveConversations já busca todas até 1000 por página, então:
    // 1. Se temos 1000+ conversas carregadas, pode haver mais (limite do Supabase)
    // 2. Se o total no banco (todasCount) é maior que as carregadas, há mais
    const loadedCount = allConversations.length;
    const totalInDatabase = todasCount || loadedCount;
    
    // Se temos exatamente 1000 ou mais, provavelmente há mais (limite do Supabase)
    const mightHaveMore = loadedCount >= 1000;
    // Se o total no banco é maior que o carregado, definitivamente há mais
    const definitelyHasMore = totalInDatabase > loadedCount;
    
    const result = mightHaveMore || definitelyHasMore;
    console.log(`🔍 [AtendimentoLiveSidebar] Verificando hasMore:`, {
      loadedCount,
      totalInDatabase,
      filteredCount: filtered.length,
      mightHaveMore,
      definitelyHasMore,
      result
    });
    return result;
  }, [hasMore, allConversations.length, todasCount, filtered.length]);

  const handleLoadMore = React.useMemo(() => {
    if (onLoadMore) return onLoadMore; // Se fornecido, usar o fornecido
    // Caso contrário, retornar função vazia (o hook useLiveConversations já busca todas as conversas)
    return async () => {
      console.warn('⚠️ [AtendimentoLiveSidebar] onLoadMore não implementado - useLiveConversations já busca todas as conversas');
      return 0;
    };
  }, [onLoadMore]);

  // Debug: log das conversas filtradas
  React.useEffect(() => {
    console.log('🔍 [AtendimentoLiveSidebar] Estado das conversas:', {
      filteredCount: filtered.length,
      allConversationsCount: allConversations.length,
      chatsCount: chats.length,
      filter,
      search,
      selectedInstance,
      hasOnLoadMore: !!onLoadMore,
      hasHasMore: !!hasMore,
      firstFiltered: filtered[0] || null,
      firstAllConversation: allConversations[0] || null,
      firstChat: chats[0] || null
    });
    
    // Se há conversas no banco mas não há filtradas, pode ser um problema de filtragem
    if (allConversations.length > 0 && filtered.length === 0 && !loading) {
      console.warn('⚠️ [AtendimentoLiveSidebar] Há conversas no banco mas nenhuma foi filtrada!', {
        allConversationsCount: allConversations.length,
        filter,
        search,
        selectedInstance,
        chatsCount: chats.length
      });
    }
  }, [filtered.length, allConversations.length, chats.length, filter, search, selectedInstance, onLoadMore, hasMore, filtered, allConversations, chats, loading]);

  // ===== HANDLERS =====
  const memoizedSelectConversation = useCallback((selection: ConversationSelection) => {
    onSelectConversation(selection);
  }, [onSelectConversation]);

  // ===== RENDER =====
  if (!activeInstanceName) {
    return (
      <div className={styles.emptyState}>
        Selecione/ative uma instância do WhatsApp para visualizar as conversas.
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* ===== HEADER COM FILTROS ===== */}
      <div className={styles.header}>
        {/* Título e contador */}
        <div className={styles.titleSection}>
          <h3 className={styles.title}>Conversas</h3>
          <Badge variant="default" className={styles.countBadge}>
            {/* Mostrar o total real usando counts[filter] que já calcula o total correto */}
            {counts[filter] ?? filtered.length}
          </Badge>
        </div>
        
        {/* ===== FILTROS DE CATEGORIA (Subcomponente) ===== */}
        <FilterButtons
          activeFilter={filter}
          counts={counts}
          onChange={setFilter}
        />
        
        {/* ===== SELECT DE INSTÂNCIA (Subcomponente) ===== */}
        <div className="flex gap-1">
          <div className="flex-1">
            <InstanceSelect
              value={selectedInstance}
              onChange={setSelectedInstance}
              instances={instances}
              currentInstance={currentInstanceName}
            />
          </div>
          <Button
            variant="ghost" 
            size="icon"
            className="shrink-0 h-10 w-10 text-muted-foreground hover:text-foreground"
            onClick={() => setIsSettingsOpen(true)}
            disabled={!selectedInstance || selectedInstance === 'all'}
            title="Configurações da Instância"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>

        <InstanceSettingsDialog 
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          instanceId={selectedInstance !== 'all' ? selectedInstance : ''}
          instanceName={currentInstanceName}
        />
        
        {/* ===== SELECT DE VENDEDOR (Subcomponente - Admin only) ===== */}
        {isAdmin && (
          <SellerSelect
            value={selectedUserId}
            onChange={setSelectedUserId}
            sellers={sellers}
            allConversations={allConversations}
            selectedInstance={selectedInstance}
            instances={instances}
            adminAccordionOpen={adminAccordionOpen}
            vendedoresAccordionOpen={vendedoresAccordionOpen}
            onAdminAccordionToggle={() => setAdminAccordionOpen(!adminAccordionOpen)}
            onVendedoresAccordionToggle={() => setVendedoresAccordionOpen(!vendedoresAccordionOpen)}
          />
        )}
        
        {/* ===== BARRA DE BUSCA (Subcomponente) ===== */}
        <SearchBar
          value={search}
          onChange={setSearch}
        />
      </div>

      {/* ===== LISTA DE CONVERSAS (Subcomponente) ===== */}
      <div className={styles.listContainer}>
        <ConversationsList
          conversations={filtered}
          selected={selected}
          onSelectConversation={memoizedSelectConversation}
          instance={activeInstanceName}
          instanceId={activeInstanceId}
          loading={loading}
          conversationsByIdentifier={conversationsByIdentifier}
          className={styles.conversationsList}
          onLoadMore={handleLoadMore}
          hasMore={hasMoreConversations}
        />
      </div>
    </div>
  );
};


