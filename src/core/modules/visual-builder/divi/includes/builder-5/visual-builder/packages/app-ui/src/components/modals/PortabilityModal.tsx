import React, { useState } from 'react';
import '../../../../assets/src/css/divi-fidelity.css';

interface PortabilityModalProps {
    onClose: () => void;
}

export const PortabilityModal: React.FC<PortabilityModalProps> = ({ onClose }) => {
    const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');

    return (
        <div className="et-vb-modal-wrapper" style={{ position: 'fixed', inset: 0, zIndex: 9992, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="et-vb-modal-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
            
            <div className="et-vb-modal-panel divi-modal-portability" style={{ 
                width: '600px', 
                background: '#fff', 
                borderRadius: '4px', 
                boxShadow: '0 5px 30px rgba(0,0,0,0.2)',
                position: 'relative',
                zIndex: 10,
                overflow: 'hidden'
            }}>
                <div className="et-vb-portability-tabs" style={{ display: 'flex', background: '#2e3641' }}>
                    <button 
                        onClick={() => setActiveTab('export')}
                        style={{ 
                            flex: 1, 
                            padding: '20px', 
                            background: activeTab === 'export' ? '#fff' : 'transparent', 
                            color: activeTab === 'export' ? '#2e3641' : '#fff',
                            border: 'none',
                            fontSize: '16px',
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                    >
                        Export
                    </button>
                    <button 
                        onClick={() => setActiveTab('import')}
                        style={{ 
                            flex: 1, 
                            padding: '20px', 
                            background: activeTab === 'import' ? '#fff' : 'transparent', 
                            color: activeTab === 'import' ? '#2e3641' : '#fff',
                            border: 'none',
                            fontSize: '16px',
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                    >
                        Import
                    </button>
                    <button onClick={onClose} style={{ position: 'absolute', right: '10px', top: '10px', background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>×</button>
                </div>

                <div className="et-vb-modal-content" style={{ padding: '30px' }}>
                    {activeTab === 'export' ? (
                        <div>
                            <h4 style={{ margin: '0 0 15px 0' }}>Export Layout</h4>
                            <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.6' }}>
                                Export your current layout to a JSON file. This file can be imported into any other Divi page.
                            </p>
                            <div className="divi-field-spacing" style={{ marginTop: '20px' }}>
                                <label style={{ display: 'block', fontWeight: 600, marginBottom: '5px' }}>Export File Name</label>
                                <input type="text" className="et-vb-field-input" defaultValue="Divi Layout" style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '3px' }} />
                            </div>
                            <button className="et-vb-button-primary" style={{ marginTop: '30px', padding: '12px 24px', background: '#2ea3f2', color: '#fff', border: 'none', borderRadius: '3px', fontWeight: 600, cursor: 'pointer' }}>
                                Export Divi Builder Layout
                            </button>
                        </div>
                    ) : (
                        <div>
                            <h4 style={{ margin: '0 0 15px 0' }}>Import Layout</h4>
                            <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.6' }}>
                                Import a previously exported Divi layout file. <strong>Warning: This will override the current layout.</strong>
                            </p>
                            <div className="divi-field-dropzone" style={{ border: '2px dashed #ddd', padding: '40px', textAlign: 'center', marginTop: '20px', borderRadius: '4px', cursor: 'pointer' }}>
                                <span style={{ color: '#aaa', fontWeight: 600 }}>Select File To Import</span>
                            </div>
                            <button className="et-vb-button-primary" style={{ marginTop: '30px', padding: '12px 24px', background: '#2ea3f2', color: '#fff', border: 'none', borderRadius: '3px', fontWeight: 600, cursor: 'pointer' }}>
                                Import Divi Builder Layout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
