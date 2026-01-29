import React, { useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { DiviIcon } from '../../../ui-library/src/DiviIcon';

import { generateShortcode } from '../../../support/src/shortcode-converter';

interface DiviPageBarProps {
    viewMode: 'desktop' | 'tablet' | 'phone';
    setViewMode: (mode: 'desktop' | 'tablet' | 'phone') => void;
    zoomLevel: number;
    setZoomLevel: (zoom: number) => void;
    onToggleLeftSidebar?: () => void;
    onToggleRightSidebar?: () => void;
    onOpenModal?: (modal: string) => void;
    isSettingsOpen?: boolean;
}

export const DiviPageBar: React.FC<DiviPageBarProps> = ({ 
    viewMode, 
    setViewMode, 
    zoomLevel,
    onToggleLeftSidebar,
    onToggleRightSidebar,
    onOpenModal,
    isSettingsOpen // New prop
}) => {
    // State for UI interactivity
    const [isDarkMode, setIsDarkMode] = useState(true);

    const handleSettingsClick = () => {
        onToggleRightSidebar?.();
    };

    const handleDarkModeToggle = () => {
        setIsDarkMode(!isDarkMode);
        // In a real app, this would toggle a global theme class or context
    };

    const handleSave = () => {
        import('../../../data-store/src/document-store').then(({ useDiviStore }) => {
            const store = useDiviStore.getState();
            const rootIds = store.rootIds;
            const elements = store.elements;
            
            const shortcode = generateShortcode(rootIds, elements);
            
            console.log('--- GENERATED SHORTCODE ---');
            console.log(shortcode);
            console.log('---------------------------');
            alert('Document Saved! Check console for Shortcode output.\n\n' + shortcode.substring(0, 200) + '...');
        });
    };

    return (
        <div className="et-vb-page-bar" style={{ top: '0px' }}>
            
            {/* 1. Page Settings Group */}
            <div className="et-vb-page-bar-settings">
                <button 
                    className={`et-vb-page-bar-button et-vb-page-bar-button--page-settings ${isSettingsOpen ? 'et-vb-page-bar-button--active' : ''}`} 
                    type="button" 
                    data-tooltip-id="et-vb-page-bar-tooltip-page-settings"
                    aria-label="Page Settings"
                    onClick={handleSettingsClick}
                >
                    <div className="et-vb-icon et-vb-icon--divi-settings-enhancement" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                         <DiviIcon name="settings-enhancement" width={28} height={28} color="white" />
                    </div>
                </button>
                <h1 className="et-vb-page-bar-title" contentEditable={true} spellCheck={false} suppressContentEditableWarning={true}>Home</h1>
            </div>

            {/* 2. Responsive Controls Group */}
            <div className="et-vb-page-bar-responsive-controls">
                
                {/* View Buttons Wrapper */}
                <div className="et-vb-page-bar-responsive-buttons-wrapper">
                    <button className="et-vb-page-bar-responsive-button et-vb-page-bar-responsive-button--more" type="button" data-tooltip-id="et-vb-page-bar-tooltip-more">
                        <div className="et-vb-icon et-vb-icon--divi-more" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                             <DiviIcon name="more" width={28} height={28} color="var(--medium-gray--inverse)" />
                        </div>
                    </button>
                    
                    <button 
                        className={`et-vb-page-bar-responsive-button et-vb-page-bar-responsive-button--desktop ${viewMode === 'desktop' ? 'et-vb-page-bar-responsive-button--active' : ''}`} 
                        type="button" 
                        data-tooltip-id="et-vb-page-bar-tooltip-desktop"
                        onClick={() => setViewMode('desktop')}
                    >
                        <div className="et-vb-icon et-vb-icon--divi-desktop" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                             <DiviIcon name="desktop-responsive" width={28} height={28} color={viewMode === 'desktop' ? '#ffffff' : 'var(--medium-gray--inverse)'} />
                        </div>
                    </button>

                    <button 
                        className={`et-vb-page-bar-responsive-button et-vb-page-bar-responsive-button--tablet ${viewMode === 'tablet' ? 'et-vb-page-bar-responsive-button--active' : ''}`} 
                        type="button" 
                        data-tooltip-id="et-vb-page-bar-tooltip-tablet"
                        onClick={() => setViewMode('tablet')}
                    >
                        <div className="et-vb-icon et-vb-icon--divi-tablet" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                             <DiviIcon name="tablet-responsive" width={28} height={28} color={viewMode === 'tablet' ? '#ffffff' : 'var(--medium-gray--inverse)'} />
                        </div>
                    </button>

                    <button 
                        className={`et-vb-page-bar-responsive-button et-vb-page-bar-responsive-button--phone ${viewMode === 'phone' ? 'et-vb-page-bar-responsive-button--active' : ''}`} 
                        type="button" 
                        data-tooltip-id="et-vb-page-bar-tooltip-phone"
                        onClick={() => setViewMode('phone')}
                    >
                        <div className="et-vb-icon et-vb-icon--divi-phone" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                             <DiviIcon name="phone-responsive" width={28} height={28} color={viewMode === 'phone' ? '#ffffff' : 'var(--medium-gray--inverse)'} />
                        </div>
                    </button>
                </div>

                {/* Width Input */}
                <div className="et-vb-page-bar-responsive-select-wrapper et-vb-page-bar-responsive-select-wrapper--width">
                    <div className="et-vb-field-input-text-wrap" style={{ backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <div className="et-vb-page-bar-responsive-select-icon">
                            <div className="et-vb-icon et-vb-icon--divi-responsive-width" style={{ width: '20px', minWidth: '20px', height: '20px' }}>
                                 <DiviIcon name="responsive-width" width={20} height={20} color="#fff" />
                            </div>
                        </div>
                        <input 
                            type="text" 
                            id="et-vb-field-input-text-et-vb-page-bar-responsive-select--width"
                            value={viewMode === 'desktop' ? '1272px' : viewMode === 'tablet' ? '768px' : '479px'}
                            className="et-vb-field-input et-vb-field-input-text"
                            disabled
                            style={{ 
                                backgroundColor: 'transparent', 
                                color: '#fff', 
                                border: 'none', 
                                padding: '6px 0 6px 0', 
                                height: 'auto',
                                fontFamily: 'Inter, sans-serif',
                                fontSize: '12px'
                            }}
                        />
                    </div>
                </div>

                {/* Zoom Input */}
                <div className="et-vb-page-bar-responsive-select-wrapper et-vb-page-bar-responsive-select-wrapper--zoom">
                    <div className="et-vb-field-input-text-wrap" style={{ backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <div className="et-vb-page-bar-responsive-select-icon">
                            <div className="et-vb-icon et-vb-icon--divi-search-enhancement" style={{ width: '20px', minWidth: '20px', height: '20px' }}>
                                 <DiviIcon name="search-enhancement" width={20} height={20} color="#fff" />
                            </div>
                        </div>
                        <input 
                            type="text" 
                            id="et-vb-field-input-text-et-vb-page-bar-responsive-select--zoom" 
                            value={`${zoomLevel}%`}
                            className="et-vb-field-input et-vb-field-input-text"
                            readOnly
                            style={{ 
                                backgroundColor: 'transparent', 
                                color: '#fff', 
                                border: 'none', 
                                padding: '6px 0 6px 0', 
                                height: 'auto',
                                fontFamily: 'Inter, sans-serif',
                                fontSize: '12px'
                            }}
                        />
                    </div>
                </div>

            </div>

             {/* 3. Tools Group */}
            <div className="et-vb-page-bar-tools">
                <div className="et-vb-page-bar-tools-action-buttons">
                    
                    {/* Theme Toggle (Sun/Moon) */}
                    {/* Theme Toggle (Sun/Moon) - Refactored to match Reference .et-core-control-toggle */}
                    <div 
                        className={`et-core-control-toggle et-core-control-toggle--icon ${isDarkMode ? 'et-core-control-toggle--on' : 'et-core-control-toggle--off'}`}
                        onClick={handleDarkModeToggle}
                        role="button"
                        aria-label="Toggle Theme"
                        style={{ marginRight: '10px', width: '30px', height: '18px', position: 'relative', display: 'flex', alignItems: 'center' }}
                    >
                        <div className="et-core-control-toggle-handle" style={{ 
                            width: '14px', 
                            height: '14px', 
                            borderRadius: '50%', 
                            backgroundColor: '#fff', 
                            position: 'absolute', 
                            left: isDarkMode ? '14px' : '2px', 
                            transition: 'left 0.3s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                             {/* Icon inside handle if needed, or just handle */}
                        </div>
                        <div className="et-vb-icon" style={{ 
                            position: 'absolute', 
                            left: isDarkMode ? '-24px' : '34px', 
                            opacity: 1, 
                            pointerEvents: 'none',
                            transition: 'all 0.3s ease'
                         }}>
                            {isDarkMode ? (
                                <DiviIcon name="moon" width={16} height={16} color="#fff" />
                            ) : (
                                <DiviIcon name="sun" width={16} height={16} color="#fff" />
                            )}
                        </div>
                    </div>

                    <div className="et-vb-page-bar-separator"></div>

                    <button className="et-vb-page-bar-button et-vb-page-bar-button--undo" type="button" data-tooltip-id="et-vb-page-bar-tooltip-undo">
                        <div className="et-vb-icon et-vb-icon--divi-modal-undo-enhancement" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                            <DiviIcon name="modal-undo-enhancement" width={28} height={28} color="white" />
                        </div>
                    </button>

                    <button className="et-vb-page-bar-button et-vb-page-bar-button--redo" type="button" data-tooltip-id="et-vb-page-bar-tooltip-redo" style={{ opacity: 0.4 }}>
                        <div className="et-vb-icon et-vb-icon--divi-modal-redo-enhancement" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                            <DiviIcon name="modal-redo-enhancement" width={28} height={28} color="white" />
                        </div>
                    </button>

                    <button className="et-vb-page-bar-button et-vb-page-bar-button--history" type="button" data-tooltip-id="et-vb-page-bar-tooltip-history" onClick={() => onOpenModal?.('history')}>
                        <div className="et-vb-icon et-vb-icon--divi-clock-enhancement" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                            <DiviIcon name="clock-enhancement" width={28} height={28} color="white" />
                        </div>
                    </button>

                    <button className="et-vb-page-bar-button et-vb-page-bar-button--portability" type="button" data-tooltip-id="et-vb-page-bar-tooltip-portability" onClick={() => onOpenModal?.('portability')}>
                        <div className="et-vb-icon et-vb-icon--divi-portability-enhancement" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                            <DiviIcon name="portability-enhancement" width={28} height={28} color="white" />
                        </div>
                    </button>

                    <button className="et-vb-page-bar-button et-vb-page-bar-button--clear-layout" type="button" data-tooltip-id="et-vb-page-bar-tooltip-clear-layout">
                        <div className="et-vb-icon et-vb-icon--divi-delete" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                            <DiviIcon name="delete" width={28} height={28} color="white" />
                        </div>
                    </button>

                    <button className="et-vb-page-bar-button et-vb-page-bar-button--add-to-library" type="button" data-tooltip-id="et-vb-page-bar-tooltip-add-to-library">
                        <div className="et-vb-icon et-vb-icon--divi-save-enhancement" style={{ width: '28px', minWidth: '28px', height: '28px' }}>
                            <DiviIcon name="save-enhancement" width={28} height={28} color="white" />
                        </div>
                    </button>
                    
                    {/* Separator before exit */}
                    <div className="et-vb-page-bar-separator"></div>

                    {/* Exit and Save */}
                </div>

                <div className="et-vb-page-bar-right-side-save-button">
                    <div className="et-vb-page-bar-exit-button-wrapper">
                        <div className="et-vb-page-bar-exit-button">
                            <a 
                                href="#" 
                                className="et-vb-page-bar-save-button et-vb-page-bar-save-button--exit"
                                style={{ textDecoration: 'none' }}
                            >
                                Exit
                            </a>
                            <div className="et-vb-page-bar-exit-button--dropdown-menu" role="button" aria-label="Exit Dropdown">
                                <div className="et-vb-icon et-vb-icon--divi-caret-down" style={{ width: '18px', minWidth: '18px', height: '18px' }}>
                                    <DiviIcon name="caret-down" width={18} height={18} />
                                </div>
                            </div>
                        </div>
                    </div>
                    <button className="et-vb-page-bar-save-button" type="button" onClick={handleSave}>Save</button>
                </div>
            </div>

        </div>
    );
};
