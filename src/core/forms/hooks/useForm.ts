/**
 * Hook genérico para gerenciamento de estado de formulários
 * Reduz duplicação de lógica de form em componentes
 */

import { useCallback, useState } from 'react';
import { FormState } from "@/core/types/shared";

export interface UseFormOptions<T> {
  initialData: T;
  validate?: (data: T) => Partial<Record<keyof T, string>>;
  onSubmit?: (data: T) => Promise<void> | void;
}

export const useForm = <T extends Record<string, unknown>>({
  initialData,
  validate,
  onSubmit
}: UseFormOptions<T>) => {
  const [formState, setFormState] = useState<FormState<T>>({
    data: initialData,
    errors: {},
    isSubmitting: false,
    isDirty: false
  });

  const updateField = useCallback((field: keyof T, value: unknown) => {
    setFormState(prev => ({
      ...prev,
      data: { ...prev.data, [field]: value },
      isDirty: true,
      // Clear error for this field when user types
      errors: { ...prev.errors, [field]: undefined }
    }));
  }, []);

  const setFieldError = useCallback((field: keyof T, error: string) => {
    setFormState(prev => ({
      ...prev,
      errors: { ...prev.errors, [field]: error }
    }));
  }, []);

  const clearErrors = useCallback(() => {
    setFormState(prev => ({ ...prev, errors: {} }));
  }, []);

  const validateForm = useCallback(() => {
    if (!validate) return true;
    
    const errors = validate(formState.data);
    setFormState(prev => ({ ...prev, errors }));
    
    return Object.keys(errors).length === 0;
  }, [validate, formState.data]);

  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!validateForm()) return;
    
    setFormState(prev => ({ ...prev, isSubmitting: true }));
    
    try {
      await onSubmit?.(formState.data);
      setFormState(prev => ({ ...prev, isDirty: false }));
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setFormState(prev => ({ ...prev, isSubmitting: false }));
    }
  }, [validateForm, onSubmit, formState.data]);

  const reset = useCallback(() => {
    setFormState({
      data: initialData,
      errors: {},
      isSubmitting: false,
      isDirty: false
    });
  }, [initialData]);

  const setData = useCallback((data: T) => {
    setFormState(prev => ({
      ...prev,
      data,
      isDirty: false,
      errors: {}
    }));
  }, []);

  return {
    // State
    data: formState.data,
    errors: formState.errors,
    isSubmitting: formState.isSubmitting,
    isDirty: formState.isDirty,
    isValid: Object.keys(formState.errors).length === 0,
    
    // Actions
    updateField,
    setFieldError,
    clearErrors,
    validateForm,
    handleSubmit,
    reset,
    setData
  };
};