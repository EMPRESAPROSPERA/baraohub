/**
 * Componente de Input com máscara
 * Facilita a aplicação de máscaras em campos de entrada
 */

import React, { forwardRef } from "react";
import { Input } from "@/core/ui/library/input";
import { applyMask } from "@/core/utils/formatUtils";

interface MaskedInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  mask: 'cpf' | 'cnpj' | 'phone' | 'cep' | 'rg' | 'date';
  onChange: (value: string) => void;
  value: string;
}

export const MaskedInput = forwardRef<HTMLInputElement, MaskedInputProps>(
  ({ mask, onChange, value, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const maskedValue = applyMask(e.target.value, mask);
      onChange(maskedValue);
    };

    return (
      <Input
        {...props}
        ref={ref}
        value={value}
        onChange={handleChange}
      />
    );
  }
);

MaskedInput.displayName = "MaskedInput";