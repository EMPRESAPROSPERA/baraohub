import { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Paperclip, Upload, X } from 'lucide-react';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { EmployeeHistoryFormData, useAddEmployeeHistory, useFileUpload } from '../hooks/useEmployeeHistory';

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
  premiacao: 'Perda de Gamificação',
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
  const [files, setFiles] = useState<File[]>([]);

  const addMutation = useAddEmployeeHistory(employeeId, companyId);
  const { uploadFile, isUploading } = useFileUpload();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles([...files, ...newFiles]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Upload dos arquivos
    const uploadedUrls: string[] = [];
    for (const file of files) {
      const url = await uploadFile(file, companyId, employeeId);
      if (url) {
        uploadedUrls.push(url);
      }
    }

    const dataToSubmit = {
      ...formData,
      attachments: uploadedUrls.length > 0 ? uploadedUrls : undefined,
    };

    await addMutation.mutateAsync(dataToSubmit);
    
    // Reset form
    setFormData({
      entry_type: 'observacao',
      title: '',
      description: '',
      event_date: new Date().toISOString().split('T')[0],
    });
    setFiles([]);
    onOpenChange(false);
  };

  const showSeverity = ['advertencia', 'atraso', 'falta'].includes(formData.entry_type);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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
                  setFormData({ ...formData, entry_type: value as unknown })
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
                  setFormData({ ...formData, severity: value as unknown })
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

          <div className="space-y-2">
            <Label htmlFor="attachments">Anexos (PDFs, Imagens)</Label>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Input
                  id="attachments"
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  multiple
                  onChange={handleFileSelect}
                  className="cursor-pointer"
                />
                <Paperclip className="h-4 w-4 text-muted-foreground" />
              </div>
              
              {files.length > 0 && (
                <div className="space-y-1 mt-2">
                  <p className="text-sm text-muted-foreground">
                    {files.length} arquivo(s) selecionado(s)
                  </p>
                  {files.map((file, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-2 bg-muted rounded text-sm"
                    >
                      <span className="truncate flex-1">{file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={addMutation.isPending || isUploading}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={addMutation.isPending || isUploading || !formData.title.trim()}
            >
              {isUploading ? 'Enviando arquivos...' : addMutation.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
