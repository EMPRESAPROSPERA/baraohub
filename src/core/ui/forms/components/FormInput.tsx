/**
 * FormInput - Consolidated form input component
 *
 * Wraps Label + Input/Textarea/Select in a single reusable component.
 * Eliminates 750+ Label+Input duplications across 70+ form files.
 *
 * @example
 * <FormInput
 *   label="Email"
 *   type="email"
 *   value={email}
 *   onChange={setEmail}
 *   required
 *   error={errors.email}
 * />
 */

import React from 'react';
import { Input } from '@/core/ui/library/input';
import { Textarea } from '@/core/ui/library/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Label } from '@/core/ui/library/label';
import { cn } from '@/core/ui/utils';

export interface FormInputProps {
  label?: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'textarea' | 'select';
  value?: string | number;
  onChange?: (value: string | number) => void;
  required?: boolean;
  placeholder?: string;
  description?: React.ReactNode;
  error?: React.ReactNode;
  disabled?: boolean;
  options?: Array<{ value: string | number; label: string }>;
  rows?: number;
  children?: React.ReactNode;
  className?: string;
  labelClassName?: string;
  inputClassName?: string;
  id?: string;
  name?: string;
}

export function FormInput({
  label,
  type = 'text',
  value,
  onChange,
  required,
  placeholder,
  description,
  error,
  disabled,
  options,
  rows = 3,
  children,
  className,
  labelClassName,
  inputClassName,
  id,
  name
}: FormInputProps) {
  const fieldId = id || name || label?.toLowerCase().replace(/\s+/g, '-');

  const commonProps = {
    id: fieldId,
    name: name || fieldId,
    value: value ?? '',
    onChange: (e: unknown) => onChange?.(e.target.value),
    disabled,
    placeholder,
    className: cn(
      'w-full',
      error && 'border-destructive focus:ring-destructive',
      inputClassName
    )
  };

  let inputComponent;

  if (children) {
    inputComponent = children;
  } else if (type === 'textarea') {
    inputComponent = <Textarea {...commonProps} rows={rows} />;
  } else if (type === 'select' && options) {
    inputComponent = (
      <Select value={String(value ?? '')} onValueChange={(val) => onChange?.(val)}>
        <SelectTrigger className={commonProps.className} disabled={disabled}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={String(opt.value)}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  } else {
    inputComponent = <Input {...commonProps} type={type} />;
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && (
        <Label
          htmlFor={fieldId}
          className={cn(
            'text-sm font-medium',
            required && 'after:content-["*"] after:ml-0.5 after:text-destructive',
            labelClassName
          )}
        >
          {label}
        </Label>
      )}

      {inputComponent}

      {description && (
        <p className="text-xs text-muted-foreground">
          {description}
        </p>
      )}

      {error && (
        <p className="text-xs text-destructive font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormInput;
