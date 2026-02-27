import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/core/ui/library/select";
import { Globe, Hash, Mail, Phone, Plus, Star, Trash2 } from 'lucide-react';
import { Badge } from "@/core/ui/library/badge";
import type { AttributeType, ContactAttribute } from '../types/Contact';

interface DynamicAttributeManagerProps {
  attributes: Partial<ContactAttribute>[];
  onChange: (attributes: Partial<ContactAttribute>[]) => void;
  disabled?: boolean;
}

const ATTRIBUTE_TYPES: { value: AttributeType; label: string; icon: unknown }[] = [
  { value: 'phone', label: 'Telefone', icon: Phone },
  { value: 'email', label: 'E-mail', icon: Mail },
  { value: 'social', label: 'Rede Social', icon: Globe },
  { value: 'address_extra', label: 'Campo de Endereço', icon: Hash },
  { value: 'custom', label: 'Customizado', icon: Plus },
];

export const DynamicAttributeManager: React.FC<DynamicAttributeManagerProps> = ({
  attributes,
  onChange,
  disabled = false,
}) => {
  const [newAttr, setNewAttr] = useState<Partial<ContactAttribute>>({
    attr_type: 'phone',
    attr_label: '',
    attr_value: '',
    is_primary: false,
  });

  const handleAddAttribute = () => {
    if (!newAttr.attr_value || !newAttr.attr_label) return;

    const updatedAttributes = [...attributes, { ...newAttr, id: crypto.randomUUID() }];
    onChange(updatedAttributes);
    setNewAttr({
      attr_type: 'phone',
      attr_label: '',
      attr_value: '',
      is_primary: false,
    });
  };

  const handleRemoveAttribute = (index: number) => {
    const updatedAttributes = attributes.filter((_, i) => i !== index);
    onChange(updatedAttributes);
  };

  const handleTogglePrimary = (index: number) => {
    const updatedAttributes = attributes.map((attr, i) => ({
      ...attr,
      is_primary: i === index ? !attr.is_primary : (attr.attr_type === attributes[index].attr_type ? false : attr.is_primary),
    }));
    onChange(updatedAttributes);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Atributos Adicionais</h3>
        <Badge variant="outline" className="font-normal">Configuração Dinâmica</Badge>
      </div>

      {/* Lista de Atributos Existentes */}
      <div className="space-y-2">
        {attributes.length === 0 && (
          <p className="text-xs text-muted-foreground italic bg-muted/50 p-2 rounded-md text-center">
            Nenhum atributo dinâmico adicionado.
          </p>
        )}
        {attributes.map((attr, index) => {
          const typeInfo = ATTRIBUTE_TYPES.find(t => t.value === attr.attr_type);
          const Icon = typeInfo?.icon || Plus;

          return (
            <div key={attr.id || index} className="flex items-center gap-2 bg-muted/30 p-2 rounded-lg border border-transparent hover:border-border transition-all">
              <div className="p-2 bg-background rounded-md border">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase text-muted-foreground tracking-wider">{attr.attr_label}</span>
                  {attr.is_primary && (
                    <Badge variant="default" className="h-4 text-[10px] px-1 bg-amber-500 hover:bg-amber-600">PRINCIPAL</Badge>
                  )}
                </div>
                <div className="text-sm font-medium truncate">{attr.attr_value}</div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${attr.is_primary ? 'text-amber-500' : 'text-muted-foreground'}`}
                  onClick={() => handleTogglePrimary(index)}
                  title="Marcar como principal"
                  disabled={disabled}
                >
                  <Star className={`h-4 w-4 ${attr.is_primary ? 'fill-current' : ''}`} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive opacity-50 hover:opacity-100"
                  onClick={() => handleRemoveAttribute(index)}
                  disabled={disabled}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <hr className="border-dashed" />

      {/* Formulário para Adicionar Novo */}
      {!disabled && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-3">
            <Select
              value={newAttr.attr_type}
              onValueChange={(val: AttributeType) => setNewAttr({ ...newAttr, attr_type: val })}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                {ATTRIBUTE_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="flex items-center gap-2">
                      <type.icon className="h-3 w-3" />
                      <span>{type.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="md:col-span-3">
            <Input
              placeholder="Etiqueta (Ex: WhatsApp)"
              value={newAttr.attr_label}
              onChange={(e) => setNewAttr({ ...newAttr, attr_label: e.target.value })}
              className="h-9"
            />
          </div>

          <div className="md:col-span-4">
            <Input
              placeholder="Valor"
              value={newAttr.attr_value}
              onChange={(e) => setNewAttr({ ...newAttr, attr_value: e.target.value })}
              className="h-9"
            />
          </div>

          <div className="md:col-span-2">
            <Button
              type="button"
              className="w-full h-9 gap-1"
              size="sm"
              onClick={handleAddAttribute}
              disabled={!newAttr.attr_value || !newAttr.attr_label}
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
