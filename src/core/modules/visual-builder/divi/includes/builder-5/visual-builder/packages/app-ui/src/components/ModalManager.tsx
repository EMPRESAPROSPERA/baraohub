// @ts-nocheck
import React from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { HistoryModal } from './modals/HistoryModal';
import { PortabilityModal } from './modals/PortabilityModal';
import { LibraryModal } from './modals/LibraryModal';
import { InsertModuleModal } from './modals/InsertModuleModal';
import { InsertRowModal } from './modals/InsertRowModal';
import { InsertSectionModal } from './modals/InsertSectionModal';
import { SettingsPanel } from './SettingsPanel'; // Reusing existing panel for now, though it might need wrapping

export const ModalManager: React.FC = () => {
    const activeModals = useDiviStore((state) => state.activeModals);
    const closeModal = useDiviStore((state) => state.closeModal);

    if (activeModals.length === 0) return null;

    // Helper to close modal
    const handleClose = (name: string) => {
        closeModal(name);
    };

    return (
        <>
            {activeModals.map((modalName) => {
                switch (modalName) {
                    case 'page-settings':
                        return (
                             <div key={modalName} className="et-core-modal-overlay et-core-active" style={{ zIndex: 100025 }}>
                                <div className="et-core-modal" style={{ display: 'block', top: '50px', bottom: '50px', height: 'auto' }}>
                                    <div className="et-core-modal-header">
                                        <h3 className="et-core-modal-title">Page Settings</h3>
                                        <a href="#" className="et-core-modal-close" onClick={(e) => { e.preventDefault(); handleClose('page-settings'); }} data-icon="M"></a>
                                    </div>
                                    <SettingsPanel />
                                    <div className="et-core-modal-action-buttons-container">
                                        <button className="et-core-modal-action et-core-button-success" onClick={() => handleClose('page-settings')}>Save Changes</button>
                                    </div>
                                </div>
                             </div>
                        );
                    case 'history':
                        return <HistoryModal key={modalName} onClose={() => handleClose('history')} />;
                    case 'portability':
                        return <PortabilityModal key={modalName} onClose={() => handleClose('portability')} />;
                    case 'library':
                        return <LibraryModal key={modalName} />;
                    case 'insert-module':
                        return <InsertModuleModal key={modalName} onClose={() => handleClose('insert-module')} />;
                    case 'insert-row':
                        return <InsertRowModal key={modalName} onClose={() => handleClose('insert-row')} />;
                    case 'insert-section':
                        return <InsertSectionModal key={modalName} onClose={() => handleClose('insert-section')} />;
                    default:
                        // Handle generic or unknown modals
                        return null;
                }
            })}
        </>
    );
};
