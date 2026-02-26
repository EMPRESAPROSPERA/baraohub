/**
 * Tabela de configurações de unidades de medida com CRUD
 */

import { useState } from 'react';
import { Button } from '@/core/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/core/ui/components/dialog';
import { UnitsConfigForm } from './UnitsConfigForm';
import type { UnitsConfig, CreateUnitsConfigDTO } from '../types/units.types';

interface UnitsTableProps {
  configs: UnitsConfig[];
  onCreate: (data: CreateUnitsConfigDTO) => void;
  onUpdate: (data: CreateUnitsConfigDTO & { id: string }) => void;
  onDelete: (id: string) => void;
  isCreating?: boolean;
  isUpdating?: boolean;
  isDeleting?: boolean;
  error?: Error | null;
}

export function UnitsTable({
  configs,
  onCreate,
  onUpdate,
  onDelete,
  isCreating,
  isUpdating,
  isDeleting,
  error,
}: UnitsTableProps) {
  const [openDialog, setOpenDialog] = useState(false);
  const [editingConfig, setEditingConfig] = useState<UnitsConfig | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingConfig(null);
    setOpenDialog(true);
  };

  const handleOpenEdit = (config: UnitsConfig) => {
    setEditingConfig(config);
    setOpenDialog(true);
  };

  const handleSubmit = (data: CreateUnitsConfigDTO) => {
    if (editingConfig) {
      onUpdate({ ...data, id: editingConfig.id });
    } else {
      onCreat e(data);
    }
    setOpenDialog(false);
  };

  const handleConfirmDelete = (id: string) => {
    onDelete(id);
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-4">
      {error && <div className="text-red-500 text-sm p-3 bg-red-50 rounded">{error.message}</div>}

      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Configurações de Unidades de Medida</h2>
        <Button onClick={handleOpenCreate}>+ Nova Configuração</Button>
      </div>

      {configs.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          Nenhuma configuração de unidades encontrada
        </div>
      ) : (
        <table className="w-full border-collapse border">
          <thead className="bg-[--color-neutral-50]">
            <tr>
              <th className="border px-4 py-2 text-left">Material Type</th>
              <th className="border px-4 py-2 text-left">Nome</th>
              <th className="border px-4 py-2 text-left">Unidade Padrão</th>
              <th className="border px-4 py-2 text-left">Unidades Permitidas</th>
              <th className="border px-4 py-2 text-left">Status</th>
              <th className="border px-4 py-2 text-center">Ações</th>
            </tr>
          </thead>
          <tbody>
            {configs.map((config) => (
              <tr key={config.id} className="hover:bg-gray-50">
                <td className="border px-4 py-2">{config.material_type}</td>
                <td className="border px-4 py-2">{config.name}</td>
                <td className="border px-4 py-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                    {config.default_unit}
                  </span>
                </td>
                <td className="border px-4 py-2">
                  <div className="flex gap-1 flex-wrap">
                    {config.allowed_units.map((unit) => (
                      <span key={unit} className="bg-gray-200 px-2 py-1 rounded text-xs">
                        {unit}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="border px-4 py-2">
                  <span
                    className={`px-2 py-1 rounded text-sm ${
                      config.is_active
                        ? 'bg-[--color-success-light] text-[--color-success-dark]'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {config.is_active ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
                <td className="border px-4 py-2 text-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(config)}
                    disabled={isUpdating}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteConfirm(config.id)}
                    disabled={isDeleting}
                  >
                    Deletar
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Dialog para Create/Edit */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingConfig ? 'Editar Configuração' : 'Nova Configuração'}</DialogTitle>
            <DialogDescription>
              {editingConfig
                ? 'Atualize os detalhes da configuração de unidades'
                : 'Crie uma nova configuração de unidades de medida para um material'}
            </DialogDescription>
          </DialogHeader>
          <UnitsConfigForm
            config={editingConfig || undefined}
            onSubmit={handleSubmit}
            isLoading={isCreating || isUpdating}
            error={error}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <Dialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão</DialogTitle>
            </DialogHeader>
            <p className="py-4">
              Tem certeza que deseja deletar esta configuração? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleConfirmDelete(deleteConfirm)}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deletando...' : 'Deletar'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
