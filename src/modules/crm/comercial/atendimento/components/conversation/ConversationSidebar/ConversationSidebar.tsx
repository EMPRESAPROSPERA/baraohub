import React, { useState, useMemo, useCallback } from 'react';
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { 
  Search, 
  DollarSign, 
  Shield, 
  Briefcase, 
  Zap, 
  Filter, 
  MessageCircle,
  Calendar, 
  List, 
  Mail,
  Users
} from 'lucide-react';
import { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { useUserRole } from '@/core/modules/users/hooks/useUserRole';
import styles from './ConversationSidebar.module.css';

interface ConversationSidebarProps {
  queueConversations: any[];
  activeConversations: any[];
  selectedConversation: ChatConversation | null;
  onSelectConversation: (conversation: any) => void;
  isLoading: boolean;
  onRefreshQueue?: () => void;
}

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  queueConversations,
  activeConversations,
  selectedConversation,
  onSelectConversation,
  isLoading,
  onRefreshQueue
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const { isAdmin, isSupervisor } = useUserRole();
  
  const navigationItems = [
    { icon: DollarSign, label: 'Leads', count: null },
    { icon: Shield, label: 'Seguros', count: null },
    { icon: Briefcase, label: 'Gestão de Carteira', count: null },
    { icon: Zap, label: 'Lista Plug', count: null },
    { icon: Filter, label: 'Novo Funil de Vendas', count: null },
    { icon: MessageCircle, label: 'Chats', count: activeConversations.length + queueConversations.length },
    { icon: Calendar, label: 'Calendário', count: 35 },
    { icon: List, label: 'Listas', count: null },
    { icon: Mail, label: 'E-mail', count: null },
  ];

  const teamItems = [
    { icon: Users, label: 'MENÇÕES & CHATS DE EQUIPE', count: 1 },
  ];

  return (
    <div className={styles.container}>
      {/* Header com busca */}
      <div className={styles.header}>
        <div className={styles.searchContainer}>
          <Search className={styles.searchIcon} />
          <Input
            placeholder="Buscar"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>
          
      {/* Navegação principal */}
      <div className={styles.navigation}>
        <nav className={styles.navList}>
          {navigationItems.map((item) => (
            <Button
              key={item.label}
              variant="ghost"
              className={styles.navButton}
            >
              <item.icon className={styles.navIcon} />
              <span className={styles.navLabel}>{item.label}</span>
              {item.count !== null && item.count > 0 && (
                <Badge variant="destructive" className={styles.navBadge}>
                  {item.count}
                </Badge>
              )}
            </Button>
          ))}
        </nav>

        {/* Seção de equipe */}
        <div className={styles.teamSection}>
          <div className={styles.teamTitle}>
            MENÇÕES & CHATS DE EQUIPE
          </div>
          <nav className={styles.teamList}>
            {teamItems.map((item) => (
              <Button
                key={item.label}
                variant="ghost"
                className={styles.teamButton}
              >
                <item.icon className={styles.navIcon} />
                <span className={styles.teamButtonLabel}>{item.label}</span>
                {item.count !== null && item.count > 0 && (
                  <Badge variant="destructive" className={styles.navBadge}>
                    {item.count}
                  </Badge>
                )}
              </Button>
            ))}
          </nav>
        </div>
      </div>
        
      {/* Footer com estatísticas */}
      <div className={styles.footer}>
        <div className={styles.footerTitle}>Estatísticas</div>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Conversas ativas:</span>
            <span className={styles.statValue}>{activeConversations.length}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Na fila:</span>
            <span className={styles.statValue}>{queueConversations.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};