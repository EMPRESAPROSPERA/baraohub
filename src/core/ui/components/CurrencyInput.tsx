
import React, { useEffect, useState } from 'react';
import { Input } from '@/core/ui/library/input';
import { cn } from '@/core/ui/utils';

interface CurrencyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number;
  onChange: (value: number) => void;
}

export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, className, ...props }, ref) => {
    const [displayValue, setDisplayValue] = useState('');

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 2
        }).format(val);
    };

    useEffect(() => {
        // Initialize or update display value from prop
        if (value !== undefined && value !== null) {
            setDisplayValue(formatCurrency(value));
        }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = e.target.value.replace(/\D/g, ''); // Remove non-digits
      const numericValue = Number(rawValue) / 100; // Shift for cents
      
      onChange(numericValue);
      // We rely on useEffect to update displayValue format, or we can update immediately for smoother UX?
      // Updating immediately prevents the lag of parent roundtrip.
      setDisplayValue(formatCurrency(numericValue));
    };

    return (
      <Input
        {...props}
        ref={ref}
        value={displayValue}
        onChange={handleChange}
        className={cn("text-right", className)}
      />
    );
  }
);

CurrencyInput.displayName = 'CurrencyInput';
