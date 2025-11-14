import { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/core/ui/library/dialog';
import { EmployeeHistoryFormData, useAddEmployeeHistory } from '../hooks/useEmployeeHistory';

interface EmployeeHistoryFormProps {
  employeeId: string;
  companyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const entryTypeLabels = {
  advertencia: 'Advertência',
  atraso: 'Atraso',
  falta: 'Falta',
  premiacao: 'Premiação',
  promocao: 'Promoção',
  ferias: 'Férias',
  afastamento: 'Afastamento',
  treinamento: 'Treinamento',
  avaliacao: 'Avaliação',
  observacao: 'Observação',
};

const severityLabels = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  critica: 'Crítica',
};

export const EmployeeHistoryForm = ({
  employeeId,
  companyId,
  open,
  onOpenChange,
}: EmployeeHistoryFormProps) => {
  const [formData, setFormData] = useState<EmployeeHistoryFormData>({
    entry_type: 'observacao',
    title: '',
    description: '',
    event_date: new Date().toISOString().split('T')[0],
  });

  const addMutation = useAddEmployeeHistory(employeeId, companyId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addMutation.mutateAsync(formData);
    onOpenChange(false);
    setFormData({
      entry_type: 'observacao',
      title: '',
      description: '',
      event_date: new Date().toISOString().split('T')[0],
    });
  };

  const showSeverity = ['advertencia', 'atraso', 'falta'].includes(formData.entry_type);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Adicionar ao Histórico</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="entry_type">Tipo de Entrada</Label>
              <Select
                value={formData.entry_type}
                onValueChange={(value) =>
                  setFormData({ ...formData, entry_type: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(entryTypeLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="event_date">Data do Evento</Label>
              <Input
                id="event_date"
                type="date"
                value={formData.event_date}
                onChange={(e) =>
                  setFormData({ ...formData, event_date: e.target.value })
                }
                required
              />
            </div>
          </div>

          {showSeverity && (
            <div className="space-y-2">
              <Label htmlFor="severity">Gravidade</Label>
              <Select
                value={formData.severity}
                onValueChange={(value) =>
                  setFormData({ ...formData, severity: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a gravidade" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(severityLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="Ex: Atraso de 15 minutos"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Descreva os detalhes do evento..."
              rows={4}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
