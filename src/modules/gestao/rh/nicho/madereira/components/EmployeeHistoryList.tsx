import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  AlertTriangle,
  Award,
  Calendar,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Paperclip,
  Plus,
  Trash2,
  TrendingUp,
  UserX,
} from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/core/ui/library/alert-dialog';
import {
  EmployeeHistoryEntry,
  useDeleteEmployeeHistory,
  useEmployeeHistory,
} from '../hooks/useEmployeeHistory';
import { EmployeeHistoryForm } from './EmployeeHistoryForm';

interface EmployeeHistoryListProps {
  employeeId: string;
  companyId: string;
}

const entryTypeConfig = {
  advertencia: { icon: AlertTriangle, label: 'Advertência', color: 'text-red-500 bg-red-50' },
  atraso: { icon: Clock, label: 'Atraso', color: 'text-orange-500 bg-orange-50' },
  falta: { icon: UserX, label: 'Falta', color: 'text-red-500 bg-red-50' },
  premiacao: { icon: Award, label: 'Perda de Gamificação', color: 'text-green-500 bg-green-50' },
  promocao: { icon: TrendingUp, label: 'Promoção', color: 'text-blue-500 bg-blue-50' },
  ferias: { icon: Calendar, label: 'Férias', color: 'text-purple-500 bg-purple-50' },
  afastamento: { icon: UserX, label: 'Afastamento', color: 'text-gray-500 bg-gray-50' },
  treinamento: { icon: GraduationCap, label: 'Treinamento', color: 'text-indigo-500 bg-indigo-50' },
  avaliacao: { icon: FileText, label: 'Avaliação', color: 'text-cyan-500 bg-cyan-50' },
  observacao: { icon: FileText, label: 'Observação', color: 'text-gray-500 bg-gray-50' },
};

const severityConfig = {
  baixa: { label: 'Baixa', color: 'bg-blue-100 text-blue-800' },
  media: { label: 'Média', color: 'bg-yellow-100 text-yellow-800' },
  alta: { label: 'Alta', color: 'bg-orange-100 text-orange-800' },
  critica: { label: 'Crítica', color: 'bg-red-100 text-red-800' },
};

export const EmployeeHistoryList = ({ employeeId, companyId }: EmployeeHistoryListProps) => {
  const [formOpen, setFormOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: history, isLoading } = useEmployeeHistory(employeeId, companyId);
  const deleteMutation = useDeleteEmployeeHistory(employeeId);

  const handleDelete = async () => {
    if (deleteId) {
      await deleteMutation.mutateAsync(deleteId);
      setDeleteId(null);
    }
  };

  const renderEntry = (entry: EmployeeHistoryEntry) => {
    const config = entryTypeConfig[entry.entry_type];
    const Icon = config.icon;

    return (
      <Card key={entry.id} className="relative">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div className={`p-2 rounded-lg ${config.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <CardTitle className="text-base">{entry.title}</CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {config.label}
                  </Badge>
                  {entry.severity && (
                    <Badge className={severityConfig[entry.severity].color}>
                      {severityConfig[entry.severity].label}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(entry.event_date), "dd 'de' MMMM 'de' yyyy", {
                    locale: ptBR,
                  })}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleteId(entry.id)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        {(entry.description || (entry.attachments && entry.attachments.length > 0)) && (
          <CardContent className="pt-0">
            {entry.description && (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap mb-3">
                {entry.description}
              </p>
            )}
            
            {entry.attachments && entry.attachments.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Anexos ({entry.attachments.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {entry.attachments.map((url: string, idx: number) => {
                    const fileName = url.split('/').pop() || `Arquivo ${idx + 1}`;
                    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
                    
                    return (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted/80 rounded-md text-xs transition-colors group"
                      >
                        {isImage ? (
                          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        ) : (
                          <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                        <span className="max-w-[200px] truncate">{fileName}</span>
                        <Download className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    );
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Carregando histórico...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Histórico do Funcionário</h3>
          <p className="text-sm text-muted-foreground">
            Registro completo de eventos, ocorrências e marcos importantes
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Entrada
        </Button>
      </div>

      {!history || history.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum registro no histórico</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Adicione advertências, premiações, treinamentos e mais
            </p>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Primeira Entrada
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {history.map(renderEntry)}
        </div>
      )}

      <EmployeeHistoryForm
        employeeId={employeeId}
        companyId={companyId}
        open={formOpen}
        onOpenChange={setFormOpen}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover esta entrada do histórico? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
