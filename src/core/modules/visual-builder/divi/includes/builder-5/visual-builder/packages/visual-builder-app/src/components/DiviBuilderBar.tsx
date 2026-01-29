import React from 'react';
import { Icon } from '../../../icon-library/src/Icon';

interface DiviBuilderBarProps {
    onAddModule?: () => void;
    onToggleLayers?: () => void;
    onToggleLibrary?: () => void;
    onToggleSettings?: () => void;
    isWireframe?: boolean;
    onToggleWireframe?: () => void;
}

export const DiviBuilderBar: React.FC<DiviBuilderBarProps> = ({
    onAddModule,
    onToggleLayers,
    onToggleLibrary,
    onToggleSettings,
    isWireframe,
    onToggleWireframe
}) => {
    // Authentic Structure: No wrappers, direct buttons inside .et-vb-builder-bar-wrap
    return (
        <div className="et-vb-builder-bar-wrap" style={{ top: '48px' }}>
            
            {/* Top Section */}
            {/* Note: app-ui.css doesn't explicitly style .et-vb-builder-bar-top but it's consistent with flex layout usually */}
            <div className="et-vb-builder-bar-top">
                
                {/* Add Module Button */}
                <button 
                    className="et-vb-builder-bar-button et-vb-builder-bar-button--add-module" 
                    type="button" 
                    data-tooltip-id="et-vb-tooltip-add-module"
                    onClick={onAddModule}
                >
                    <Icon name="add" className="et-vb-icon--divi-plus" width={28} height={28} color="inherit" />
                </button>

                <div className="et-vb-builder-bar-separator"></div>

                {/* Load Layout / Library */}
                 <button 
                    className="et-vb-builder-bar-button et-vb-builder-bar-button--divi-load-layout" 
                    type="button" 
                    data-tooltip-id="et-vb-tooltip-load-layout" 
                    onClick={onToggleLibrary}
                >
                    {/* Note: app-ui.css handles fill for load-layout specifically */}
                    <Icon name="library" className="et-vb-icon--divi-library" width={28} height={28} color="inherit" />
                </button>
                
                {/* Save to Library */}
                 <button 
                    className="et-vb-builder-bar-button" 
                    type="button" 
                    data-tooltip-id="et-vb-tooltip-save-to-library"
                >
                     <Icon name="save-enhancement" className="et-vb-icon--divi-save" width={28} height={28} color="inherit" />
                </button>

                <div className="et-vb-builder-bar-separator"></div>

                 {/* Page Settings */}
                 <button 
                    className="et-vb-builder-bar-button" 
                    type="button" 
                    data-tooltip-id="et-vb-tooltip-page-settings"
                    onClick={onToggleSettings}
                 >
                    <Icon name="settings-enhancement" className="et-vb-icon--divi-settings-enhancement" width={28} height={28} color="inherit" />
                </button>
            </div>

            {/* Bottom Section */}
            <div className="et-vb-builder-bar-bottom">
                 <button 
                    className="et-vb-builder-bar-button" 
                    type="button" 
                    data-tooltip-id="et-vb-tooltip-layers" 
                    onClick={onToggleLayers}
                >
                    <Icon name="layers" className="et-vb-icon--divi-layers" width={28} height={28} color="inherit" />
                </button>
            </div>

        </div>
    );
};
