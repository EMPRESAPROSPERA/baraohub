/**
 * ModuleCanvas
 * Canvas component that renders Divi modules using the new module system
 */

import { useState, useEffect } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Icon } from '../../icon-library/src/Icon';
import '../../assets/src/css/divi-fidelity.css';
import { DiviElementRenderer, DiviDocumentRenderer } from './ElementRenderer';
import { useDiviStore } from '../../data-store/src/document-store';

interface ModuleCanvasProps {
  viewMode?: 'desktop' | 'tablet' | 'phone';
  zoomLevel?: number;
  isWireframe?: boolean;
  onElementSelect?: (id: string | null) => void;
}

export const ModuleCanvas: React.FC<ModuleCanvasProps> = ({
  viewMode = 'desktop',
  zoomLevel = 100,
  isWireframe = false,
  onElementSelect
}) => {
  const addElement = useDiviStore((state) => state.addElement);
  const rootIds = useDiviStore((state) => state.rootIds);
  const setViewMode = useDiviStore((state) => state.setViewMode);

  // Sync viewMode with store
  useEffect(() => {
    setViewMode(viewMode);
  }, [viewMode, setViewMode]);

  // Create demo content on mount if empty
  useEffect(() => {
    if (rootIds.length === 0) {
      createDemoContent();
    }
  }, []);

  const createDemoContent = () => {
    const sectionId = addElement('section', null);
    const rowId = addElement('row', sectionId);
    const col1Id = addElement('column', rowId);
    const col2Id = addElement('column', rowId);
    addElement('text', col1Id);
    addElement('button', col1Id);
    addElement('blurb', col2Id);
  };

  const handleAddSection = () => {
    const store = useDiviStore.getState();
    store.setInsertionTarget({ parentId: null, index: rootIds.length });
    store.openModal('insert-section');
  };

  // Scale transform
  const scaleStyle: React.CSSProperties = {
    transform: `scale(${zoomLevel / 100})`,
    transformOrigin: 'top center',
    minHeight: '100%',
  };

  return (
    <div id="et-fb-preview-frame" className="et-fb-preview-frame">
      <div className="et-fb-canvas-content" style={scaleStyle}>
        <DndProvider backend={HTML5Backend}>
            <div id="et_pb_root" className="et_pb_root" style={{ width: '100%' }}>
            {/* Document Content */}
            <DiviDocumentRenderer 
                viewMode={viewMode} 
                isWireframe={isWireframe} 
                onSelect={onElementSelect}
            />
            
            {/* Add Section Button (Always visible at bottom to simulate adding new content) */}
            <div className="et-vb-add-section-bottom-area" style={{ padding: '20px 0 60px 0', display: 'flex', justifyContent: 'center', width: '100%', position: 'relative', zIndex: 10 }}>
                  <button 
                    type="button" 
                    className="et-vb-add-module" 
                    aria-label="Add Section"
                    title="Add New Section"
                    onClick={handleAddSection}
                    style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: '#2e78ed', // Divi Blue
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 4px 10px rgba(46, 120, 237, 0.3)',
                        transition: 'transform 0.2s ease',
                    }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1.0)'}
                  >
                    <div className="et-vb-icon et-vb-icon--divi-add" style={{ width: '20px', height: '20px', color: '#fff' }}>
                       <Icon name="add" color="#ffffff" width={20} height={20} />
                    </div>
                  </button>
            </div>
            </div>
        </DndProvider>
      </div>
    </div>
  );
};
