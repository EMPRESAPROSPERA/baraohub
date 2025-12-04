import React from 'react';
import { useFormContext } from 'react-hook-form';
import { BaseForm, BaseFormProps } from './BaseForm';
import { FormSection, AddressFieldGroup } from './components';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage
} from '@/core/ui/library/form';
import { Input } from '@/core/ui/library/input';
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/core/ui/library/select';
import { PersonEntity } from '@/core/types/entities';
import { personEntitySchema } from '@/core/validation/schemas';

/**
 * Campos opcionais que podem ser mostrados/escondidos
 */
export interface PersonFormFields {
  cpfCnpj?: boolean;
  whatsapp?: boolean;
  address?: boolean;
  tags?: boolean;
  notes?: boolean;
}

/**
 * Props para PersonForm
 */
export interface PersonFormProps extends Omit<BaseFormProps<PersonEntity>, 'schema' | 'children'> {
  showFields?: PersonFormFields;
  children?: React.ReactNode;
}

/**
 * Formulário reutilizável para Pessoa
 * Usado como base para Cliente, Fornecedor, Parceiro, etc.
 * 
 * Fornece campos padrão:
 * - Identificação (nome, tipo, CPF/CNPJ)
 * - Contato (email, telefone, whatsapp)
 * - Endereço completo (com ViaCEP)
 * - Status e tags
 * 
 * Componentes filhos podem adicionar campos específicos
 */
export function PersonForm({
  showFields = {},
  children,
  ...baseProps
}: PersonFormProps) {
  const {
    cpfCnpj = true,
    whatsapp = false,
    address = true,
    tags = false,
    notes = false
  } = showFields;
  
  return (
    <BaseForm {...baseProps} schema={personEntitySchema}>
      <PersonFormContent
        showCpfCnpj={cpfCnpj}
        showWhatsapp={whatsapp}
        showAddress={address}
        showTags={tags}
        showNotes={notes}
      />
      
      {/* Campos específicos (passados como children) */}
      {children}
    </BaseForm>
  );
}

/**
 * Conteúdo interno do PersonForm
 * Separado para permitir uso do useFormContext
 */
function PersonFormContent({
  showCpfCnpj,
  showWhatsapp,
  showAddress,
  showTags,
  showNotes
}: {
  showCpfCnpj: boolean;
  showWhatsapp: boolean;
  showAddress: boolean;
  showTags: boolean;
  showNotes: boolean;
}) {
  const { control } = useFormContext<PersonEntity>();
  
  return (
    <>
      {/* IDENTIFICAÇÃO */}
      <FormSection title="Identificação">
        <FormField
          control={control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nome / Razão Social *</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Nome completo ou razão social" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="individual">Pessoa Física</SelectItem>
                  <SelectItem value="company">Pessoa Jurídica</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {showCpfCnpj && (
          <FormField
            control={control}
            name="cpf_cnpj"
            render={({ field }) => (
              <FormItem>
                <FormLabel>CPF / CNPJ</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="000.000.000-00 ou 00.000.000/0000-00" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </FormSection>
      
      {/* CONTATO */}
      <FormSection title="Contato">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input {...field} type="email" placeholder="email@exemplo.com" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Telefone</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="(00) 0000-0000" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        {showWhatsapp && (
          <FormField
            control={control}
            name="whatsapp"
            render={({ field }) => (
              <FormItem>
                <FormLabel>WhatsApp</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="(00) 00000-0000" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </FormSection>
      
      {/* ENDEREÇO */}
      {showAddress && (
        <FormSection 
          title="Endereço"
          description="Digite o CEP para preencher automaticamente"
        >
          <AddressFieldGroup />
        </FormSection>
      )}
      
      {/* STATUS */}
      <FormSection title="Status">
        <FormField
          control={control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="inactive">Inativo</SelectItem>
                  <SelectItem value="blocked">Bloqueado</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </FormSection>
      
      {/* OBSERVAÇÕES */}
      {showNotes && (
        <FormSection title="Observações">
          <FormField
            control={control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Observações</FormLabel>
                <FormControl>
                  <Textarea 
                    {...field} 
                    placeholder="Observações gerais sobre esta pessoa"
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>
      )}
    </>
  );
}
