/**
 * WikiSearch - Barra de busca
 */

import React from 'react';
import { Input } from "@/core/ui/library/input";
import { Search } from 'lucide-react';

interface WikiSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const WikiSearch: React.FC<WikiSearchProps> = ({
  value,
  onChange,
  placeholder = 'Buscar na documentação...'
}) => {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-10"
      />
    </div>
  );
};






















