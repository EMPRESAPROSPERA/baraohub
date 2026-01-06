import React from 'react';
import { GripVertical, Settings, Copy, Trash2, PlusCircle } from 'lucide-react';
import { Button } from "@/core/ui/library/button";

interface WoodActionToolbarProps {
    type: 'section' | 'row' | 'module';
    onSettings?: () => void;
    onDuplicate?: () => void;
    onDelete?: () => void;
    onAdd?: () => void;
    label?: string;
}

export const WoodActionToolbar = ({ type, onSettings, onDuplicate, onDelete, onAdd, label }: WoodActionToolbarProps) => {
    
    const colors = {
        section: 'bg-[#2ea3f2] border-[#2ea3f2] hover:bg-[#2ea3f2]',
        row: 'bg-[#39c65d] border-[#39c65d] hover:bg-[#39c65d]',
        module: 'bg-[#333333] border-[#333333] hover:bg-[#333333]'
    };

    const baseColor = colors[type];

    // Positioning Logic
    // Section: Left-aligned (Standard)
    // Row: Offset Right (to avoid colliding with Section handle if top-aligned)
    // Module: Right-aligned (to clear the heavy traffic on the left)
    
    let positionClass = 'left-0';
    if (type === 'row') positionClass = 'left-10'; // Offset slightly
    if (type === 'module') positionClass = 'right-0 left-auto flex-row-reverse'; // Flip for right side

    return (
        <div className={`absolute top-0 ${positionClass} -translate-y-full flex items-center gap-0.5 z-50 select-none pb-1`}>
            {/* Move Handle with Label */}
            <div 
                className={`${baseColor} text-white px-2 py-1 rounded-t-sm flex items-center gap-2 cursor-move h-7 min-w-[30px] shadow-sm z-50 hover:brightness-110 active:cursor-grabbing`} 
                data-drag-handle
            >
                <GripVertical className="w-3.5 h-3.5" />
                {label && <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>}
            </div>

            {/* Actions */}
            <div className={`${baseColor} text-white flex items-center rounded-tr-sm h-7 pr-1 z-[100] relative`}>
                {onSettings && (
                    <button 
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onSettings(); }} 
                        className="p-1 hover:bg-black/10 rounded transition-colors" 
                        title="Configurações"
                    >
                        <Settings className="w-3.5 h-3.5" />
                    </button>
                )}
                {onDuplicate && (
                    <button 
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onDuplicate(); }} 
                        className="p-1 hover:bg-black/10 rounded transition-colors" 
                        title="Duplicar"
                    >
                        <Copy className="w-3.5 h-3.5" />
                    </button>
                )}
                {onDelete && (
                     <button 
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onDelete(); }} 
                        className="p-1 hover:bg-black/10 rounded transition-colors hover:bg-red-500 hover:text-white" 
                        title="Excluir"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                )}
                {onAdd && (
                     <button 
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onAdd(); }} 
                        className="p-1 hover:bg-black/10 rounded transition-colors" 
                        title="Adicionar Novo"
                    >
                        <PlusCircle className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>
        </div>
    );
};

export const WoodAddButton = ({ color = 'gray', onClick, className }: { color?: 'blue' | 'green' | 'gray', onClick: () => void, className?: string }) => {
    const bgColors = {
        blue: 'bg-[#2ea3f2] hover:bg-[#2585c7] text-white',
        green: 'bg-[#39c65d] hover:bg-[#2ea54c] text-white',
        gray: 'bg-[#888888] hover:bg-[#666666] text-white'
    };

    const defaultPosition = "absolute left-1/2 -translate-x-1/2 -bottom-3.5";
    const finalClasses = className ? className : defaultPosition;

    return (
        <button 
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className={`${finalClasses} w-7 h-7 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 z-50 shadow-md transform hover:scale-110 ${bgColors[color]}`}
            title="Adicionar Novo"
        >
            <PlusCircle className="w-4 h-4" />
        </button>
    );
};
