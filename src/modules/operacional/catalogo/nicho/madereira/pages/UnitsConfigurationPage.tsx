/**
 * Página de configuração de unidades de medida
 * Acesso em: /settings/units ou /config/units
 */

import { useEffect } from 'react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { UnitsTable } from '../components/UnitsTable';
import { useUnitsConfiguration } from '../hooks/useUnitsConfiguration';
import type { CreateUnitsConfigDTO } from '../types/units.types';

export function UnitsConfigurationPage() {
  const { companyId } = useCompanyScope();

  const {
    configs,
    isLoading,
    error,
    create,
    isCreating,
    update,
    isUpdating,
    delete: deleteConfig,
    isDeleting,
    createError,
    updateError,
    deleteError,
  } = useUnitsConfiguration(companyId);

  // Log na tela de erros
  const displayError = createError || updateError || deleteError || error;

  const handleCreate = (data: CreateUnitsConfigDTO) => {
    create(data);
  };

  const handleUpdate = (data: CreateUnitsConfigDTO & { id: string }) => {
    const { id, ...payload } = data;
    update({ id, ...payload });
  };

  const handleDelete = (id: string) => {
    deleteConfig(id);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-[--color-primary] border-t-transparent rounded-full"></div>
          <p className="mt-4 text-gray-600">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Configuração de Unidades de Medida</h1>
        <p className="text-gray-600">
          Gerencie as unidades de medida permitidas para cada tipo de material e defina as
          conversões entre elas.
        </p>
      </div>

      <UnitsTable
        configs={configs}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        isCreating={isCreating}
        isUpdating={isUpdating}
        isDeleting={isDeleting}
        error={displayError}
      />

      {/* Documentação / Help */}
      <div className="mt-12 bg-[--color-neutral-50] p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">ℹ️ Informações</h3>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>
            <strong>Material Type:</strong> Identificador único do material (ex: wood, metal)
          </li>
          <li>
            <strong>Unidade Padrão:</strong> Unidade usada internamente para cálculos e comparações
          </li>
          <li>
            <strong>Unidades Permitidas:</strong> Unidades que podem ser usadas no estoque para
            este material
          </li>
          <li>
            <strong>Fatores de Conversão:</strong> Multiplicador para converter entre unidades
            (ex: m → cm = 100)
          </li>
          <li className="text-yellow-700 bg-yellow-50 p-2 rounded">
            ⚠️ Não é possível deletar configurações que têm items vinculados no estoque
          </li>
        </ul>
      </div>
    </div>
  );
}
