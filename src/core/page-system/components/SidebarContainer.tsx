import React from 'react';
import { Sidebar } from './Sidebar';
import { useSidebar } from '../hooks/useSidebar';
import type { SidebarProps } from '../types';

export interface SidebarContainerProps extends Omit<SidebarProps, 'isOpen' | 'onClose'> {
  /** Render function for the trigger element */
  trigger: (props: { open: () => void; isOpen: boolean }) => React.ReactNode;
  /** Children content for the sidebar */
  children: React.ReactNode;
}

/**
 * SidebarContainer - Combina um trigger com um sidebar gerenciado internamente
 * O trigger é renderizado usando uma função que recebe as funções de controle
 */
export const SidebarContainer: React.FC<SidebarContainerProps> = ({
  trigger,
  children,
  ...sidebarProps
}) => {
  const { isOpen, open, close } = useSidebar();

  return (
    <>
      {trigger({ open, isOpen })}
      <Sidebar
        isOpen={isOpen}
        onClose={close}
        {...sidebarProps}
      >
        {children}
      </Sidebar>
    </>
  );
};

/**
 * SimpleSidebar - Versão simplificada do sidebar para controle externo
 * Usa props 'open' e 'onOpenChange' em vez de gerenciar estado internamente
 */
export interface SimpleSidebarProps extends Omit<SidebarProps, 'isOpen' | 'onClose'> {
  /** Se o sidebar está aberto (controlado externamente) */
  open: boolean;
  /** Callback quando o estado de abertura muda */
  onOpenChange: (open: boolean) => void;
  /** Children content para o sidebar */
  children: React.ReactNode;
}

export const SimpleSidebar: React.FC<SimpleSidebarProps> = ({
  open,
  onOpenChange,
  children,
  ...sidebarProps
}) => {
  return (
    <Sidebar
      isOpen={open}
      onClose={() => onOpenChange(false)}
      {...sidebarProps}
    >
      {children}
    </Sidebar>
  );
};

