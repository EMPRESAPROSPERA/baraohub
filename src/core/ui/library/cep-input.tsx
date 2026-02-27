/**
 * Componente de Input para CEP com auto-preenchimento
 * Consulta automaticamente o endereço quando um CEP válido é inserido
 */

import React, { forwardRef, useState } from "react";
import { MaskedInput } from "./masked-input";
import { type AddressData, fetchAddressByCEP, isValidCEP } from "../utils/cepUtils";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface CEPInputProps {
  value: string;
  onChange: (value: string) => void;
  onAddressFound?: (address: AddressData) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const CEPInput = forwardRef<HTMLInputElement, CEPInputProps>(
  ({ value, onChange, onAddressFound, placeholder = "00000-000", disabled, className }, ref) => {
    const [isLoading, setIsLoading] = useState(false);

    const handleCEPChange = async (newValue: string) => {
      onChange(newValue);

      const cleanedCEP = newValue.replace(/\D/g, '');
      
      if (isValidCEP(newValue) && cleanedCEP.length === 8) {
        setIsLoading(true);
        try {
          const addressData = await fetchAddressByCEP(cleanedCEP);
          
          if (addressData && onAddressFound) {
            onAddressFound(addressData);
            toast.success('Endereço encontrado!');
          } else {
            toast.error('CEP não encontrado');
          }
        } catch (error) {
          toast.error('Erro ao consultar CEP');
        } finally {
          setIsLoading(false);
        }
      }
    };

    return (
      <div className="relative">
        <MaskedInput
          ref={ref}
          mask="cep"
          value={value}
          onChange={handleCEPChange}
          placeholder={placeholder}
          disabled={disabled || isLoading}
          className={className}
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
    );
  }
);

CEPInput.displayName = "CEPInput";