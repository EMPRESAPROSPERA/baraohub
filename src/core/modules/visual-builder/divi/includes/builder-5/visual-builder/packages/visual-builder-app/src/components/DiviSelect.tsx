import React from 'react';
import { cn } from '@/core/ui/utils';

interface DiviSelectOption {
    label: string;
    value: string;
}

interface DiviSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    options: DiviSelectOption[];
    label?: string;
}

export const DiviSelect: React.FC<DiviSelectProps> = ({ 
    className, 
    options,
    label,
    ...props 
}) => {
    return (
        <div className="et-vb-settings-option-input">
            {label && (
                <div className="et-vb-settings-option-label">{label}</div>
            )}
            <div className="et-vb-settings-option-select-wrapper" style={{ position: 'relative' }}>
                <select 
                    className={cn("et-vb-settings-option-select", className)} 
                    {...props}
                >
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
                {/* Custom Arrow Icon often needed because 'appearance: none' removes it */}
                <div className="et-vb-select-arrow" style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="#888" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
            </div>
        </div>
    );
};
