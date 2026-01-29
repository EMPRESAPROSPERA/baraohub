import React, { useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { Icon, IconName } from '../../../icon-library/src/Icon';
import '../../../assets/src/css/divi-fidelity.css';

interface PageBarProps {
    viewMode: 'desktop' | 'tablet' | 'phone';
    setViewMode: (mode: 'desktop' | 'tablet' | 'phone') => void;
    zoomLevel: number;
    setZoomLevel: (zoom: number) => void;
    onToggleLeftSidebar?: () => void;
    onToggleRightSidebar?: () => void;
    // onOpenModal removed - using store
    isSettingsOpen?: boolean;
    onUndo?: () => void;
    onRedo?: () => void;
    onClear?: () => void;
    onSave?: () => void;
    onExit?: () => void;
}

// --- Helper Components ---

const PageBarButton: React.FC<{
    name: string;
    icon: IconName;
    active?: boolean;
    label?: string;
    onClick?: () => void;
    style?: React.CSSProperties;
    width?: number;
}> = ({ name, icon, active, label, onClick, style, width = 28 }) => {
    // Audit confirms PageBar does NOT use divi- prefix for most buttons, but responsive buttons do use strict naming.
    // We map simply to ensure we match the reference 'et-vb-page-bar-button--[name]'
    // Reference Examples: 'et-vb-page-bar-button--undo', 'et-vb-page-bar-button--page-settings'
    
    return (
        <button 
            className={`et-vb-page-bar-button et-vb-page-bar-button--${name} ${active ? 'et-vb-page-bar-button--active' : ''}`}
            type="button"
            data-tooltip-id={`et-vb-page-bar-tooltip-${name}`}
            aria-label={label || name}
            onClick={onClick}
            style={style}
        >
            <Icon 
                name={icon} 
                className={`et-vb-icon--divi-${icon}`} 
                width={width} 
                height={width} 
                color="#FFFFFF" 
            />
        </button>
    );
};

const ResponsiveButton: React.FC<{
    name: string;
    icon: IconName;
    active: boolean;
    onClick: () => void;
    label?: string;
    viewBox?: string;
}> = ({ name, icon, active, onClick, label, viewBox }) => {
    const [isHovered, setIsHovered] = useState(false);
    const iconColor = active || isHovered ? '#ffffff' : 'var(--medium-gray--inverse)';

    return (
        <button 
            className={`et-vb-page-bar-responsive-button et-vb-page-bar-responsive-button--${name} ${active ? 'et-vb-page-bar-responsive-button--active' : ''}`}
            type="button" 
            data-tooltip-id={`et-vb-page-bar-tooltip-${name}`}
            onClick={onClick}
            aria-label={label || name}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
             <Icon 
                name={icon} 
                className={`et-vb-icon--divi-${icon}`} 
                width={28} 
                height={28} 
                color={iconColor}
                // viewBox={viewBox} // Removed to fix TS error if not supported by IconProps, or add to IconProps if needed. Assuming Icon handles it or ignore for now.
            />
        </button>
    );
};

const PageBarWidthInput: React.FC<{ viewMode: string }> = ({ viewMode }) => {
    const valueMap: Record<string, string> = {
        desktop: '1272px',
        tablet: '768px',
        phone: '479px'
    };
    const value = valueMap[viewMode] || '';

    return (
         <div className="et-vb-page-bar-responsive-select-wrapper et-vb-page-bar-responsive-select-wrapper--width">
             <div className="et-vb-page-bar-responsive-select-icon">
                 <Icon name="responsive-width" width={14} height={14} color="#ffffff" />
             </div>
            <input 
                type="text" 
                id="et-vb-field-input-text-et-vb-page-bar-responsive-select--width"
                className="et-vb-field-input" 
                value={value}
                readOnly
                style={{
                    backgroundColor: 'transparent',
                    color: '#ffffff',
                    border: '1px solid #354559',
                    borderRadius: '3px',
                    padding: '7px 10px 7px 30px', // Exact padding from reference
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: '12px',
                    height: '28px',
                    lineHeight: 'normal',
                    width: '100%' // Ensure it fills container
                }}
            />
        </div>
    );
};

const PageBarZoomInput: React.FC<{ zoomLevel: number }> = ({ zoomLevel }) => {
    return (
        <div className="et-vb-page-bar-responsive-select-wrapper et-vb-page-bar-responsive-select-wrapper--zoom">
            <div className="et-vb-page-bar-responsive-select-icon">
                 <Icon name="search-enhancement" width={14} height={14} color="#ffffff" />
            </div>
             <input 
                type="text" 
                id="et-vb-field-input-text-et-vb-page-bar-responsive-select--zoom"
                className="et-vb-field-input" 
                value={`${zoomLevel}%`}
                readOnly
                style={{
                    backgroundColor: 'transparent',
                    color: '#ffffff',
                    border: '1px solid #354559',
                    borderRadius: '3px',
                    padding: '7px 10px 7px 30px', // Exact padding from reference
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: '12px',
                    height: '28px',
                    lineHeight: 'normal',
                    width: '100%'
                }}
            />
        </div>
    );
};

// --- Main Components ---

const PageSettingsGroup: React.FC<{ 
    isOpen: boolean, 
    onToggle: () => void, 
    title: string, 
    setTitle: (t: string) => void 
}> = ({ isOpen, onToggle, title, setTitle }) => (
    <div className="et-vb-page-bar-settings">
        <PageBarButton 
            name="page-settings"
            icon="settings-enhancement"
            active={isOpen}
            onClick={onToggle}
            label="Page Settings"
        />
        <h1 
            className="et-vb-page-bar-title" 
            contentEditable={true} 
            spellCheck={false} 
            suppressContentEditableWarning={true}
            onBlur={(e) => setTitle(e.currentTarget.textContent || 'Home')}
        >
            {title}
        </h1>
    </div>
);

const ResponsiveControlsGroup: React.FC<{ 
    viewMode: 'desktop' | 'tablet' | 'phone', 
    setViewMode: (m: 'desktop' | 'tablet' | 'phone') => void,
    zoomLevel: number
}> = ({ viewMode, setViewMode, zoomLevel }) => (
    <div className="et-vb-page-bar-responsive-controls">
        <div className="et-vb-page-bar-responsive-buttons-wrapper">
             <ResponsiveButton 
                name="more"
                icon="more"
                active={false} 
                onClick={() => {}}
                label="More"
                viewBox="-13 -6 30 30"
            />
            <ResponsiveButton 
                name="desktop" 
                icon="desktop-enhancement" 
                active={viewMode === 'desktop'} 
                onClick={() => setViewMode('desktop')} 
            />
            <ResponsiveButton 
                name="tablet" 
                icon="tablet-enhancement" 
                active={viewMode === 'tablet'} 
                onClick={() => setViewMode('tablet')} 
            />
            <ResponsiveButton 
                name="phone" 
                icon="phone-enhancement" 
                active={viewMode === 'phone'} 
                onClick={() => setViewMode('phone')} 
            />
        </div>
        <PageBarWidthInput viewMode={viewMode} />
        <PageBarZoomInput zoomLevel={zoomLevel} />
    </div>
);

const ToolsGroup: React.FC<{
    onUndo?: () => void,
    onRedo?: () => void,
    onClear?: () => void,
    onAddToLibrary?: () => void,
    onSave?: () => void,
    onExit?: () => void
}> = ({ onUndo, onRedo, onClear, onSave, onExit, onAddToLibrary }) => {
    const postStatus = useDiviStore((state) => state.settings.postStatus);
    
    // Color mode toggle simulated
    const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');
    const handleDarkModeToggle = () => setColorMode(prev => prev === 'light' ? 'dark' : 'light');

    return (
        <div className="et-vb-page-bar-tools">
            <div className="et-vb-page-bar-tools-action-buttons">
                {/* Theme Toggle (Sun/Moon) - Refactored to match Reference .et-core-control-toggle */}
                <div 
                    className={`et-core-control-toggle et-core-control-toggle--icon ${colorMode === 'dark' ? 'et-core-control-toggle--on' : 'et-core-control-toggle--off'}`}
                    onClick={handleDarkModeToggle}
                    role="button"
                    aria-label="Toggle Theme"
                    style={{ marginRight: '10px', width: '30px', height: '18px', position: 'relative', display: 'flex', alignItems: 'center', cursor: 'pointer' }}
                >
                    <div className="et-core-control-toggle-handle" style={{ 
                        width: '14px', 
                        height: '14px', 
                        borderRadius: '50%', 
                        backgroundColor: '#fff', 
                        position: 'absolute', 
                        left: colorMode === 'dark' ? '14px' : '2px', 
                        transition: 'left 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                    </div>
                    <div className="et-vb-icon" style={{ 
                        position: 'absolute', 
                        left: colorMode === 'dark' ? '-24px' : '34px', 
                        opacity: 1, 
                        pointerEvents: 'none',
                        transition: 'all 0.3s ease'
                     }}>
                        {colorMode === 'dark' ? (
                            <Icon name="moon" width={16} height={16} color="#fff" />
                        ) : (
                            <Icon name="sun" width={16} height={16} color="#fff" />
                        )}
                    </div>
                </div>

                <div className="et-vb-page-bar-separator"></div>

                <PageBarButton name="undo" icon="modal-undo-enhancement" label="Undo" onClick={onUndo} />
                <PageBarButton name="redo" icon="modal-redo-enhancement" label="Redo" onClick={onRedo} style={{ opacity: 0.4 }} />
                
                <PageBarButton name="history" icon="clock-enhancement" label="History" onClick={() => useDiviStore.getState().openModal('history')} />
                <PageBarButton name="portability" icon="portability-enhancement" label="Export & Import" onClick={() => useDiviStore.getState().openModal('portability')} />
                <PageBarButton name="clear-layout" icon="delete" label="Clear Layout" onClick={onClear} />
                <PageBarButton name="add-to-library" icon="save-enhancement" label="Add to Library" onClick={onAddToLibrary} />

            </div>

            <div className="et-vb-page-bar-right-side-save-button">
                 <div className="et-vb-page-bar-exit-button-wrapper">
                    <div className="et-vb-page-bar-exit-button">
                        <a 
                            onClick={onExit} 
                            href="#" 
                            className="et-vb-page-bar-save-button et-vb-page-bar-save-button--exit"
                        >
                            Exit
                        </a>
                        <div className="et-vb-page-bar-exit-button--dropdown-menu" role="button" aria-label="Exit Dropdown" tabIndex={0}>
                             <div className="et-vb-icon" style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Icon name="caret-down" width={10} height={10} color="#ffffff" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="et-vb-page-bar-save-button-wrapper">
                    {/* Reference Audit: 'Save Draft' button does NOT exist in the reference view on port 8085, only Preview and Save */}
                    
                    <button className="et-vb-page-bar-save-button et-vb-page-bar-save-button--preview" type="button">
                        Preview
                    </button>

                    <button className="et-vb-page-bar-save-button" type="button" onClick={onSave}>
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export const PageBar: React.FC<PageBarProps> = ({ 
    viewMode, 
    setViewMode, 
    zoomLevel,
    setZoomLevel, // Added destructuring
    onToggleLeftSidebar,
    onToggleRightSidebar,
    isSettingsOpen = false,
    onUndo,
    onRedo,
    onClear,
    onSave,
    onExit
}) => {
    const pageTitle = useDiviStore((state) => state.settings.pageTitle);
    const setPageTitle = useDiviStore((state) => state.setPageTitle);

    return (
        <div className="et-vb-page-bar" style={{ top: '0px' }}>
            {/* 1. Page Settings */}
            <PageSettingsGroup 
                isOpen={false} // Managed by ModalManager now
                onToggle={() => useDiviStore.getState().openModal('page-settings')} 
                title={pageTitle} 
                setTitle={setPageTitle} 
            />

            {/* 2. Responsive Controls */}
            <ResponsiveControlsGroup 
                viewMode={viewMode} 
                setViewMode={setViewMode} 
                zoomLevel={zoomLevel} 
            />

            {/* 3. Tools & Save */}
            <ToolsGroup 
                onUndo={onUndo}
                onRedo={onRedo}
                onClear={onClear}
                onAddToLibrary={onSave} // Using onSave for Add to Library temporarily
                onSave={onSave}
                onExit={onExit}
            />
        </div>
    );
};
