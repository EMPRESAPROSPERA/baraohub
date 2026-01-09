/**
 * DiviModuleCanvas
 * Canvas component that renders Divi modules using the new module system
 */

import React, { useEffect } from 'react';
import { DiviDocumentRenderer } from '../../module-library/src/ElementRenderer';
import { useDiviStore } from '../../data-store/src/document-store';
import '../../assets/src/css/divi-fidelity.css';

interface DiviModuleCanvasProps {
  viewMode?: 'desktop' | 'tablet' | 'phone';
  zoomLevel?: number;
  isWireframe?: boolean;
  onElementSelect?: (id: string | null) => void;
}

export const DiviModuleCanvas: React.FC<DiviModuleCanvasProps> = ({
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
    // Add a section
    const sectionId = addElement('section', null);
    
    // Add a row
    const rowId = addElement('row', sectionId);
    
    // Add two columns
    const col1Id = addElement('column', rowId);
    const col2Id = addElement('column', rowId);
    
    // Add content to first column
    addElement('text', col1Id);
    addElement('button', col1Id);
    
    // Add content to second column  
    addElement('blurb', col2Id);
  };

  // Handle add section
  const handleAddSection = () => {
    addElement('section', null);
  };

  // Scale transform
  const scaleStyle: React.CSSProperties = {
    transform: `scale(${zoomLevel / 100})`,
    transformOrigin: 'top center',
    minHeight: '100%',
  };

  return (
    <div id="et-fb-preview-frame" className="et-fb-preview-frame" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="et-fb-canvas-content" style={scaleStyle}>
        <div id="et_pb_root" className="et_pb_root" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <DiviDocumentRenderer viewMode={viewMode} isWireframe={isWireframe} />
          
          {/* Add Section Button */}
          {/* Add Section Button */}
          <div className="et-vb-add-section-wrapper" style={{ padding: '40px', textAlign: 'center', display: 'flex', justifyContent: 'center' }}>
            <button
              onClick={handleAddSection}
              title="Add New Section"
              type="button"
              className="et-vb-button-add-section"
              style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: '#326BFF', // Divi Blue
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(50, 107, 255, 0.3)',
                  transition: 'transform 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 4V16M4 10H16" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiviModuleCanvas;
