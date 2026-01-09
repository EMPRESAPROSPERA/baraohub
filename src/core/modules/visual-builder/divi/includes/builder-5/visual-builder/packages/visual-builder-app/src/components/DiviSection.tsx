import React, { useState } from 'react';
import { cn } from '@/core/ui/utils';
import { DiviToolbar } from './DiviToolbar';
import { DiviAddButton } from './DiviAddButton';

interface DiviSectionProps {
    children?: React.ReactNode;
    hasBackground?: boolean;
}

export const DiviSection: React.FC<DiviSectionProps> = ({ children, hasBackground }) => {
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
            className={cn(
                "et_pb_section", 
                hasBackground && "et_pb_section--has-bg"
            )}
            style={{ position: 'relative' }} // Ensure absolute children position correctly
            onMouseOver={handleMouseOver}
            onMouseOut={handleMouseOut}
        >
            {isHovered && (
                <>
                    <div className="et-vb-module-highlight" style={{ border: '1px solid #326bff', pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}></div>
                    <DiviToolbar />
                    <DiviAddButton onClick={() => {}} />
                </>
            )}
            {children}
        </div>
    );
};
