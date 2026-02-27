import { useState } from 'react';
import { useMaterialsList } from '../hooks/useMaterialsList';
import { MaterialForm } from './MaterialForm';

/**
 * Componente de listagem de materiais com CRUD completo
 */
export function MaterialsList() {
  const {
    materials,
    meta,
    isLoading,
    error,
    page,
    setPage,
    filters,
    setFilters,
    createMaterial,
    updateMaterial,
    deleteMaterial,
    isCreating,
    isDeleting,
  } = useMaterialsList();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleCreate = async (data: any) => {
    try {
      await createMaterial(data);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to create material:', err);
      alert(`Erro ao criar material: ${(err as Error).message}`);
    }
  };

  const handleUpdate = async (data: any) => {
    try {
      if (editingId) {
        await updateMaterial(editingId, data);
        setEditingId(null);
      }
    } catch (err) {
      console.error('Failed to update material:', err);
      alert(`Erro ao atualizar material: ${(err as Error).message}`);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMaterial(id);
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete material:', err);
      const errorMsg = (err as Error).message;
      // Se tem referências, exibir mensagem específica
      if (errorMsg.includes('em uso')) {
        alert(`Não é possível deletar: ${errorMsg}`);
      } else {
        alert(`Erro ao deletar material: ${errorMsg}`);
      }
    }
  };

  const handleFilterChange = (newFilters: any) => {
    setFilters(newFilters);
    setPage(1); // Reset para primeira página
  };

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded p-4">
        <h3 className="text-red-800 font-semibold">Erro ao carregar materiais</h3>
        <p className="text-red-700">{(error as Error).message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Gerenciar Materiais</h1>
        <button
          onClick={() => setShowForm(true)}
          disabled={isCreating}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          + Novo Material
        </button>
      </div>

      {/* Create/Edit Form Modal */}
      {(showForm || editingId) && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full m-4">
            <div className="border-b p-4 flex justify-between items-center">
              <h2 className="text-xl font-semibold">
                {editingId ? 'Editar Material' : 'Novo Material'}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="p-4">
              <MaterialForm
                materialId={editingId || undefined}
                onSave={editingId ? handleUpdate : handleCreate}
                onCancel={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-gray-50 border rounded p-4 space-y-4">
        <h3 className="font-semibold text-gray-900">Filtros</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <input
            type="text"
            placeholder="Buscar por nome..."
            defaultValue={filters.search || ''}
            onChange={(e) =>
              handleFilterChange({
                ...filters,
                search: e.target.value || undefined,
              })
            }
            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {/* Material Type Filter */}
          <select
            value={filters.material_type || ''}
            onChange={(e) =>
              handleFilterChange({
                ...filters,
                material_type: e.target.value || undefined,
              })
            }
            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos os tipos</option>
            <option value="wood">Madeira</option>
            <option value="metal">Metal</option>
            <option value="plastic">Plástico</option>
            <option value="fabric">Tecido</option>
            <option value="leather">Couro</option>
            <option value="glass">Vidro</option>
            <option value="composite">Composto</option>
            <option value="other">Outro</option>
          </select>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Carregando materiais...</p>
          </div>
        </div>
      ) : materials.length === 0 ? (
        /* Empty State */
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">Nenhum material encontrado</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Criar Primeiro Material
          </button>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="border rounded overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900">
                    Nome
                  </th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900">
                    Tipo
                  </th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900">
                    Custo/Unidade
                  </th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900">
                    Unidade
                  </th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900">
                    Ativo
                  </th>
                  <th className="px-4 py-2 text-center text-sm font-semibold text-gray-900">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {materials.map((material) => (
                  <tr key={material.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm text-gray-900">{material.name}</td>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      <span className="px-2 py-1 bg-gray-100 rounded text-xs">
                        {material.material_type}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      R$ {Number(material.cost_per_unit).toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      {material.unit_of_measure}
                    </td>
                    <td className="px-4 py-2 text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          material.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {material.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-center text-sm space-x-2">
                      <button
                        onClick={() => setEditingId(material.id)}
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(material.id)}
                        className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                      >
                        Deletar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {meta && meta.pages > 1 && (
            <div className="flex justify-center items-center gap-4 py-4">
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                «
              </button>
              <button
                onClick={() => setPage(page - 1)}
                disabled={!meta.hasPreviousPage}
                className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                ‹ Anterior
              </button>
              <span className="text-sm text-gray-600">
                Página {page} de {meta.pages}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={!meta.hasNextPage}
                className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                Próximo ›
              </button>
              <button
                onClick={() => setPage(meta.pages)}
                disabled={page === meta.pages}
                className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                »
              </button>
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full m-4">
            <div className="p-6 text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Confirmar deleção
              </h3>
              <p className="text-gray-600 mb-6">
                Você tem certeza que deseja deletar este material? Esta ação não pode ser
                desfeita.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                >
                  {isDeleting ? 'Deletando...' : 'Deletar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
