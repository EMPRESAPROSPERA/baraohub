import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { ChevronDown, ChevronRight } from 'lucide-react';
import styles from './SellerSelect.module.css';

export interface Seller {
  id: string;
  name: string;
  role: string;
  chatCount: number;
}

interface Conversation {
  assigned_to?: string;
  wa_instance_name?: string;
}

import type { InstanceInfo } from '../../hooks/useConversationData';

export interface SellerSelectProps {
  value: string;
  onChange: (value: string) => void;
  sellers: Seller[];
  allConversations: Conversation[];
  selectedInstance: string; // Agora é um ID
  instances: InstanceInfo[]; // Lista de instâncias para buscar nome pelo ID
  adminAccordionOpen: boolean;
  vendedoresAccordionOpen: boolean;
  onAdminAccordionToggle: () => void;
  onVendedoresAccordionToggle: () => void;
}

export const SellerSelect: React.FC<SellerSelectProps> = ({
  value,
  onChange,
  sellers,
  allConversations,
  selectedInstance,
  instances,
  adminAccordionOpen,
  vendedoresAccordionOpen,
  onAdminAccordionToggle,
  onVendedoresAccordionToggle,
}) => {
  // Filtrar conversas por instância selecionada (agora usa ID)
  const conversationsToCount = selectedInstance === 'all' 
    ? allConversations 
    : allConversations.filter((conv: unknown) => {
        // Priorizar instance_id
        const instanceId = conv.instance_id || conv.wa_instance_id;
        if (instanceId) {
          return instanceId === selectedInstance;
        }
        // Fallback: comparar por nome (para compatibilidade)
        const selectedInstanceInfo = instances.find(inst => inst.id === selectedInstance);
        const instanceNameToMatch = selectedInstanceInfo?.name || selectedInstance;
        const instanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
        return instanceName === instanceNameToMatch;
      });

  console.log('🔍 [SellerSelect] Sellers recebidos:', sellers.length);
  if (sellers.length > 0) {
    console.log('📋 [SellerSelect] Primeiro seller:', sellers[0]);
    const sellersInfo = sellers.map(s => ({ 
      name: s.name, 
      role: s.role, 
      roleType: typeof s.role,
      roleString: String(s.role),
      roleLower: String(s.role).toLowerCase(),
      chats: s.chatCount 
    }));
    console.log('📋 [SellerSelect] Todos os sellers:', sellersInfo);
    console.table(sellersInfo); // Tabela mais fácil de ler
  }
  
  const admins = sellers.filter(s => {
    const role = (s.role || '').toString().toLowerCase();
    const isAdmin = role === 'admin' || role === 'superadmin';
    return isAdmin;
  });
  
  const vendedores = sellers.filter(s => {
    const role = (s.role || '').toString().toLowerCase();
    // Aceitar mais variações de roles
    const validRoles = ['vendedor', 'supervisor', 'manager', 'user', 'colaborador', 'comercial'];
    const isValid = validRoles.includes(role);
    if (!isValid && role !== 'admin' && role !== 'superadmin') {
      console.warn('⚠️ [SellerSelect] Role não reconhecido:', s.name, 'role:', role, 'tipo:', typeof s.role);
    }
    return isValid;
  });
  
  console.log('📊 [SellerSelect] Admins:', admins.length, 'Vendedores:', vendedores.length);
  const uniqueRoles = [...new Set(sellers.map(s => String(s.role).toLowerCase()))];
  console.log('📋 [SellerSelect] Roles únicos encontrados:', uniqueRoles);
  console.log('📋 [SellerSelect] Roles que NÃO foram classificados como vendedor:', 
    uniqueRoles.filter(r => !['vendedor', 'supervisor', 'manager', 'user', 'colaborador', 'comercial', 'admin', 'superadmin'].includes(r))
  );

  const renderSelectValue = () => {
    if (value === 'all') {
      return (
        <div className={styles.selectValueGrid}>
          <span>👥 Todos atendentes</span>
          <span className={`${styles.selectValueBadge} ${styles.selectValueBadgeBlue}`}>
          {conversationsToCount.filter(c => c.assigned_to).length}
          </span>
        </div>
      );
    }
    
    if (value === 'unassigned') {
      return (
        <div className={styles.selectValueGrid}>
          <span>🚫 Não atribuídos</span>
          <span className={`${styles.selectValueBadge} ${styles.selectValueBadgeRed}`}>
            {conversationsToCount.filter(c => !c.assigned_to).length}
          </span>
        </div>
      );
    }
    
    if (value === 'admin-group') {
      return (
        <div className={styles.selectValueGrid}>
          <span>👑 Administradores</span>
          <span className={`${styles.selectValueBadge} ${styles.selectValueBadgeAmber}`}>
            {admins.length} • {admins.reduce((sum, s) => sum + s.chatCount, 0)}
          </span>
        </div>
      );
    }
    
    if (value === 'vendedores-group') {
      return (
        <div className={styles.selectValueGrid}>
          <span>💼 Vendedores</span>
          <span className={`${styles.selectValueBadge} ${styles.selectValueBadgeBlue}`}>
            {vendedores.length} • {vendedores.reduce((sum, s) => sum + s.chatCount, 0)}
          </span>
        </div>
      );
    }
    
    const seller = sellers.find(s => s.id === value);
    if (seller) {
      return (
        <div className={styles.selectValueGrid}>
          <span>
            {seller.role === 'admin' ? '👑' : seller.role === 'supervisor' ? '👥' : '👤'} {seller.name}
          </span>
          <span className={`${styles.selectValueBadge} ${styles.selectValueBadgeGreen}`}>
            {seller.chatCount || 0}
          </span>
        </div>
      );
    }
    
    return null;
  };

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={styles.trigger}>
        <SelectValue placeholder="🔍 Filtrar por vendedor...">
          {renderSelectValue()}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className={styles.content} style={{ width: 'var(--radix-select-trigger-width)' }}>
        {/* Filtros gerais */}
        <div className={styles.filtrosContainer}>
          <button 
            className={`${styles.filtroButton} ${styles.filtroButtonBlue}`}
            onClick={() => onChange('all')}
            type="button"
          >
            <div className={styles.filtroGrid}>
              <div className={styles.filtroLeft}>
                {value === 'all' ? (
                  <span className={`${styles.filtroCheck} ${styles.filtroCheckBlue}`}>✓</span>
                ) : (
                  <span className={styles.filtroCheckPlaceholder}></span>
                )}
                <div className={`${styles.filtroAvatar} ${styles.filtroAvatarBlue}`}>
                  <span className={`${styles.filtroIcon} ${styles.filtroIconBlue}`}>👥</span>
                </div>
                <span className={styles.filtroName}>Todos atendentes</span>
              </div>
              <div className={styles.filtroBadgeWrapper}>
                <span className={`${styles.filtroBadgeLeft} ${styles.filtroBadgeLeftBlue}`}>
                  {sellers.length}
                </span>
                <span className={`${styles.filtroBadgeRight} ${styles.filtroBadgeRightBlue}`}>
                  {conversationsToCount.filter(c => c.assigned_to).length}
                </span>
              </div>
            </div>
          </button>
          
          <button 
            className={`${styles.filtroButton} ${styles.filtroButtonRed}`}
            onClick={() => onChange('unassigned')}
            type="button"
          >
            <div className={styles.filtroGrid}>
              <div className={styles.filtroLeft}>
                {value === 'unassigned' ? (
                  <span className={`${styles.filtroCheck} ${styles.filtroCheckRed}`}>✓</span>
                ) : (
                  <span className={styles.filtroCheckPlaceholder}></span>
                )}
                <div className={`${styles.filtroAvatar} ${styles.filtroAvatarRed}`}>
                  <span className={`${styles.filtroIcon} ${styles.filtroIconRed}`}>🚫</span>
                </div>
                <span className={styles.filtroName}>Não atribuídos</span>
              </div>
              <div className={styles.filtroBadgeWrapper}>
                <span className={`${styles.filtroBadgeLeft} ${styles.filtroBadgeLeftRed}`}>
                  0
                </span>
                <span className={`${styles.filtroBadgeRight} ${styles.filtroBadgeRightRed}`}>
                  {conversationsToCount.filter(c => !c.assigned_to).length}
                </span>
              </div>
            </div>
          </button>
        </div>
        
        {/* Categoria Admins */}
        {admins.length > 0 && (
          <div className={styles.categoriaContainer}>
            <button 
              className={`${styles.categoriaButton} ${styles.categoriaButtonAmber}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAdminAccordionToggle();
              }}
              type="button"
            >
              <div className={styles.categoriaGrid}>
                <div className={styles.categoriaLeft}>
                  {adminAccordionOpen ? (
                    <ChevronDown className={`${styles.categoriaChevron} ${styles.categoriaChevronAmber}`} />
                  ) : (
                    <ChevronRight className={`${styles.categoriaChevron} ${styles.categoriaChevronAmber}`} />
                  )}
                  <div className={`${styles.categoriaAvatar} ${styles.categoriaAvatarAmber}`}>
                    <span className={`${styles.categoriaIcon} ${styles.categoriaIconAmber}`}>👑</span>
                  </div>
                  <span className={styles.categoriaName}>Administradores</span>
                </div>
                <div className={styles.categoriaBadgeWrapper}>
                  <span className={`${styles.categoriaBadgeLeft} ${styles.categoriaBadgeLeftAmber}`}>
                    {admins.length}
                  </span>
                  <span className={`${styles.categoriaBadgeRight} ${styles.categoriaBadgeRightAmber}`}>
                    {admins.reduce((sum, s) => sum + s.chatCount, 0)}
                  </span>
                </div>
              </div>
            </button>
            
            {adminAccordionOpen && (
              <div className={styles.accordionContainer}>
                {admins.map((seller) => (
                  <SelectItem 
                    key={seller.id} 
                    value={seller.id} 
                    className={`${styles.itemIndividual} ${styles.itemIndividualAmber}`}
                  >
                    <div className={styles.itemIndividualWrapper}>
                      {value === seller.id ? (
                        <span className={`${styles.itemIndividualCheck} ${styles.itemIndividualCheckAmber}`}>✓</span>
                      ) : (
                        <span className={styles.itemIndividualCheckPlaceholder}></span>
                      )}
                      <div className={`${styles.itemIndividualAvatar} ${styles.itemIndividualAvatarAmber}`}>
                        <span className={`${styles.itemIndividualIcon} ${styles.itemIndividualIconAmber}`}>👑</span>
                      </div>
                      <div className={styles.itemIndividualInfo}>
                        <span className={styles.itemIndividualName}>{seller.name}</span>
                        <span className={`${styles.itemIndividualRole} ${styles.itemIndividualRoleAmber}`}>Admin</span>
                      </div>
                      <span className={`${styles.itemIndividualBadge} ${
                        seller.chatCount > 0 ? styles.itemIndividualBadgeGreen : styles.itemIndividualBadgeGray
                      }`}>
                        {seller.chatCount}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </div>
            )}
          </div>
        )}
        
        {/* Categoria Vendedores */}
        {vendedores.length > 0 && (
          <div className={styles.categoriaContainer}>
            <button 
              className={`${styles.categoriaButton} ${styles.categoriaButtonBlue}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onVendedoresAccordionToggle();
              }}
              type="button"
            >
              <div className={styles.categoriaGrid}>
                <div className={styles.categoriaLeft}>
                  {vendedoresAccordionOpen ? (
                    <ChevronDown className={`${styles.categoriaChevron} ${styles.categoriaChevronBlue}`} />
                  ) : (
                    <ChevronRight className={`${styles.categoriaChevron} ${styles.categoriaChevronBlue}`} />
                  )}
                  <div className={`${styles.categoriaAvatar} ${styles.categoriaAvatarBlue}`}>
                    <span className={`${styles.categoriaIcon} ${styles.categoriaIconBlue}`}>💼</span>
                  </div>
                  <span className={styles.categoriaName}>Vendedores</span>
                </div>
                <div className={styles.categoriaBadgeWrapper}>
                  <span className={`${styles.categoriaBadgeLeft} ${styles.categoriaBadgeLeftBlue}`}>
                    {vendedores.length}
                  </span>
                  <span className={`${styles.categoriaBadgeRight} ${styles.categoriaBadgeRightBlue}`}>
                    {vendedores.reduce((sum, s) => sum + s.chatCount, 0)}
                  </span>
                </div>
              </div>
            </button>
            
            {vendedoresAccordionOpen && (
              <div className={styles.accordionContainer}>
                {vendedores.map((seller) => (
                  <SelectItem 
                    key={seller.id} 
                    value={seller.id} 
                    className={`${styles.itemIndividual} ${styles.itemIndividualBlue}`}
                  >
                    <div className={styles.itemIndividualWrapper}>
                      {value === seller.id ? (
                        <span className={`${styles.itemIndividualCheck} ${styles.itemIndividualCheckBlue}`}>✓</span>
                      ) : (
                        <span className={styles.itemIndividualCheckPlaceholder}></span>
                      )}
                      <div className={`${styles.itemIndividualAvatar} ${styles.itemIndividualAvatarBlue}`}>
                        <span className={`${styles.itemIndividualIcon} ${styles.itemIndividualIconBlue}`}>
                          {seller.role === 'supervisor' ? '👥' : '👤'}
                        </span>
                      </div>
                      <div className={styles.itemIndividualInfo}>
                        <div className={styles.itemIndividualNameWrapper}>
                          <span className={styles.itemIndividualName}>{seller.name}</span>
                          {seller.role === 'supervisor' && (
                            <span className={styles.itemIndividualSupBadge}>
                              SUP
                            </span>
                          )}
                        </div>
                        <span className={`${styles.itemIndividualRole} ${styles.itemIndividualRoleBlue}`}>{seller.role}</span>
                      </div>
                      <span className={`${styles.itemIndividualBadge} ${
                        seller.chatCount > 0 ? styles.itemIndividualBadgeGreen : styles.itemIndividualBadgeGray
                      }`}>
                        {seller.chatCount}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </div>
            )}
          </div>
        )}
      </SelectContent>
    </Select>
  );
};
