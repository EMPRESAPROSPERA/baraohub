import React from 'react';
import { useDiviStore } from '../../../../data-store/src/document-store';
import '../../../../assets/src/css/divi-fidelity.css';

interface HistoryModalProps {
    onClose: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({ onClose }) => {
    const history = useDiviStore((state) => state.history);
    const undo = useDiviStore((state) => state.undo);
    const redo = useDiviStore((state) => state.redo);

    return (
        <div className="et-vb-modal-wrapper" style={{ position: 'fixed', inset: 0, zIndex: 9991, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="et-vb-modal-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.2)' }} onClick={onClose} />
            
            <div className="et-vb-modal-panel divi-modal-history" style={{ 
                width: '400px', 
                height: '500px', 
                background: '#fff', 
                borderRadius: '2px', 
                boxShadow: '0 5px 30px rgba(0,0,0,0.15)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                zIndex: 10
            }}>
                <div className="et-vb-modal-header" style={{ padding: '15px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Editing History</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#aaa' }}>×</button>
                </div>
                
                <div className="et-vb-modal-content" style={{ flex: 1, overflowY: 'auto', padding: '0' }}>
                     <div className="et-vb-history-tabs" style={{ display: 'flex', borderBottom: '1px solid #eee' }}>
                         <div style={{ flex: 1, padding: '10px', textAlign: 'center', borderBottom: '2px solid #2ea3f2', fontWeight: 600, color: '#2ea3f2' }}>Events</div>
                         <div style={{ flex: 1, padding: '10px', textAlign: 'center', color: '#888' }}>Global History</div>
                     </div>
                     
                     <ul className="et-vb-history-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                        {history.past.map((state, index) => (
                            <li key={index} style={{ padding: '10px 20px', borderBottom: '1px solid #f5f5f5', cursor: 'pointer' }} onClick={undo}>
                                <div style={{ fontSize: '13px', color: '#333' }}>Action {index + 1}</div>
                                <div style={{ fontSize: '11px', color: '#999' }}>Just now</div>
                            </li>
                        ))}
                        {history.past.length === 0 && (
                            <li style={{ padding: '20px', textAlign: 'center', color: '#999', fontSize: '13px' }}>
                                No history states yet.
                            </li>
                        )}
                     </ul>
                </div>
            </div>
        </div>
    );
};
