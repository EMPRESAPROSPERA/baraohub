import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardCopy, ClipboardPaste, Copy, Redo, RotateCcw, Trash2, Undo } from 'lucide-react';

interface WoodContextMenuProps {
    coords: { x: number, y: number };
    onClose: () => void;
    onUndo?: () => void;
    onRedo?: () => void;
    onDuplicate?: () => void;
    onDelete?: () => void;
    onCopyStyles?: () => void; // Placeholder
    onPasteStyles?: () => void; // Placeholder
    label?: string;
}

export const WoodContextMenu = ({ coords, onClose, onUndo, onRedo, onDuplicate, onDelete, label }: WoodContextMenuProps) => {
    
    // Prevent default context menu
    useEffect(() => {
        const preventDefault = (e: Event) => e.preventDefault();
        window.addEventListener('contextmenu', preventDefault);
        return () => window.removeEventListener('contextmenu', preventDefault);
    }, []);

    return createPortal(
        <>
            <div className="fixed inset-0 z-[10000]" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }}></div>
            <div 
                className="fixed bg-[#323741] text-white shadow-2xl rounded-md border border-zinc-600 w-56 z-[10001] py-1 text-sm animate-in fade-in zoom-in-95 duration-100"
                style={{ top: coords.y, left: coords.x }}
            >
                {label && (
                    <div className="px-3 py-1.5 text-xs font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-600 mb-1">
                        {label} Options
                    </div>
                )}

                <ContextMenuItem icon={Undo} label="Desfazer" onClick={onUndo} shortcut="Ctrl+Z" disabled={!onUndo} />
                <ContextMenuItem icon={Redo} label="Refazer" onClick={onRedo} shortcut="Ctrl+Shift+Z" disabled={!onRedo} />
                
                <div className="h-[1px] bg-zinc-600 my-1" />
                
                <ContextMenuItem icon={Copy} label="Duplicar" onClick={onDuplicate} />
                <ContextMenuItem icon={Trash2} label="Excluir" onClick={onDelete} isDestructive />
                
                <div className="h-[1px] bg-zinc-600 my-1" />
                
                {/* Future Proofing Styles */}
                <ContextMenuItem icon={ClipboardCopy} label="Copiar Estilos" disabled />
                <ContextMenuItem icon={ClipboardPaste} label="Colar Estilos" disabled />
                <ContextMenuItem icon={RotateCcw} label="Redefinir Estilos" disabled />
            </div>
        </>,
        document.body
    );
};

const ContextMenuItem = ({ icon: Icon, label, onClick, shortcut, isDestructive, disabled }: unknown) => (
    <button 
        className={`w-full flex items-center justify-between px-3 py-1.5 hover:bg-[#4d515a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${isDestructive ? 'hover:text-red-400' : ''}`}
        onClick={() => { if(!disabled) { onClick?.(); } }}
        disabled={disabled}
    >
        <div className="flex items-center gap-2">
            <Icon size={14} className="text-zinc-400" />
            <span>{label}</span>
        </div>
        {shortcut && <span className="text-[10px] text-zinc-500">{shortcut}</span>}
    </button>
);
