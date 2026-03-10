import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Standard State Management for Module Pages
 *
 * Provides unified state handling for all module pages
 * Manages: activeSection, viewMode, sidebar collapse, modals
 *
 * Usage:
 * const {
 *   activeSection,
 *   setActiveSection,
 *   viewMode,
 *   setViewMode,
 *   isCollapsed,
 *   setIsCollapsed,
 * } = useModulePageState('produtos');
 */

export interface ModulePageState {
  activeSection: string;
  setActiveSection: (section: string) => void;
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isModalOpen: Record<string, boolean>;
  openModal: (modalId: string) => void;
  closeModal: (modalId: string) => void;
  toggleModal: (modalId: string) => void;
}

export function useModulePageState(defaultSection: string = 'overview'): ModulePageState {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState(defaultSection);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState<Record<string, boolean>>({});

  // Sync active section with URL path
  useEffect(() => {
    const path = location.pathname;
    const pathParts = path.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1];

    if (lastPart && lastPart !== 'madereira' && lastPart !== 'catalogo') {
      setActiveSection(lastPart);
    }
  }, [location.pathname]);

  const openModal = (modalId: string) => {
    setIsModalOpen((prev) => ({ ...prev, [modalId]: true }));
  };

  const closeModal = (modalId: string) => {
    setIsModalOpen((prev) => ({ ...prev, [modalId]: false }));
  };

  const toggleModal = (modalId: string) => {
    setIsModalOpen((prev) => ({ ...prev, [modalId]: !prev[modalId] }));
  };

  return {
    activeSection,
    setActiveSection,
    viewMode,
    setViewMode,
    isCollapsed,
    setIsCollapsed,
    isModalOpen,
    openModal,
    closeModal,
    toggleModal,
  };
}
