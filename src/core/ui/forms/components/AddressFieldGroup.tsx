import React from 'react';
import { useFormContext } from 'react-hook-form';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage
} from '@/core/ui/library/form';
import { Input } from '@/core/ui/library/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/core/ui/library/select';
import { BRAZILIAN_STATES } from '@/core/validation';

/**
 * Props para AddressFieldGroup
 */
interface AddressFieldGroupProps {
  prefix?: string;
  onCepBlur?: (cep: string) => void;
}

/**
 * Grupo de campos de endereço com integração ViaCEP
 * Reutilizável em qualquer formulário que precise de endereço
 */
export function AddressFieldGroup({ 
  prefix = '', 
  onCepBlur 
}: AddressFieldGroupProps) {
  const { control, setValue } = useFormContext();
  
  const handleCepBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const cep = e.target.value.replace(/\D/g, '');
    
    if (cep.length === 8) {
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await response.json();
        
        if (!data.erro) {
          setValue(`${prefix}street`, data.logradouro || '');
          setValue(`${prefix}neighborhood`, data.bairro || '');
          setValue(`${prefix}city`, data.localidade || '');
          setValue(`${prefix}state`, data.uf || '');
          
          if (onCepBlur) {
            onCepBlur(cep);
          }
        }
      } catch (error) {
        console.error('Erro ao buscar CEP:', error);
      }
    }
  };
  
  return (
    <div className="space-y-4">
      {/* CEP */}
      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={control}
          name={`${prefix}zip_code`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>CEP</FormLabel>
              <FormControl>
                <Input 
                  {...field} 
                  placeholder="00000-000"
                  onBlur={(e) => {
                    field.onBlur();
                    handleCepBlur(e);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      
      {/* Rua */}
      <FormField
        control={control}
        name={`${prefix}street`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Rua/Logradouro</FormLabel>
            <FormControl>
              <Input {...field} placeholder="Rua, Avenida, etc" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Número e Complemento */}
      <div className="grid grid-cols-3 gap-4">
        <FormField
          control={control}
          name={`${prefix}number`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Número</FormLabel>
              <FormControl>
                <Input {...field} placeholder="123" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name={`${prefix}complement`}
          render={({ field }) => (
            <FormItem className="col-span-2">
              <FormLabel>Complemento</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Apto, Sala, etc" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      
      {/* Bairro */}
      <FormField
        control={control}
        name={`${prefix}neighborhood`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Bairro</FormLabel>
            <FormControl>
              <Input {...field} placeholder="Nome do bairro" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Cidade e Estado */}
      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={control}
          name={`${prefix}city`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cidade</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Nome da cidade" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name={`${prefix}state`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Estado</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o estado" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {BRAZILIAN_STATES.map((state) => (
                    <SelectItem key={state.value} value={state.value}>
                      {state.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
