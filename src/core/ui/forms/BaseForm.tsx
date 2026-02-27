import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/core/ui/library/button';
import { Form } from '@/core/ui/library/form';
import { BaseEntity } from '@/core/types/entities';
import { Loader2 } from 'lucide-react';

/**
 * Modo do formulário
 */
export type FormMode = 'create' | 'edit' | 'view';

/**
 * Props para BaseForm
 */
export interface BaseFormProps<T extends BaseEntity> {
  data?: Partial<T>;
  onSubmit: (data: T) => Promise<void> | void;
  onCancel?: () => void;
  mode: FormMode;
  schema: z.ZodType<unknown, unknown, unknown>;
  isLoading?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Formulário base genérico
 * Todos os formulários do sistema devem usar este componente
 * 
 * Fornece:
 * - Integração com react-hook-form
 * - Validação com Zod
 * - Botões de ação padrão
 * - Loading state
 * - Modo view/edit/create
 */
export function BaseForm<T extends BaseEntity>({
  data,
  onSubmit,
  onCancel,
  mode,
  schema,
  isLoading = false,
  children,
  className
}: BaseFormProps<T>) {
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: data as unknown,
    mode: 'onBlur'
  });
  
  const handleSubmit = async (formData: T) => {
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Erro ao submeter formulário:', error);
    }
  };
  
  const isViewMode = mode === 'view';
  
  return (
    <FormProvider {...form}>
      <Form {...form}>
        <form 
          onSubmit={form.handleSubmit(handleSubmit)}
          className={className}
        >
          {/* Metadados (apenas em modo edit) */}
          {mode === 'edit' && data?.id && (
            <div className="mb-6 p-4 bg-muted rounded-lg space-y-2">
              <div className="text-sm">
                <span className="font-semibold">ID:</span>{' '}
                <span className="font-mono text-xs">{data.id}</span>
              </div>
              {data.created_at && (
                <div className="text-sm">
                  <span className="font-semibold">Criado em:</span>{' '}
                  {new Date(data.created_at).toLocaleString('pt-BR')}
                </div>
              )}
              {data.updated_at && (
                <div className="text-sm">
                  <span className="font-semibold">Atualizado em:</span>{' '}
                  {new Date(data.updated_at).toLocaleString('pt-BR')}
                </div>
              )}
            </div>
          )}
          
          {/* Conteúdo do formulário */}
          <div className="space-y-6">
            {children}
          </div>
          
          {/* Botões de ação */}
          {!isViewMode && (
            <div className="flex justify-end gap-4 mt-8 pt-6 border-t">
              {onCancel && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={isLoading}
                >
                  Cancelar
                </Button>
              )}
              
              <Button
                type="submit"
                disabled={isLoading}
              >
                {isLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {mode === 'create' ? 'Criar' : 'Salvar'}
              </Button>
            </div>
          )}
        </form>
      </Form>
    </FormProvider>
  );
}
