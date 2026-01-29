import React from 'react';
import { useDiviStore } from '../../../../data-store/src/document-store';

const SECTION_TYPES = [
    { type: 'regular', label: 'Regular', color: '#2e78ed', desc: 'Standard section structure' },
    { type: 'specialty', label: 'Specialty', color: '#f74a27', desc: 'Complex column layouts' },
    { type: 'fullwidth', label: 'Fullwidth', color: '#884ae7', desc: 'Full width modules only' },
];

interface InsertSectionModalProps {
    onClose: () => void;
}

export const InsertSectionModal: React.FC<InsertSectionModalProps> = ({ onClose }) => {
    const addElement = useDiviStore((state) => state.addElement);
    const insertionTarget = useDiviStore((state) => state.insertionTarget);

    const handleSelect = (type: string) => {
         if (!insertionTarget) {
            // If no target, assumed root end
            addElement('section', null);
        } else {
            addElement('section', insertionTarget.parentId, insertionTarget.index);
        }
        
        // If type is different from default, update attrs
        // TODO: Implement specialty/fullwidth logic
        onClose();
    };

    return (
        <div className="et-vb-modal-wrapper" style={{ position: 'fixed', inset: 0, zIndex: 100050, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="et-vb-modal-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
            
            <div className="et-vb-modal-content" style={{ 
                background: '#2e3344', 
                width: '500px',
                borderRadius: '8px',
                boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'stretch',
                position: 'relative',
                zIndex: 10,
                color: 'white',
                overflow: 'hidden'
            }}>
                {SECTION_TYPES.map((section) => (
                    <button
                        key={section.type}
                        onClick={() => handleSelect(section.type)}
                        style={{
                            flex: 1,
                            background: 'transparent',
                            border: 'none',
                            padding: '40px 20px',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '15px',
                            transition: 'background 0.2s',
                            borderRight: '1px solid rgba(255,255,255,0.05)'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                        <div style={{ 
                            width: '50px', 
                            height: '50px', 
                            borderRadius: '50%', 
                            border: `2px solid ${section.color}`,
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            fontSize: '24px',
                            color: section.color,
                            fontWeight: 'bold'
                        }}>
                            +
                        </div>
                        <span style={{ fontSize: '16px', fontWeight: 600 }}>{section.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};
