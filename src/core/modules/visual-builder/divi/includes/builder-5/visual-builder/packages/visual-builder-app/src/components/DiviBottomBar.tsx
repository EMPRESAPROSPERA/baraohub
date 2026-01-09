import React from 'react';
// import { useSelectedElement } from '../../../data-store/src/document-store'; // Assuming hook exists
import { DiviIcon } from '../../../ui-library/src/DiviIcon';

export const DiviBottomBar: React.FC = () => {
    // const selectedElement = useSelectedElement();

    return (
        <div className="et-vb-bottom-bar" style={{
            position: 'fixed',
            bottom: 0,
            left: 0, 
            right: 0,
            height: '30px',
            backgroundColor: '#2e3642', // Divi dark
            borderTop: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 12px',
            zIndex: 999, // Above canvas, below modals
            color: '#fff',
            fontSize: '12px',
            fontFamily: 'Inter, sans-serif'
        }}>
            {/* Breadcrumbs Area */}
            <div className="et-vb-breadcrumbs" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                 {/* Root Item */}
                <div className="et-vb-breadcrumb-item" style={{ display: 'flex', alignItems: 'center', opacity: 0.7 }}>
                    <div className="et-vb-breadcrumb-icon" style={{ width: '16px', height: '16px', marginRight: '4px' }}>
                        {/* Placeholder Icon */}
                        <svg viewBox="0 0 20 20" fill="currentColor" width="100%" height="100%">
                            <path d="M4 4h12v12H4z" fillOpacity="0.5"/>
                        </svg>
                    </div>
                    <span>Page Layout</span>
                </div>
                
                {/* Separator */}
                <div className="et-vb-breadcrumb-separator" style={{ opacity: 0.3 }}>/</div>

                {/* Current Context (Mocked for now) */}
                 <div className="et-vb-breadcrumb-item" style={{ display: 'flex', alignItems: 'center', fontWeight: 600 }}>
                    <span>Section</span>
                </div>
            </div>

            {/* Right Side Tools */}
            <div className="et-vb-bottom-bar-actions" style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
                 {/* Zoom Indicator */}
                 <div className="et-vb-zoom-indicator" style={{ opacity: 0.7 }}>
                    100%
                 </div>
            </div>
        </div>
    );
};
