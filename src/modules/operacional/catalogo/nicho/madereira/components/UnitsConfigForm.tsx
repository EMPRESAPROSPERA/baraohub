/**
 * Form para editar/criar configuração de unidades de medida
 */

import { useState } from 'react';
import { Button } from '@/core/ui/components/button';
import { Input } from '@/core/ui/components/input';
import type { CreateUnitsConfigDTO, UnitsConfig } from '../types/units.types';

interface UnitsConfigFormProps {
  config?: UnitsConfig;
  onSubmit: (data: CreateUnitsConfigDTO) => void;
  isLoading?: boolean;
  error?: Error | null;
}

export function UnitsConfigForm({ config, onSubmit, isLoading, error }: UnitsConfigFormProps) {
  const [formData, setFormData] = useState<CreateUnitsConfigDTO>({
    material_type: config?.material_type || '',
    name: config?.name || '',
    default_unit: config?.default_unit || '',
    allowed_units: config?.allowed_units || [],
    conversion_factors: config?.conversion_factors || {},
    is_active: config?.is_active !== false,
  });

  const [newUnit, setNewUnit] = useState('');
  const [conversionFrom, setConversionFrom] = useState('');
  const [conversionTo, setConversionTo] = useState('');
  const [conversionFactor, setConversionFactor] = useState('');

  const handleAddUnit = () => {
    if (newUnit && !formData.allowed_units.includes(newUnit)) {
      setFormData({
        ...formData,
        allowed_units: [...formData.allowed_units, newUnit],
      });
      setNewUnit('');
    }
  };

  const handleRemoveUnit = (unit: string) => {
    setFormData({
      ...formData,
      allowed_units: formData.allowed_units.filter((u) => u !== unit),
    });
  };

  const handleAddConversion = () => {
    if (conversionFrom && conversionTo && conversionFactor) {
      const key = `${conversionFrom}_to_${conversionTo}`;
      setFormData({
        ...formData,
        conversion_factors: {
          ...formData.conversion_factors,
          [key]: parseFloat(conversionFactor),
        },
      });
      setConversionFrom('');
      setConversionTo('');
      setConversionFactor('');
    }
  };

  const handleRemoveConversion = (key: string) => {
    const newFactors = { ...formData.conversion_factors };
    delete newFactors[key];
    setFormData({
      ...formData,
      conversion_factors: newFactors,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validação
    if (!formData.material_type.trim()) {
      alert('Material type é obrigatório');
      return;
    }

    if (!formData.name.trim()) {
      alert('Name é obrigatório');
      return;
    }

    if (!formData.default_unit) {
      alert('Default unit é obrigatório');
      return;
    }

    if (!formData.allowed_units.includes(formData.default_unit)) {
      alert('Default unit deve estar em allowed units');
      return;
    }

    if (formData.allowed_units.length === 0) {
      alert('Deve ter pelo menos uma unidade permitida');
      return;
    }

    // Validar fatores de conversão > 0
    for (const [, value] of Object.entries(formData.conversion_factors)) {
      if (value <= 0) {
        alert('Fator de conversão deve ser > 0');
        return;
      }
    }

    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-6">
      {error && <div className="text-red-500 text-sm mb-4">{error.message}</div>}

      {/* Material Type */}
      <div>
        <label className="block text-sm font-medium mb-2">Material Type</label>
        <Input
          type="text"
          value={formData.material_type}
          onChange={(e) => setFormData({ ...formData, material_type: e.target.value })}
          placeholder="e.g., wood, metal, plastic"
          disabled={!!config} // Não pode mudar se editing
        />
      </div>

      {/* Name */}
      <div>
        <label className="block text-sm font-medium mb-2">Name</label>
        <Input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Madeira"
        />
      </div>

      {/* Default Unit */}
      <div>
        <label className="block text-sm font-medium mb-2">Default Unit</label>
        <select
          value={formData.default_unit}
          onChange={(e) => setFormData({ ...formData, default_unit: e.target.value })}
          className="w-full px-3 py-2 border rounded-md"
        >
          <option value="">Selecione uma unidade</option>
          {formData.allowed_units.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </div>

      {/* Allowed Units */}
      <div>
        <label className="block text-sm font-medium mb-2">Allowed Units</label>
        <div className="flex gap-2 mb-2">
          <Input
            type="text"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            placeholder="e.g., m, cm, mm"
            onKeyPress={(e) => e.key === 'Enter' && handleAddUnit()}
          />
          <Button type="button" onClick={handleAddUnit} variant="outline">
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {formData.allowed_units.map((unit) => (
            <div
              key={unit}
              className="bg-[--color-primary] text-white px-3 py-1 rounded-full flex items-center gap-2"
            >
              {unit}
              <button
                type="button"
                onClick={() => handleRemoveUnit(unit)}
                className="hover:bg-opacity-80"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Conversion Factors */}
      <div>
        <label className="block text-sm font-medium mb-2">Conversion Factors</label>
        <div className="flex gap-2 mb-2">
          <Input
            type="text"
            value={conversionFrom}
            onChange={(e) => setConversionFrom(e.target.value)}
            placeholder="from (e.g., m)"
          />
          <Input
            type="text"
            value={conversionTo}
            onChange={(e) => setConversionTo(e.target.value)}
            placeholder="to (e.g., cm)"
          />
          <Input
            type="number"
            value={conversionFactor}
            onChange={(e) => setConversionFactor(e.target.value)}
            placeholder="factor (e.g., 100)"
          />
          <Button type="button" onClick={handleAddConversion} variant="outline">
            Add
          </Button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2">Conversion</th>
              <th className="text-left py-2">Factor</th>
              <th className="w-10"></th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(formData.conversion_factors).map(([key, value]) => (
              <tr key={key} className="border-b hover:bg-gray-50">
                <td className="py-2">{key.replace(/_/g, ' → ')}</td>
                <td className="py-2">{value}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleRemoveConversion(key)}
                    className="text-red-500 hover:text-red-700"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Is Active */}
      <div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={formData.is_active}
            onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
          />
          <span className="text-sm">Ativo</span>
        </label>
      </div>

      {/* Submit Button */}
      <div className="flex gap-2">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Salvando...' : config ? 'Atualizar' : 'Criar'}
        </Button>
      </div>
    </form>
  );
}
