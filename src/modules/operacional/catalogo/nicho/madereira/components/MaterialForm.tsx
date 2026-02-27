import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  name: string;
  material_type: string;
  description?: string;
  cost_per_unit: number;
  unit_of_measure: string;
  supplier_id?: string;
  hub_company_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface MaterialFormProps {
  materialId?: string;
  onSave: (data: Partial<Material>) => Promise<void>;
  onCancel: () => void;
}

/**
 * Formulário para criar/editar materiais
 */
export function MaterialForm({ materialId, onSave, onCancel }: MaterialFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    material_type: 'wood',
    description: '',
    cost_per_unit: '',
    unit_of_measure: 'M³',
    supplier_id: '',
    is_active: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Query: buscar material para edição
  const { data: existingMaterial, isLoading } = useQuery({
    queryKey: ['material', materialId],
    queryFn: async () => {
      if (!materialId) return null;

      const response = await fetch(`/api/stock/materials/${materialId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch material');
      }

      return response.json() as Promise<Material>;
    },
    enabled: !!materialId,
  });

  // Carregar dados quando material existe
  useEffect(() => {
    if (existingMaterial) {
      setFormData({
        name: existingMaterial.name,
        material_type: existingMaterial.material_type,
        description: existingMaterial.description || '',
        cost_per_unit: String(existingMaterial.cost_per_unit),
        unit_of_measure: existingMaterial.unit_of_measure,
        supplier_id: existingMaterial.supplier_id || '',
        is_active: existingMaterial.is_active,
      });
    }
  }, [existingMaterial]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!formData.material_type) {
      newErrors.material_type = 'Tipo de material é obrigatório';
    }

    if (!formData.cost_per_unit || Number(formData.cost_per_unit) < 0) {
      newErrors.cost_per_unit = 'Custo deve ser um valor positivo';
    }

    if (!formData.unit_of_measure.trim()) {
      newErrors.unit_of_measure = 'Unidade de medida é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const dataToSend = {
        name: formData.name,
        material_type: formData.material_type,
        description: formData.description || undefined,
        cost_per_unit: Number(formData.cost_per_unit),
        unit_of_measure: formData.unit_of_measure,
        supplier_id: formData.supplier_id || undefined,
        is_active: formData.is_active,
      };

      await onSave(dataToSend);
    } catch (error) {
      console.error('Form submission error:', error);
      setErrors({
        submit: (error as Error).message || 'Erro ao salvar material',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? (e.target as HTMLInputElement).checked
          : value,
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  if (isLoading && materialId) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Submit error */}
      {errors.submit && (
        <div className="bg-red-50 border border-red-200 rounded p-3">
          <p className="text-red-800 text-sm">{errors.submit}</p>
        </div>
      )}

      {/* Name */}
      <div>
        <label htmlFor="name" className="block text-sm font-semibold text-gray-900 mb-1">
          Nome *
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="ex: Madeira Pinus"
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.name ? 'border-red-500' : ''
          }`}
        />
        {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name}</p>}
      </div>

      {/* Material Type */}
      <div>
        <label htmlFor="material_type" className="block text-sm font-semibold text-gray-900 mb-1">
          Tipo de Material *
        </label>
        <select
          id="material_type"
          name="material_type"
          value={formData.material_type}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.material_type ? 'border-red-500' : ''
          }`}
        >
          <option value="wood">Madeira</option>
          <option value="metal">Metal</option>
          <option value="plastic">Plástico</option>
          <option value="fabric">Tecido</option>
          <option value="leather">Couro</option>
          <option value="glass">Vidro</option>
          <option value="composite">Composto</option>
          <option value="other">Outro</option>
        </select>
        {errors.material_type && (
          <p className="text-red-600 text-sm mt-1">{errors.material_type}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="description"
          className="block text-sm font-semibold text-gray-900 mb-1"
        >
          Descrição
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="ex: Madeira de pinus com resistência média"
          rows={3}
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Cost per Unit */}
      <div>
        <label
          htmlFor="cost_per_unit"
          className="block text-sm font-semibold text-gray-900 mb-1"
        >
          Custo/Unidade (R$) *
        </label>
        <input
          type="number"
          id="cost_per_unit"
          name="cost_per_unit"
          value={formData.cost_per_unit}
          onChange={handleChange}
          placeholder="ex: 150.50"
          step="0.01"
          min="0"
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.cost_per_unit ? 'border-red-500' : ''
          }`}
        />
        {errors.cost_per_unit && (
          <p className="text-red-600 text-sm mt-1">{errors.cost_per_unit}</p>
        )}
      </div>

      {/* Unit of Measure */}
      <div>
        <label
          htmlFor="unit_of_measure"
          className="block text-sm font-semibold text-gray-900 mb-1"
        >
          Unidade de Medida *
        </label>
        <input
          type="text"
          id="unit_of_measure"
          name="unit_of_measure"
          value={formData.unit_of_measure}
          onChange={handleChange}
          placeholder="ex: M³, KG, Peça"
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.unit_of_measure ? 'border-red-500' : ''
          }`}
        />
        {errors.unit_of_measure && (
          <p className="text-red-600 text-sm mt-1">{errors.unit_of_measure}</p>
        )}
      </div>

      {/* Supplier ID */}
      <div>
        <label htmlFor="supplier_id" className="block text-sm font-semibold text-gray-900 mb-1">
          ID do Fornecedor (opcional)
        </label>
        <input
          type="text"
          id="supplier_id"
          name="supplier_id"
          value={formData.supplier_id}
          onChange={handleChange}
          placeholder="UUID do fornecedor"
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Active */}
      <div className="flex items-center">
        <input
          type="checkbox"
          id="is_active"
          name="is_active"
          checked={formData.is_active}
          onChange={handleChange}
          className="h-4 w-4 rounded border-gray-300 text-blue-600"
        />
        <label htmlFor="is_active" className="ml-2 block text-sm font-semibold text-gray-900">
          Ativo
        </label>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting
            ? 'Salvando...'
            : materialId
              ? 'Atualizar'
              : 'Criar'}
        </button>
      </div>
    </form>
  );
}
