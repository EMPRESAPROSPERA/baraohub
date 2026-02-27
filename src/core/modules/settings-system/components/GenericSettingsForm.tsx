/**
 * GenericSettingsForm - Formulário Genérico de Settings
 * 
 * Renderiza formulário automaticamente baseado em fields
 */

import React from 'react';
import { SettingField } from '../types';
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";

interface GenericSettingsFormProps {
  fields: SettingField[];
  values: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
  disabled?: boolean;
}

/**
 * Renderiza formulário genérico baseado em fields
 * 
 * Suporta todos tipos de campos automaticamente
 */
export function GenericSettingsForm({ 
  fields, 
  values, 
  onChange, 
  disabled = false 
}: GenericSettingsFormProps) {
  
  const renderField = (field: SettingField) => {
    // Verificar visibilidade
    if (field.visible === false) return null;
    if (typeof field.visible === 'function' && !field.visible(values)) return null;

    const value = values[field.name] ?? field.defaultValue ?? '';
    const isDisabled = disabled || field.disabled;

    switch (field.type) {
      case 'text':
      case 'email':
      case 'url':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Input
              id={field.name}
              type={field.type}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={isDisabled}
              required={field.required}
            />
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
        );

      case 'password':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Input
              id={field.name}
              type="password"
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={isDisabled}
              required={field.required}
            />
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
        );

      case 'number':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Input
              id={field.name}
              type="number"
              value={value}
              onChange={(e) => onChange(field.name, Number(e.target.value))}
              placeholder={field.placeholder}
              disabled={isDisabled}
              required={field.required}
            />
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
        );

      case 'boolean':
        return (
          <div key={field.name} className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div className="flex-1">
              <Label htmlFor={field.name} className="cursor-pointer">
                {field.label}
              </Label>
              {field.description && (
                <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
              )}
            </div>
            <Switch
              id={field.name}
              checked={Boolean(value)}
              onCheckedChange={(checked) => onChange(field.name, checked)}
              disabled={isDisabled}
            />
          </div>
        );

      case 'textarea':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Textarea
              id={field.name}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={isDisabled}
              required={field.required}
              rows={field.rows || 4}
            />
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
        );

      case 'select':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Select
              value={value}
              onValueChange={(val) => onChange(field.name, val)}
              disabled={isDisabled}
            >
              <SelectTrigger>
                <SelectValue placeholder={field.placeholder || `Selecione ${field.label}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
        );

      case 'json':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Textarea
              id={field.name}
              value={typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  onChange(field.name, parsed);
                } catch {
                  onChange(field.name, e.target.value);
                }
              }}
              placeholder={field.placeholder}
              disabled={isDisabled}
              required={field.required}
              rows={field.rows || 6}
              className="font-mono text-sm"
            />
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {fields.map(field => renderField(field))}
    </div>
  );
}



