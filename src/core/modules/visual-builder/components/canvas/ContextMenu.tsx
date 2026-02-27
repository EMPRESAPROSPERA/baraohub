import React, { useEffect, useRef } from 'react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { Brush, Copy, FilePlus, Globe, RotateCcw, Save, Settings, Trash2, Unlink } from 'lucide-react';
import { createPortal } from 'react-dom';

export const ContextMenu: React.FC = () => {
    const { 
        contextMenu, 
        closeContextMenu, 
        openModal, 
        duplicateNode, 
        deleteNode,
        copyStyle,
        pasteStyle,
        clipboardStyle,
        makeGlobal,
        detachGlobal
    } = useBuilderStore();
    
    const menuRef = useRef<HTMLDivElement>(null);

    // Close on click outside or escape
    useEffect(() => {
        const handleClick = () => closeContextMenu();
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeContextMenu();
        };

        if (contextMenu.isOpen) {
            window.addEventListener('click', handleClick);
            window.addEventListener('contextmenu', handleClick); // Close on right click elsewhere
            window.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            window.removeEventListener('click', handleClick);
            window.removeEventListener('contextmenu', handleClick);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [contextMenu.isOpen, closeContextMenu]);

    const findNode = (nodes: unknown[], id: string): unknown => {
        for (const node of nodes) {
            if (node.id === id) return node;
            if (node.children) {
                const found = findNode(node.children, id);
                if (found) return found;
            }
        }
        return null;
    };

    const targetNode = contextMenu.nodeId ? findNode(useBuilderStore.getState().tree, contextMenu.nodeId) : null;
    const isGlobal = targetNode?.globalPresetId;

    const handleAction = (action: string) => {
        if (!contextMenu.nodeId || !contextMenu.nodeType) return;
        
        switch (action) {
            case 'settings':
                if (['section', 'row', 'module'].includes(contextMenu.nodeType)) {
                    openModal(contextMenu.nodeType as 'section' | 'row' | 'module', contextMenu.nodeId);
                } else {
                    console.warn('Settings modal not available for type:', contextMenu.nodeType);
                }
                break;
            case 'duplicate':
                duplicateNode(contextMenu.nodeId);
                break;
            case 'delete':
                deleteNode(contextMenu.nodeId);
                break;
            case 'copy_style':
                copyStyle(contextMenu.nodeId);
                break;
            case 'paste_style':
                pasteStyle(contextMenu.nodeId);
                break;
            case 'reset_style':
                console.log('Reset Style (Pending Implementation)');
                break;
            case 'make_global':
                const name = window.prompt('Enter a name for this Global Preset:');
                if (name) {
                    makeGlobal(contextMenu.nodeId, name);
                }
                break;
            case 'detach_global':
                if (confirm('This will detach the module from the Global Preset. It will keep current styles but stop syncing. Continue?')) {
                    detachGlobal(contextMenu.nodeId);
                }
                break;
        }
        closeContextMenu();
    };

    // Prevent overflow (very basic)
    const style = {
        top: Math.min(contextMenu.position.y, window.innerHeight - 300),
        left: Math.min(contextMenu.position.x, window.innerWidth - 200),
    };

    return createPortal(
        <div 
            ref={menuRef}
            className="fixed z-[99999] bg-white rounded-lg shadow-xl border border-gray-100 min-w-[200px] py-1 animate-in fade-in zoom-in-95 duration-100"
            style={style}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
        >
            <div className="px-4 py-2 border-b border-gray-100 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    {contextMenu.nodeType} Settings
                </span>
            </div>

            <button onClick={() => handleAction('settings')} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors">
                <Settings size={14} /> Edit Settings
            </button>
            
            <div className="h-px bg-gray-100 my-1" />

            {/* Global Actions */}
            {!isGlobal ? (
                <button onClick={() => handleAction('make_global')} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 text-sm text-green-600 transition-colors">
                    <Globe size={14} /> Make Global
                </button>
            ) : (
                <button onClick={() => handleAction('detach_global')} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 text-sm text-amber-600 transition-colors">
                    <Unlink size={14} /> Detach Global
                </button>
            )}

            <div className="h-px bg-gray-100 my-1" />

            {/* Styling Actions */}
            <button onClick={() => handleAction('copy_style')} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors">
                <Copy size={14} /> Copy Style
            </button>
            <button 
                onClick={() => handleAction('paste_style')} 
                disabled={!clipboardStyle}
                className={`w-full text-left px-4 py-2 flex items-center gap-3 text-sm transition-colors ${!clipboardStyle ? 'opacity-50 cursor-not-allowed text-gray-400' : 'hover:bg-gray-50 text-gray-700'}`}
            >
                <Brush size={14} /> Paste Style
            </button>
             <button onClick={() => handleAction('reset_style')} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors opacity-50 cursor-not-allowed" title="Coming Soon">
                <RotateCcw size={14} /> Reset Styles
            </button>

            <div className="h-px bg-gray-100 my-1" />

            <button onClick={() => handleAction('duplicate')} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors">
                <FilePlus size={14} /> Duplicate
            </button>
            
            <button onClick={() => handleAction('delete')} className="w-full text-left px-4 py-2 hover:bg-red-50 flex items-center gap-3 text-sm text-red-600 transition-colors">
                <Trash2 size={14} /> Delete
            </button>
        </div>,
        document.body
    );
};
