
import React, { useEffect, useState } from 'react';
import { Input } from '@/core/ui/library/input';
import { cn } from '@/core/ui/utils';

interface MetricInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number;
  onChange: (value: number) => void;
  unit?: string;
  decimals?: number;
}

export const MetricInput = React.forwardRef<HTMLInputElement, MetricInputProps>(
  ({ value, onChange, unit = 'm', decimals = 2, className, ...props }, ref) => {
    const [displayValue, setDisplayValue] = useState('');

    useEffect(() => {
        // Only update display value if the parsed display value is different from the prop value
        // to avoid cursor jumping or formatting issues during typing if not needed,
        // but here we want to enforce formatting on blur or initial load.
        // Simple strategy: Update on load, and on blur.
        if (value !== undefined && value !== null) {
             setDisplayValue(value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
        }
    }, [value, decimals]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value;
      
      // Allow only numbers and comma/dot
      const cleanValue = inputValue.replace(/[^0-9,.]/g, '');
      setDisplayValue(cleanValue);

      // Parse for parent
      const normalized = cleanValue.replace('.', '').replace(',', '.');
      const numberValue = parseFloat(normalized);
      
      if (!isNaN(numberValue)) {
          onChange(numberValue);
      } else {
          onChange(0);
      }
    };

    const handleBlur = () => {
        // Enforce formatting on blur
        if (value !== undefined && value !== null) {
            setDisplayValue(value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
        }
    };

    return (
      <div className="relative">
        <Input
          {...props}
          ref={ref}
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          className={cn("pr-8 text-right", className)} // Make room for unit and align right for numbers
        />
        {unit && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-muted-foreground text-sm">
            {unit}
          </div>
        )}
      </div>
    );
  }
);

MetricInput.displayName = 'MetricInput';
