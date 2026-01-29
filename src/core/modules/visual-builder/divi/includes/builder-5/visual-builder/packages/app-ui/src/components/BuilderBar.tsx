import React, { useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { Icon, IconName } from '../../../icon-library/src/Icon';
import '../../../assets/src/css/divi-fidelity.css';

interface BuilderBarProps {
    onToggleLayers?: () => void;
    onToggleInspector?: () => void;
    // onToggleLibrary removed - using store
    onToggleSettings?: () => void;
    onToggleWireframe?: () => void;
    onToggleHelp?: () => void;
    // onAddModule removed - using store
}

const BuilderBarButton: React.FC<{
    name: string;
    icon: IconName;
    tooltip: string;
    active?: boolean;
    onClick?: () => void;
}> = ({ name, icon, tooltip, active, onClick }) => {
    const [isHovered, setIsHovered] = useState(false);
    
    // Determine icon color based on state (Divi 5 logic)
    const getIconColor = () => {
        if (name === 'load-layout') {
            return active ? '#326BFF' : '#ffffff'; // Add button has special blue active state
        }
        if (active) return '#326BFF';
        if (isHovered) return '#273039';
        return '#A2B0C1';
    };

    const getButtonClass = (name: string, active?: boolean) => {
        // Map internal names to exact reference class names found in audit
        const classMap: Record<string, string> = {
            'load-layout': 'divi-load-layout',
            'layers': 'divi-layers',
            'inspector': 'divi-inspector',
            'global-variable': 'divi-manage-global-variable',
            'wireframe': 'divi-wireframe-view',
            'hover-action': 'divi-interaction-action-on-hover',
            'parent-hover-action': 'divi-interaction-parent-action-on-hover',
            'xray': 'divi-interaction-x-ray',
            'settings': 'divi-builder-settings',
            'help': 'divi-help'
        };
        
        const baseClass = classMap[name] || name;
        return `et-vb-builder-bar-button et-vb-builder-bar-button--${baseClass} ${active ? 'et-vb-builder-bar-button--active' : ''}`;
    };

    return (
        <div className="et-vb-builder-bar-button-wrapper">
            <button 
                className={getButtonClass(name, active)}
                type="button"
                data-tooltip-id={`et-vb-builder-bar-tooltip-${name}`}
                aria-label={tooltip}
                onClick={onClick}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                <Icon 
                    name={icon} 
                    className={`et-vb-icon--${icon}`} 
                    width={28} 
                    height={28} 
                    color={getIconColor()} 
                />
            </button>
        </div>
    );
};

const Separator: React.FC = () => (
    <div className="et-vb-builder-bar-separator"></div>
);

export const BuilderBar: React.FC<BuilderBarProps> = ({
    onToggleLayers,
    onToggleSettings,
    onToggleWireframe,
    onToggleInspector,
    onToggleHelp
}) => {
    const openModal = useDiviStore((state) => state.openModal);
    const isWireframe = useDiviStore((state) => state.settings.showWireframe);
    const isXRayMode = useDiviStore((state) => state.settings.isXRayMode);
    const hoverMode = useDiviStore((state) => state.settings.hoverMode);
    
    const setXRayMode = useDiviStore((state) => state.setXRayMode);
    const setHoverMode = useDiviStore((state) => state.setHoverMode);

    return (
        <div className="et-vb-builder-bar-wrap" style={{ top: '48px' }}>
            
            {/* 1. Add Layout */}
            <BuilderBarButton 
                name="load-layout" 
                icon="add" 
                tooltip="Load From Library" 
                onClick={() => openModal('library')} 
            />

            {/* 2. Layers */}
            <BuilderBarButton 
                name="layers" 
                icon="layers-enhancement" 
                tooltip="Layers" 
                onClick={onToggleLayers} 
            />

            {/* 3. Inspector */}
             <BuilderBarButton 
                name="inspector" 
                icon="inspector" 
                tooltip="Inspector" 
                onClick={onToggleInspector}
            />

            {/* 4. Global Variable Manager */}
            <BuilderBarButton 
                name="global-variable" 
                icon="global-variable" 
                tooltip="Global Variables" 
                onClick={() => console.log('Global Variables')}
            />

            {/* 5. Wireframe View (Separator After) */}
            <BuilderBarButton 
                name="wireframe" 
                icon="wireframe-enhancement" 
                tooltip="Wireframe View" 
                active={isWireframe}
                onClick={onToggleWireframe} 
            />
            <Separator />

            {/* 6. Action Icons On Hover */}
            <BuilderBarButton 
                name="hover-action" 
                icon="hover-actions-enhancement" 
                tooltip="Action Icons On Hover" 
                active={hoverMode === 'active'}
                onClick={() => setHoverMode(hoverMode === 'active' ? 'none' : 'active')}
            />

            {/* 7. Parent Action Icons On Hover */}
            <BuilderBarButton 
                name="parent-hover-action" 
                icon="parent-hover-actions-enhancement" 
                tooltip="Parent Action Icons On Hover" 
                active={hoverMode === 'parent'}
                onClick={() => setHoverMode(hoverMode === 'parent' ? 'none' : 'parent')}
            />

            {/* 8. X-Ray (Separator After) */}
            <BuilderBarButton 
                name="xray" 
                icon="xray-enhancement" 
                tooltip="X-Ray" 
                active={isXRayMode}
                onClick={() => setXRayMode(!isXRayMode)}
            />
            <Separator />

            {/* 9. Builder Settings */}
            <BuilderBarButton 
                name="settings" 
                icon="tools-enhancement" 
                tooltip="Builder Settings" 
                onClick={onToggleSettings}
            />

            {/* 10. Help */}
            <BuilderBarButton 
                name="help" 
                icon="question-enhancement" 
                tooltip="Help" 
                onClick={onToggleHelp}
            />

        </div>
    );
};
