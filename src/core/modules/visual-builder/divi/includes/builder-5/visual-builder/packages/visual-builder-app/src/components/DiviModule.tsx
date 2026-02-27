import React, { useState } from 'react';
import { cn } from '@/core/ui/utils';
import { DiviToolbar } from './DiviToolbar';
import { DiviAddButton } from './DiviAddButton';

interface DiviModuleProps {
    type: string; // e.g., 'et_pb_text', 'et_pb_image'
    attrs?: Record<string, unknown>;
    title?: string;
    children?: React.ReactNode;
}

export const DiviModule: React.FC<DiviModuleProps> = ({ type, attrs, title, children }) => {
    const [isHovered, setIsHovered] = useState(false);

    const handleMouseOver = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsHovered(true);
    };

    const handleMouseOut = (e: React.MouseEvent) => {
        setIsHovered(false);
    };

    return (
        <div 
            className={cn("et_pb_module", type, attrs?.className)}
            style={{ position: 'relative' }}
            onMouseOver={handleMouseOver}
            onMouseOut={handleMouseOut}
        >
            {isHovered && (
                <>
                    <div className="et-vb-module-highlight" style={{ border: '1px solid #333', pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}></div>
                    <DiviToolbar />
                    <DiviAddButton onClick={() => {}} />
                </>
            )}
            
            {/* 
               Divi 5 strict DOM Structure:
               Simulating the internal wrapper if it's NOT handled by the child itself (like DiviTextEditor).
            */}
            {children}
        </div>
    );
};
