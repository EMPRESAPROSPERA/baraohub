import { useState } from 'react';
import { useInterviewSchedules } from '../hooks/useInterviewSchedules';
import { InterviewScheduleForm } from './InterviewScheduleForm';

/**
 * Componente de listagem de agendamentos de entrevista com CRUD completo
 */
export function InterviewList() {
  const {
    schedules,
    meta,
    isLoading,
    error,
    page,
    setPage,
    filters,
    setFilters,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    isCreating,
    isDeleting,
  } = useInterviewSchedules();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [editingData, setEditingData] = useState<any>(null);

  const handleCreate = async (data: any) => {
    try {
      await createSchedule(data);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to create schedule:', err);
      alert(`Erro ao criar agendamento: ${(err as Error).message}`);
    }
  };

  const handleUpdate = async (data: any) => {
    try {
      if (editingId) {
        await updateSchedule({ id: editingId, data });
        setEditingId(null);
        setEditingData(null);
      }
    } catch (err) {
      console.error('Failed to update schedule:', err);
      alert(`Erro ao atualizar agendamento: ${(err as Error).message}`);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSchedule(id);
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete schedule:', err);
      alert(`Erro ao deletar agendamento: ${(err as Error).message}`);
    }
  };

  const handleEdit = (schedule: any) => {
    setEditingId(schedule.id);
    setEditingData(schedule);
  };

  const handleFilterChange = (newFilters: any) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleCancel = () => {
    if (editingId) {
      setEditingId(null);
      setEditingData(null);
    } else {
      setShowForm(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'NO_SHOW':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded p-4">
        <h3 className="text-red-800 font-semibold">Erro ao carregar agendamentos</h3>
        <p className="text-red-700">{(error as Error).message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Agendamentos de Entrevista</h1>
        <button
          onClick={() => setShowForm(true)}
          disabled={isCreating}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          + Novo Agendamento
        </button>
      </div>

      {/* Create/Edit Form Modal */}
      {(showForm || editingId) && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full m-4">
            <div className="border-b p-4 flex justify-between items-center">
              <h2 className="text-xl font-semibold">
                {editingId ? 'Reagendar Entrevista' : 'Novo Agendamento'}
              </h2>
              <button
                onClick={handleCancel}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <InterviewScheduleForm
                candidateId={editingData?.candidate_id || ''}
                scheduledInterviewId={editingData?.id}
                onSave={editingId ? handleUpdate : handleCreate}
                onCancel={handleCancel}
              />
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-4 items-end">
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-1">
            Status
          </label>
          <select
            value={filters.status || ''}
            onChange={(e) =>
              handleFilterChange({
                ...filters,
                status: e.target.value || undefined,
              })
            }
            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos</option>
            <option value="SCHEDULED">Agendado</option>
            <option value="IN_PROGRESS">Em Andamento</option>
            <option value="COMPLETED">Concluído</option>
            <option value="CANCELLED">Cancelado</option>
            <option value="NO_SHOW">Não Compareceu</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-1">
            Entrevistador
          </label>
          <input
            type="text"
            placeholder="ID do entrevistador"
            value={filters.interviewer_id || ''}
            onChange={(e) =>
              handleFilterChange({
                ...filters,
                interviewer_id: e.target.value || undefined,
              })
            }
            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border rounded">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Candidato
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Entrevistador
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Data e Hora
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Local
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Tipo
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Status
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  Carregando...
                </td>
              </tr>
            ) : schedules.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  Nenhum agendamento encontrado
                </td>
              </tr>
            ) : (
              schedules.map((schedule: any) => (
                <tr key={schedule.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {schedule.candidate_id}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {schedule.interviewer_id}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {formatDate(schedule.scheduled_date)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {schedule.location}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {schedule.interview_type === 'phone' && '☎️ Telefone'}
                    {schedule.interview_type === 'video' && '📹 Vídeo'}
                    {schedule.interview_type === 'in_person' && '🏢 Presencial'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(
                        schedule.status,
                      )}`}
                    >
                      {schedule.status === 'SCHEDULED' && 'Agendado'}
                      {schedule.status === 'IN_PROGRESS' && 'Em Andamento'}
                      {schedule.status === 'COMPLETED' && 'Concluído'}
                      {schedule.status === 'CANCELLED' && 'Cancelado'}
                      {schedule.status === 'NO_SHOW' && 'Não Compareceu'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm space-x-2">
                    {(schedule.status === 'SCHEDULED' ||
                      schedule.status === 'IN_PROGRESS') && (
                      <button
                        onClick={() => handleEdit(schedule)}
                        disabled={isDeleting}
                        className="px-3 py-1 bg-blue-100 text-blue-800 rounded hover:bg-blue-200 disabled:opacity-50"
                      >
                        Reagendar
                      </button>
                    )}
                    {schedule.status === 'SCHEDULED' && (
                      <button
                        onClick={() => setDeleteConfirm(schedule.id)}
                        disabled={isDeleting}
                        className="px-3 py-1 bg-red-100 text-red-800 rounded hover:bg-red-200 disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta && meta.pages > 1 && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">
            Página {meta.page} de {meta.pages} ({meta.total} total)
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(1)}
              disabled={!meta.hasPreviousPage}
              className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              ⬅️ Primeira
            </button>
            <button
              onClick={() => setPage(meta.page - 1)}
              disabled={!meta.hasPreviousPage}
              className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              ← Anterior
            </button>
            <button
              onClick={() => setPage(meta.page + 1)}
              disabled={!meta.hasNextPage}
              className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              Próxima →
            </button>
            <button
              onClick={() => setPage(meta.pages)}
              disabled={!meta.hasNextPage}
              className="px-3 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              Última ➡️
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full m-4 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Cancelar Agendamento?
            </h2>
            <p className="text-gray-600 mb-6">
              Tem certeza que deseja cancelar este agendamento? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 border rounded text-gray-800 hover:bg-gray-50"
              >
                Não, Manter
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
              >
                Sim, Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
