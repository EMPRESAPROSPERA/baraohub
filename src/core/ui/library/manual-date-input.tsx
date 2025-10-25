/**
 * Input manual de data (substitui DatePicker)
 * Permite apenas digitação manual sem calendário popup
 */

import React from 'react';
import { MaskedInput } from './masked-input';
import { cn } from "@/core/ui/utils";

interface ManualDateInputProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

export function ManualDateInput({
  value,
  onChange,
  placeholder = "dd/mm/aaaa",
  className,
  disabled = false,
  required = false
}: ManualDateInputProps) {
  return (
    <MaskedInput
      mask="date"
      value={value || ''}
      onChange={onChange}
      placeholder={placeholder}
      className={cn("w-full", className)}
      disabled={disabled}
      required={required}
    />
  );
}