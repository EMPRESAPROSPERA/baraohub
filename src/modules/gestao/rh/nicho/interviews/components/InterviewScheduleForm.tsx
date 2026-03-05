import { useState, useEffect } from 'react';

interface InterviewScheduleFormProps {
  candidateId: string;
  scheduledInterviewId?: string;
  onSave: (data: any) => Promise<void>;
  onCancel: () => void;
}

/**
 * Formulário para agendar/reagendar entrevista
 */
export function InterviewScheduleForm({
  candidateId,
  scheduledInterviewId,
  onSave,
  onCancel,
}: InterviewScheduleFormProps) {
  const [formData, setFormData] = useState({
    interviewer_id: '',
    scheduled_date: '',
    location: '',
    interview_type: 'in_person',
    notes: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.interviewer_id) {
      newErrors.interviewer_id = 'Entrevistador é obrigatório';
    }

    if (!formData.scheduled_date) {
      newErrors.scheduled_date = 'Data e hora são obrigatórias';
    }

    if (!formData.location.trim()) {
      newErrors.location = 'Local é obrigatório';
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
        candidate_id: candidateId,
        ...formData,
      };

      await onSave(dataToSend);
    } catch (error) {
      console.error('Form submission error:', error);
      setErrors({
        submit: (error as Error).message || 'Erro ao salvar',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errors.submit && (
        <div className="bg-red-50 border border-red-200 rounded p-3">
          <p className="text-red-800 text-sm">{errors.submit}</p>
        </div>
      )}

      {/* Interviewer */}
      <div>
        <label htmlFor="interviewer_id" className="block text-sm font-semibold text-gray-900 mb-1">
          Entrevistador *
        </label>
        <select
          id="interviewer_id"
          name="interviewer_id"
          value={formData.interviewer_id}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.interviewer_id ? 'border-red-500' : ''
          }`}
        >
          <option value="">Selecione um entrevistador</option>
          <option value="interviewer-1">João Silva (Entrevistador)</option>
          <option value="interviewer-2">Maria Santos (Entrevistadora)</option>
          <option value="interviewer-3">Carlos Oliveira (Entrevistador)</option>
        </select>
        {errors.interviewer_id && (
          <p className="text-red-600 text-sm mt-1">{errors.interviewer_id}</p>
        )}
      </div>

      {/* Scheduled Date & Time */}
      <div>
        <label htmlFor="scheduled_date" className="block text-sm font-semibold text-gray-900 mb-1">
          Data e Hora *
        </label>
        <input
          type="datetime-local"
          id="scheduled_date"
          name="scheduled_date"
          value={formData.scheduled_date}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.scheduled_date ? 'border-red-500' : ''
          }`}
        />
        {errors.scheduled_date && (
          <p className="text-red-600 text-sm mt-1">{errors.scheduled_date}</p>
        )}
      </div>

      {/* Location */}
      <div>
        <label htmlFor="location" className="block text-sm font-semibold text-gray-900 mb-1">
          Local *
        </label>
        <input
          type="text"
          id="location"
          name="location"
          value={formData.location}
          onChange={handleChange}
          placeholder="ex: Sala 1, Videoconferência, etc"
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.location ? 'border-red-500' : ''
          }`}
        />
        {errors.location && (
          <p className="text-red-600 text-sm mt-1">{errors.location}</p>
        )}
      </div>

      {/* Interview Type */}
      <div>
        <label htmlFor="interview_type" className="block text-sm font-semibold text-gray-900 mb-1">
          Tipo de Entrevista
        </label>
        <select
          id="interview_type"
          name="interview_type"
          value={formData.interview_type}
          onChange={handleChange}
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="phone">Telefone</option>
          <option value="video">Vídeo</option>
          <option value="in_person">Presencial</option>
        </select>
      </div>

      {/* Notes */}
      <div>
        <label htmlFor="notes" className="block text-sm font-semibold text-gray-900 mb-1">
          Notas (opcional)
        </label>
        <textarea
          id="notes"
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Adicione notas sobre a entrevista"
          rows={3}
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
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
          {isSubmitting ? 'Salvando...' : scheduledInterviewId ? 'Atualizar' : 'Agendar'}
        </button>
      </div>
    </form>
  );
}
