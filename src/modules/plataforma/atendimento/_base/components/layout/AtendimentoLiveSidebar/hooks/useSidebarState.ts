/**
 * Hook privado para gerenciar estado local da sidebar
 */
import { useState } from 'react';

export type FilterType = 'todas' | 'fila' | 'ativas' | 'crm' | 'pos';

export const useSidebarState = () => {
  const [filter, setFilter] = useState<FilterType>('todas');
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [selectedInstance, setSelectedInstance] = useState<string>('all');
  const [adminAccordionOpen, setAdminAccordionOpen] = useState(false);
  const [vendedoresAccordionOpen, setVendedoresAccordionOpen] = useState(false);

  return {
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
  };
};

