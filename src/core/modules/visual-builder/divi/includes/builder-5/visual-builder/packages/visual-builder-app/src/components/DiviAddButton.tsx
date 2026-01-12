import React from 'react';
import { cn } from '@/core/ui/utils';

interface DiviAddButtonProps {
    onClick?: () => void;
    // Optional: add modifier classes if context requires manual override
    className?: string;
    // If true, renders the "Add Child" variant (e.g. Add Row inside Section) vs "Add Sibling"
    isChild?: boolean;
}

export const DiviAddButton: React.FC<DiviAddButtonProps> = ({ onClick, className, isChild }) => {
    // .et-vb-add-module-wrap is for sibling inserters (usually).
    // .et-vb-add-child-module-wrap is for child inserters (like Add Row inside empty Section).
    // We will stick to the wrapper class provided or default to 'et-vb-add-module-wrap'.
    
    // Based on CSS: 
    // .et_pb_section > .et-vb-add-module-wrap -> Blue (Add Section) - Wait, usually this adds a NEW section?
    // .et_pb_section > .et-vb-add-child-module-wrap -> Green (Add Row)
    
    const wrapperClass = isChild ? "et-vb-add-child-module-wrap" : "et-vb-add-module-wrap";

    return (
        <div className={cn(wrapperClass, className)}>
            <button className="et-vb-add-module" onClick={onClick}>
                <svg className="et-vb-icon" width="22" height="22" viewBox="0 0 22 22">
                    <path d="M11 4a1 1 0 0 1 1 1v5h5a1 1 0 0 1 1 1 1 1 0 0 1-1 1h-5v5a1 1 0 0 1-1 1 1 1 0 0 1-1-1v-5H6a1 1 0 0 1-1-1 1 1 0 0 1 1-1h5V5a1 1 0 0 1 1-1z" fillRule="evenodd"></path>
                </svg>
            </button>
        </div>
    );
};
