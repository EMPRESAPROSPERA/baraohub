import React from 'react';
import { cn } from '@/core/ui/utils';

interface DiviInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    description?: string;
    hasError?: boolean;
    errorMessage?: string;
}

export const DiviInput: React.FC<DiviInputProps> = ({ 
    className, 
    label, 
    description,
    hasError,
    errorMessage,
    ...props 
}) => {
    return (
        <div className="et-vb-field-input-text-wrap">
            {label && (
                <div className="et-vb-field-input-label-wrapper">
                     <span className="et-vb-field-input-label">{label}</span>
                </div>
            )}
            
            <input 
                className={cn(
                    "et-vb-field-input-text", 
                    hasError && "et-vb-field-input-error",
                    className
                )} 
                {...props} 
            />

            {description && (
                <div className="et-vb-field-description">{description}</div>
            )}
            
            {hasError && errorMessage && (
                <div className="et-vb-field-error-message">{errorMessage}</div>
            )}
        </div>
    );
};
