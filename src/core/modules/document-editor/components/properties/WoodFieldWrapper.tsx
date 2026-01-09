import React, { useState } from 'react';
import { cn } from "@/core/ui/utils";
import { Smartphone, MousePointer, History, Monitor, Tablet } from 'lucide-react';
import { DiviIcon } from '../icons/DiviIcon';

export type ViewMode = 'desktop' | 'tablet' | 'phone';
export type StateMode = 'default' | 'hover';

interface WoodFieldWrapperProps {
    label: string;
    hasResponsive?: boolean;
    hasHover?: boolean;
    // Current state of the field
    viewMode?: ViewMode;
    onViewModeChange?: (mode: ViewMode) => void;
    stateMode?: StateMode;
    onStateModeChange?: (mode: StateMode) => void;
    onReset?: () => void;
    
    children: React.ReactNode;
    className?: string;
}

export const WoodFieldWrapper = ({
    label,
    hasResponsive = true,
    hasHover = true,
    viewMode = 'desktop',
    onViewModeChange,
    stateMode = 'default',
    onStateModeChange,
    onReset,
    children,
    className
}: WoodFieldWrapperProps) => {
    const [isHovered, setIsHovered] = useState(false);
    const [isResponsiveOpen, setIsResponsiveOpen] = useState(false);
    const [isHoverOpen, setIsHoverOpen] = useState(false);

    // Divi Logic: If a sub-mode is active (e.g. Mobile), the toggle stays open
    const showResponsive = isResponsiveOpen || viewMode !== 'desktop';
    const showHover = isHoverOpen || stateMode !== 'default';

    const handleResponsiveClick = () => {
        setIsResponsiveOpen(!isResponsiveOpen);
        // If closing, revert to desktop? Divi usually stays on the mode but hides tabs.
        // For simplicity, we just toggle the UI visibility.
    };

    const handleHoverClick = () => {
        setIsHoverOpen(!isHoverOpen);
    };

    return (
        <div 
            className={cn("relative group/field mb-3", className)}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="flex items-center justify-between mb-1.5 h-5">
                <span className="text-[11px] font-semibold text-[#8a94a6] uppercase tracking-wider">{label}</span>
                
                {/* Actions (Reveal on Hover or if active) */}
                <div className={cn(
                    "flex items-center gap-1 transition-opacity duration-200",
                    (isHovered || showResponsive || showHover) ? "opacity-100" : "opacity-0"
                )}>
                    {hasResponsive && (
                        <button 
                            onClick={handleResponsiveClick}
                            className={cn("p-0.5 rounded hover:text-[#2ea3f2] transition-colors", showResponsive ? "text-[#2ea3f2]" : "text-zinc-400")}
                            title="Responsivo"
                        >
                            <DiviIcon icon={Smartphone} size={12} />
                        </button>
                    )}
                    {hasHover && (
                        <button 
                            onClick={handleHoverClick}
                            className={cn("p-0.5 rounded hover:text-[#2ea3f2] transition-colors", showHover ? "text-[#2ea3f2]" : "text-zinc-400")}
                            title="Hover"
                        >
                            <DiviIcon icon={MousePointer} size={12} />
                        </button>
                    )}
                    <button 
                        onClick={onReset}
                        className="p-0.5 rounded hover:text-red-400 text-zinc-400 transition-colors"
                        title="Resetar"
                    >
                         <DiviIcon icon={History} size={12} />
                    </button>
                </div>
            </div>

            {/* Sub-Tabs for Responsive */}
            {showResponsive && hasResponsive && (
                <div className="flex items-center gap-1 mb-2 bg-zinc-100 p-1 rounded-md w-fit">
                    <button 
                        onClick={() => onViewModeChange?.('desktop')}
                        className={cn("p-1 rounded transition-all", viewMode === 'desktop' ? "bg-white shadow-sm text-[#2ea3f2]" : "text-zinc-400 hover:text-zinc-600")}
                    >
                        <DiviIcon icon={Monitor} size={14} />
                    </button>
                    <button 
                        onClick={() => onViewModeChange?.('tablet')}
                        className={cn("p-1 rounded transition-all", viewMode === 'tablet' ? "bg-white shadow-sm text-[#2ea3f2]" : "text-zinc-400 hover:text-zinc-600")}
                    >
                        <DiviIcon icon={Tablet} size={14} />
                    </button>
                    <button 
                        onClick={() => onViewModeChange?.('phone')}
                        className={cn("p-1 rounded transition-all", viewMode === 'phone' ? "bg-white shadow-sm text-[#2ea3f2]" : "text-zinc-400 hover:text-zinc-600")}
                    >
                        <DiviIcon icon={Smartphone} size={14} />
                    </button>
                </div>
            )}

             {/* Sub-Tabs for Hover */}
             {showHover && hasHover && (
                <div className="flex items-center gap-1 mb-2 bg-zinc-100 p-1 rounded-md w-fit">
                    <button 
                        onClick={() => onStateModeChange?.('default')}
                        className={cn("px-2 py-0.5 text-[10px] uppercase font-bold rounded transition-all", stateMode === 'default' ? "bg-white shadow-sm text-[#2ea3f2]" : "text-zinc-400 hover:text-zinc-600")}
                    >
                        Default
                    </button>
                    <button 
                        onClick={() => onStateModeChange?.('hover')}
                        className={cn("px-2 py-0.5 text-[10px] uppercase font-bold rounded transition-all", stateMode === 'hover' ? "bg-white shadow-sm text-[#2ea3f2]" : "text-zinc-400 hover:text-zinc-600")}
                    >
                        Hover
                    </button>
                </div>
            )}

            {children}
        </div>
    );
};
