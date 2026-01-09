import React, { useEffect, useRef, useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { RightClickOption } from '../../../data-store/types/divi-types';
import { Icon } from '../../../icon-library/src/Icon';
import '../../../assets/src/imported/right-click-options.css';

interface RightClickOptionsProps {}

const MenuItem: React.FC<{ option: RightClickOption }> = ({ option }) => {
    const store = useDiviStore.getState();
    const handleMouseEnter = () => {
        // Handle submenu visibility (simplified)
    };

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (option.disabled) return;
        if (option.onClick) {
            option.onClick();
            store.closeContextMenu();
        }
    };

    if (option.type === 'separator') {
        return <div className="et-vb-right-click-option-separator" />;
    }

    return (
        <div className={`et-vb-right-click-option-wrap ${option.children ? 'et-vb-right-click-option-wrap--has-children' : ''} ${option.disabled ? 'et-vb-right-click-option-wrap--disabled' : ''}`}>
            <button 
                className="et-vb-right-click-option" 
                onClick={handleClick}
                onMouseEnter={handleMouseEnter}
            >
                {option.label}
                {option.shortcut && (
                    <span className="et-vb-right-click-option-shortcut">
                        {option.shortcut.join('')}
                    </span>
                )}
            </button>
            {/* Recursive Children rendering would go here for full fidelity */}
        </div>
    );
};

export const RightClickOptions: React.FC<RightClickOptionsProps> = () => {
    const { isOpen, position, options } = useDiviStore((state) => state.rightClickOptions);
    const closeContextMenu = useDiviStore((state) => state.closeContextMenu);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close on clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                closeContextMenu();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, closeContextMenu]);

    if (!isOpen) return null;

    // Adjust position to keep in viewport (basic)
    const style: React.CSSProperties = {
        top: position.y,
        left: position.x,
        position: 'fixed',
        zIndex: 100500, // Authentic z-index
    };

    return (
        <>
            <div className="et-vb-right-click-overlay" onClick={closeContextMenu} />
            <div 
                ref={menuRef} 
                className="et-vb-right-click-options et-vb-right-click-options--bottom et-vb-right-click-options-children-direction--right"
                style={style}
                onContextMenu={(e) => e.preventDefault()}
            >
                {options.map((option, index) => (
                    <MenuItem key={`${option.name}-${index}`} option={option} />
                ))}
            </div>
        </>
    );
};
