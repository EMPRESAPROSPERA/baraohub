import React, { useState } from 'react';
import { cn } from '@/core/ui/utils';
import { DiviToolbar } from './DiviToolbar';
import { DiviAddButton } from './DiviAddButton';

interface DiviRowProps {
    children?: React.ReactNode;
}

export const DiviRow: React.FC<DiviRowProps> = ({ children }) => {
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
            className="et_pb_row"
            style={{ position: 'relative' }}
            onMouseOver={handleMouseOver}
            onMouseOut={handleMouseOut}
        >
            {isHovered && (
                <>
                    <div className="et-vb-module-highlight" style={{ border: '1px solid #0acfa0', pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}></div>
                    <DiviToolbar />
                    <DiviAddButton onClick={() => {}} />
                </>
            )}
            {children}
        </div>
    );
};
