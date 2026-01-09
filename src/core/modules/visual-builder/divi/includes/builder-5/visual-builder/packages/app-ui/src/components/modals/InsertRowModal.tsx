import React from 'react';
import { useDiviStore } from '../../../../data-store/src/document-store';
import { Icon } from '../../../../icon-library/src/Icon';

// Standard Divi Column Layouts
const COLUMN_layouts = [
    { id: '4_4', label: 'One Column', icon: 'row-1', columns: ['4_4'] },
    { id: '1_2_1_2', label: 'Two Columns', icon: 'row-2', columns: ['1_2', '1_2'] },
    { id: '1_3_1_3_1_3', label: 'Three Columns', icon: 'row-3', columns: ['1_3', '1_3', '1_3'] },
    { id: '1_4_1_4_1_4_1_4', label: 'Four Columns', icon: 'row-4', columns: ['1_4', '1_4', '1_4', '1_4'] },
    { id: '2_3_1_3', label: '2/3 + 1/3', icon: 'row-2-3-1-3', columns: ['2_3', '1_3'] },
    { id: '1_3_2_3', label: '1/3 + 2/3', icon: 'row-1-3-2-3', columns: ['1_3', '2_3'] },
    { id: '1_4_3_4', label: '1/4 + 3/4', icon: 'row-1-4-3-4', columns: ['1_4', '3_4'] },
    { id: '3_4_1_4', label: '3/4 + 1/4', icon: 'row-3-4-1-4', columns: ['3_4', '1_4'] },
];

interface InsertLayoutModalProps {
    onClose: () => void;
}

export const InsertRowModal: React.FC<InsertLayoutModalProps> = ({ onClose }) => {
    const addElement = useDiviStore((state) => state.addElement);
    const insertionTarget = useDiviStore((state) => state.insertionTarget);

    const handleLayoutSelect = (layout: typeof COLUMN_layouts[0]) => {
        if (!insertionTarget) {
            console.error('No insertion target defined for Row');
            onClose();
            return;
        }

        // 1. Add Row
        const rowId = addElement('row', insertionTarget.parentId, insertionTarget.index);
        
        // 2. Add Columns based on layout
        // Note: In a real app we might batch this or pass structure to addElement. 
        // For now, we add them sequentially.
        layout.columns.forEach((colType) => {
             // We pass 'column' type, but ideally we'd pass column span attrs too
             // For MVP, just adding 'column' elements. The renderer/store handles widths via attrs.
             // We need to update the column's attributes immediately after creation to set breadth.
             const colId = addElement('column', rowId);
             
             // Update attr for span (mock implementation of attr update)
             useDiviStore.getState().updateElementAttrs(colId, 'layout.span', colType);
        });
        
        onClose();
    };

    return (
        <div className="et-vb-modal-wrapper" style={{ position: 'fixed', inset: 0, zIndex: 100050, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="et-vb-modal-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
            
            <div className="et-vb-modal-content" style={{ 
                background: '#2e3344', 
                width: '600px',
                borderRadius: '8px',
                boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                zIndex: 10,
                color: 'white'
            }}>
                <div className="et-vb-modal-header" style={{ padding: '20px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Insert Row</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#ccc', cursor: 'pointer', fontSize: '24px' }}>&times;</button>
                </div>

                <div className="et-vb-modal-grid" style={{ 
                    padding: '20px', 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(4, 1fr)', 
                    gap: '15px' 
                }}>
                    {COLUMN_layouts.map((layout) => (
                        <button
                            key={layout.id}
                            onClick={() => handleLayoutSelect(layout)}
                            title={layout.label}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: '#3a4055',
                                border: '1px solid transparent',
                                borderRadius: '4px',
                                padding: '15px 10px',
                                cursor: 'pointer'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#454c63'; e.currentTarget.style.borderColor = '#0acfa0'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#3a4055'; e.currentTarget.style.borderColor = 'transparent'; }}
                        >
                             {/* Placeholder Icon */}
                             <div style={{ width: '40px', height: '24px', background: '#555', marginBottom: '8px', display: 'flex', gap: '2px' }}>
                                {layout.columns.map((c, i) => (
                                    <div key={i} style={{ flex: c === '1_2' ? 1 : c === '4_4' ? 1 : 0.5, background: '#888' }}></div>
                                ))}
                             </div>
                             <span style={{ fontSize: '11px' }}>{layout.label}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
