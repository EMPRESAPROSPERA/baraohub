import React from 'react';
import { cn } from '@/core/ui/utils';
import { Icon } from '../../../icon-library/src/Icon'; // Updated import

interface SidebarProps {
    side: 'left' | 'right';
    isOpen: boolean;
    title?: string;
    width?: number;
    children?: React.ReactNode;
    // Removed old sidebar props (onAddModule, etc)
    onAddModule?: () => void;
    onToggleLayers?: () => void;
    onToggleLibrary?: () => void;
    isWireframe?: boolean;
    onToggleWireframe?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    side, 
    isOpen, 
    title,
    width = 300, 
    children,
    onAddModule,
    onToggleLayers,
    onToggleLibrary,
    isWireframe,
    onToggleWireframe
}) => {
    // If left sidebar, we want a narrow icon bar style (mocking reference)
    // If right sidebar (Settings), we keep the panel style.
    
    if (!isOpen) return null;

    return (
        <div 
            className={cn("et-vb-sidebar", `et-vb-sidebar--${side}`)}
            style={{ 
                width: `${width}px`,
                position: 'fixed',
                top: '48px', 
                bottom: 0,
                [side]: 0
            }}
        >
            <div className={cn("et-vb-sidebar-resize-handle", `et-vb-sidebar-resize-handle--${side}`)}>
                <div className="et-vb-sidebar-resize-handle-label"></div>
            </div>

            <div className="et-vb-sidebar-row">
                {title && (
                    <div className="et-vb-sidebar-row-navs">
                        <button className="et-vb-sidebar-row-nav et-vb-sidebar-row-nav--active">
                            {title}
                        </button>
                    </div>
                )}
                
                <div className="et-vb-sidebar-row-content" style={{ height: 'calc(100vh - 48px - 32px)', overflowY: 'auto' }}>
                    {children}
                </div>
            </div>
        </div>
    );
};
