import React, { useEffect, useState } from 'react';
import { ModuleCanvas } from '../../../module-library/src/ModuleCanvas';
import { Sidebar } from '../../../app-ui/src/components/Sidebar';
import { BuilderBar } from '../../../app-ui/src/components/BuilderBar';
import { PageBar } from '../../../app-ui/src/components/PageBar';
import { SettingsPanel } from '../../../app-ui/src/components/SettingsPanel';
import { ModalManager } from '../../../app-ui/src/components/ModalManager';
import { RightClickOptions } from '../../../app-ui/src/components/RightClickOptions';
import { LayersPanel } from '../../../app-ui/src/components/LayersPanel'; 
import { BottomBar } from '../../../app-ui/src/components/BottomBar'; // Imported
import { useDiviStore, useSelectedElement } from '../../../data-store/src/document-store';
import { persistenceStore } from '../../../data-store/src/persistence-store';

// Hydration: Import Extracted Divi 5 Assets
import diviSettings from '../../../assets/src/mock-data/divi-settings.json';
import '../../../assets/src/css/divi-fidelity.css'; // Global Fidelity CSS

interface RootContainerProps {
}

/**
 * RootContainer
 * The main shell of the application, mirroring divi.root.RootContainer
 */
export const RootContainer: React.FC<RootContainerProps> = () => {
    // Global State Selectors
    const elements = useDiviStore((state) => state.elements);
    const viewMode = useDiviStore((state) => state.settings.viewMode);
    const zoomLevel = useDiviStore((state) => state.settings.zoom);
    const isWireframe = useDiviStore((state) => state.settings.showWireframe);
    const isXRayMode = useDiviStore((state) => state.settings.isXRayMode);
    const selectedId = useDiviStore((state) => state.selectedId);

    // Actions
    const setViewMode = useDiviStore((state) => state.setViewMode);
    const setZoomLevel = useDiviStore((state) => state.setZoom);
    const toggleWireframe = useDiviStore((state) => state.toggleWireframe);
    const undo = useDiviStore((state) => state.undo);
    const redo = useDiviStore((state) => state.redo);
    const clearDocument = useDiviStore((state) => state.clearDocument);
    const selectElement = useDiviStore((state) => state.selectElement);
    
    // UI State (Local is fine for strictly UI-only things like Modals/Sidebars for now)
    const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
    const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true); // Default open to match reference behavior

    const selectedElement = useSelectedElement();

    const toggleLeftSidebar = () => setIsLeftSidebarOpen(!isLeftSidebarOpen);
    const toggleRightSidebar = () => setIsRightSidebarOpen(!isRightSidebarOpen);

    // Auto-open right sidebar when an element is selected
    useEffect(() => {
        if (selectedId) {
            setIsRightSidebarOpen(true);
        }
    }, [selectedId]);

    return (
        <div id="et-fb-app" className={`et-fb-app et_fb_builder_body_static et_fb_builder_body_fixed et_fb_builder_body et_fb_builder_body_ready et_fb_builder_body_loading et-vb-app et-vb-app--theme-divi et-vb-app--builder-5 et-vb-app--layout-desktop ${isXRayMode ? 'et-vb-app--is-x-ray' : ''}`}>
            
            {/* 1. Header (Page Bar) */}
            <PageBar 
                viewMode={viewMode} 
                setViewMode={setViewMode}
                zoomLevel={zoomLevel}
                setZoomLevel={setZoomLevel}
                onToggleLeftSidebar={toggleLeftSidebar}
                onToggleRightSidebar={toggleRightSidebar}
                isSettingsOpen={isRightSidebarOpen}
                onUndo={undo}
                onRedo={redo}
                onClear={clearDocument}
                onSave={() => persistenceStore.saveLayout()}
            />

            {/* 2. Builder Sidebar (The "Thin" Bar) */}
            <BuilderBar 
                onToggleLayers={toggleLeftSidebar}
                onToggleSettings={toggleRightSidebar}
                onToggleWireframe={toggleWireframe}
                onToggleInspector={() => console.log('Toggle Inspector')} // Placeholder
                onToggleHelp={() => console.log('Toggle Help')} // Placeholder
            />

            {/* 3. Left Panel (e.g., Layers) */}
            <Sidebar 
                side="left" 
                isOpen={isLeftSidebarOpen} 
                width={280} 
                title="Layers"
                onToggleLayers={toggleLeftSidebar} 
            >
                 <div className="et-vb-sidebar-row-navs">
                     <button className="et-vb-sidebar-row-nav et-vb-sidebar-row-nav--active">
                         Layers
                     </button>
                 </div>
                 <div className="divi-panel-padding">
                    <LayersPanel />
                 </div>
            </Sidebar>

            {/* 4. Right Panel (Settings) */}
            <Sidebar side="right" isOpen={isRightSidebarOpen} width={320} title="Settings">
                 <SettingsPanel />
                 {selectedElement && (
                    <div style={{ padding: '16px', borderTop: '1px solid #e5e7eb' }}>
                        <div className="divi-label">
                            Selected: <strong>{selectedElement.type}</strong>
                        </div>
                        <div className="divi-label" style={{ opacity: 0.7, marginTop: '4px' }}>
                            ID: {selectedElement.id}
                        </div>
                    </div>
                 )}
            </Sidebar>

            {/* 5. Main Content Area (Frame Wrapper) */}
            <div id="et-vb-app-frame-wrapper" className={`et-vb-app-frame-wrapper ${isRightSidebarOpen ? 'et-vb-app-frame-wrapper--with-sidebar' : ''}`}>
                 <div id="et_fb_canvas" className="et_fb_canvas">
                    <div id="et-fb-preview-frame-container" style={{ 
                        width: viewMode === 'desktop' ? '100%' : viewMode === 'tablet' ? '768px' : '479px',
                        maxWidth: '100%',
                        height: '100%',
                        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        transformOrigin: 'top center',
                        margin: '0 auto',
                        position: 'relative'
                    }}>
                        <ModuleCanvas viewMode={viewMode} isWireframe={isWireframe} zoomLevel={zoomLevel} />
                    </div>
                 </div>
            </div>

            {/* 6. Bottom Bar */}
            <BottomBar />

            {/* Portals / Modals */}
            <ModalManager />
            <RightClickOptions />
        </div>
    );
};
