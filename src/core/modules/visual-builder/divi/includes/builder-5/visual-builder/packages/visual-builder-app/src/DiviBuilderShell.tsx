import React, { useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { PreviewFrame } from '../../module-library/src/components/preview/PreviewFrame';
import { DiviModuleCanvas } from './DiviModuleCanvas';
import { Sidebar } from '../../app-ui/src/components/Sidebar'; // Importing authentic Sidebar
import { DiviBuilderBar } from './components/DiviBuilderBar'; // Renamed
import { DiviPageBar } from './components/DiviPageBar';
import { DiviBottomBar } from './components/DiviBottomBar'; // Added
import './styles/visual-builder.css'; // Added
import { DiviSettingsPanel } from './components/DiviSettingsPanel';
import { useDiviStore, useSelectedElement } from '../../data-store/src/document-store';

// Hydration: Import Extracted Divi 5 Assets

import './styles/builder-controls.css';

interface DiviBuilderShellProps {
    // editor prop removed - now using internal store
}

/**
 * DiviBuilderShell
 * Mirroring the exact DOM structure of Divi 5
 */
export const DiviBuilderShell: React.FC<DiviBuilderShellProps> = () => {
    // Hydrate state from real Divi 5 data (mocked for now)
    const preferences = { viewMode: 'desktop' };
    const [viewMode, setViewMode] = useState<'desktop' | 'tablet' | 'phone'>(preferences.viewMode as 'desktop' | 'tablet' | 'phone');
    const [isWireframe, setIsWireframe] = useState(false);
    const [zoomLevel, setZoomLevel] = useState(100);
    
    // UI State
    const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
    const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true); // Default open to match reference behavior
    const [activeModal, setActiveModal] = useState<string | null>(null);

    const selectedElement = useSelectedElement();

    const toggleLeftSidebar = () => setIsLeftSidebarOpen(!isLeftSidebarOpen);
    const toggleRightSidebar = () => setIsRightSidebarOpen(!isRightSidebarOpen);

    return (
        // Simulating the BODY element with its classes
        <div className="divi-editor-shell wp-singular page-template page-template-page-template-blank page page-id-5 logged-in admin-bar wp-theme-Divi et-db et-fb et-vb-root-ancestor">
            
            {/* --- UI LAYER (Siblings to Content) --- */}

            {/* 1. Header (Page Bar) */}
            <DiviPageBar 
                viewMode={viewMode} 
                setViewMode={setViewMode}
                zoomLevel={zoomLevel}
                setZoomLevel={setZoomLevel}
                onToggleLeftSidebar={toggleLeftSidebar}
                onToggleRightSidebar={toggleRightSidebar}
                onOpenModal={setActiveModal}
                isSettingsOpen={isRightSidebarOpen}
            />

            {/* 2. Builder Sidebar (The "Thin" Bar) */}
            <DiviBuilderBar 
                onAddModule={() => setActiveModal('add-module')}
                onToggleLayers={toggleLeftSidebar}
                onToggleLibrary={() => setActiveModal('library')}
                onToggleSettings={toggleRightSidebar}
                isWireframe={isWireframe}
                onToggleWireframe={() => setIsWireframe(!isWireframe)}
            />

            {/* NEW: Bottom Bar (Breadcrumbs) */}
            <DiviBottomBar />

            {/* 3. Functional Panels (Layers, Settings) - Floating/Fixed */}
            
            {/* Left Panel (e.g., Layers) */}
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
                    <div className="divi-body">Structure view coming soon...</div>
                 </div>
            </Sidebar>

            {/* Right Panel (Settings) */}
            <Sidebar side="right" isOpen={isRightSidebarOpen} width={320} title="Settings">
                 <DiviSettingsPanel />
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

            {/* --- CONTENT LAYER (Deeply Nested) --- */}
            <div id="page-container" className="et-vb-root-ancestor et-vb-iframe-ancestor">
                <div id="et-main-area" className="et-vb-root-ancestor et-vb-iframe-ancestor">
                    <div id="main-content" className="et-vb-root-ancestor et-vb-iframe-ancestor">
                        {/* Article/Post Layout Simulation */}
                        <article id="post-5" className="post-5 page type-page status-publish hentry">
                            <div className="entry-content">
                                <div id="et-boc" className="et-boc">
                                    <div className="et-l et-l--post">
                                        <div className="et_builder_inner_content et_pb_gutters3">
                                            
                                            {/* The App Container */}
                                            <div id="et-fb-app" className="et-vb-root-ancestor et-vb-iframe-ancestor" style={{ height: '100%' }}>
                                                
                                                {/* The Frame Wrapper (Where the Iframe lives in reference) */}
                                                <div id="et-vb-app-frame-wrapper" style={{ height: '100%' }}>
                                                     
                                                     {/* Canvas Area - Simulated Iframe Content */}
                                                     <div className="divi-canvas-area" style={{ 
                                                         backgroundColor: viewMode === 'desktop' ? '#2e3642' : '#2e3642',
                                                         minHeight: '100vh',
                                                         paddingLeft: '44px', /* Compensate for fixed sidebar visually lying over */
                                                         paddingTop: '48px', /* Compensate for fixed header */
                                                         boxSizing: 'border-box'
                                                     }}> 
                                                        <div id="et-fb-preview-frame-container" style={{ 
                                                            width: viewMode === 'desktop' ? '100%' : viewMode === 'tablet' ? '768px' : '479px',
                                                            maxWidth: '100%',
                                                            height: '100%',
                                                            backgroundColor: '#fff',
                                                            boxShadow: '0 0 50px rgba(0,0,0,0.3)',
                                                            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                                            transformOrigin: 'top center',
                                                            margin: '0 auto',
                                                            overflow: 'hidden', // PreviewFrame handles overflow
                                                            position: 'relative'
                                                        }}>
                                                            <PreviewFrame 
                                                                title="Divi Visual Builder Preview"
                                                                stylesheets={[
                                                                    // We would inject real stylesheets here.
                                                                    // For now, minimal styles are injected by PreviewFrame itself.
                                                                ]}
                                                            >
                                                                <DndProvider backend={HTML5Backend}>
                                                                    <DiviModuleCanvas viewMode={viewMode} isWireframe={isWireframe} zoomLevel={zoomLevel} />
                                                                </DndProvider>
                                                            </PreviewFrame>
                                                        </div>
                                                    </div>

                                                </div> {/* End #et-vb-app-frame-wrapper */}

                                            </div> {/* End #et-fb-app */}

                                        </div>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </div> {/* End #main-content */}
                </div> {/* End #et-main-area */}
            </div> {/* End #page-container */}
            
            {/* Modals Container (Top Level) */}
            {activeModal && (
                <div className="et-vb-top-window-portal" style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }} onClick={() => setActiveModal(null)}>
                     <div className="et-vb-modal-panel et-vb-modal-panel--active" style={{ width: '600px', height: '400px', background: 'white', borderRadius: '8px', padding: '20px' }} onClick={e => e.stopPropagation()}>
                        <h3>{activeModal === 'add-module' ? 'Insert Module' : 'Library'}</h3>
                        <p>Modal Content for {activeModal}</p>
                        <button onClick={() => setActiveModal(null)}>Close</button>
                     </div>
                </div>
            )}
        </div>
    );
};
