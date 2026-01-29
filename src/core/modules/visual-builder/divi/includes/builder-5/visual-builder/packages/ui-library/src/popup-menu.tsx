import React from 'react';
import { cn } from '@/core/ui/utils';
// import './styles/popup-menu.css'; // Global styles used instead

export interface DiviPopupMenuItemProps {
  label: string;
  onClick?: () => void;
  selected?: boolean;
  icon?: React.ReactNode;
}

export interface DiviPopupMenuProps {
  items: (DiviPopupMenuItemProps | 'separator')[];
  className?: string;
}

/**
 * DiviPopupMenu - Dropdown menu matching Divi 5
 * 
 * @example
 * ```tsx
 * <DiviPopupMenu items={[
 *   { label: 'Copy Styles', onClick: handleCopy },
 *   { label: 'Paste Styles', onClick: handlePaste },
 *   'separator',
 *   { label: 'Lock Element', onClick: handleLock }
 * ]} />
 * ```
 */
export const DiviPopupMenu: React.FC<DiviPopupMenuProps> = ({ 
  items,
  className 
}) => {
  return (
    <div className={cn('et-vb-popup-options', className)}>
      {items.map((item, index) => {
        if (item === 'separator') {
          return <div key={`sep-${index}`} className="et-vb-popup-options-separator" />;
        }

        return (
          <button
            key={index}
            className={cn(
              'et-vb-popup-options-button',
              item.selected && 'et-vb-popup-options-button--selected'
            )}
            onClick={item.onClick}
          >
            {item.icon && <span className="mr-2">{item.icon}</span>}
            {item.label}
          </button>
        );
      })}
    </div>
  );
};

DiviPopupMenu.displayName = 'DiviPopupMenu';
