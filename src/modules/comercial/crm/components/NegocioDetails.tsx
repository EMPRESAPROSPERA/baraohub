
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { 
  Building2, 
  DollarSign, 
  Calendar, 
  User,
  Clock,
  Target,
  Phone,
  Edit,
  Trash2
} from 'lucide-react';
import { DealActionsPanel } from './deal/DealActionsPanel';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface NegocioDetailsProps {
  negocio: {
    id: string;
    title: string;
    description?: string;
    value?: number;
    stage?: string;
    priority?: string;
    estimated_close_date?: string;
    actual_close_date?: string;
    created_at: string;
    updated_at: string;
    company?: {
      id: string;
      name: string;
      email?: string;
      phone?: string;
      document?: string;
    };
    profiles_negocios_assigned_toToprofiles?: {
      first_name: string;
      last_name: string;
      email?: string;
    };
    profiles_negocios_created_byToprofiles?: {
      first_name: string;
      last_name: string;
      email?: string;
    };
  };
  onEdit?: (negocio: any) => void;
  onDelete?: (negocioId: string) => void;
  isEditMode?: boolean;
}

export const NegocioDetails: React.FC<NegocioDetailsProps> = ({ 
  negocio, 
  onEdit, 
  onDelete,
  isEditMode = false
}) => {
  return (
    <div className="space-y-6">
      {/* Action Buttons - Apenas se não estiver em modo de edição */}
      {!isEditMode && (
        <div className="flex gap-2 justify-end border-b pb-4">
          {onEdit && (
            <Button
              onClick={() => onEdit(negocio)}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Editar
            </Button>
          )}
          
          {onDelete && (
            <Button
              onClick={() => onDelete(negocio.id)}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Deletar
            </Button>
          )}
        </div>
      )}

      {/* Edit Mode Indicator */}
      {isEditMode && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <p className="text-blue-800 font-medium">Modo de Edição Ativo</p>
          <p className="text-blue-600 text-sm">Você pode editar as informações do negócio abaixo.</p>
        </div>
      )}

      {/* Header Card - Basic Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <CardTitle className="text-2xl flex items-center gap-3">
                <Building2 className="h-6 w-6" />
                {negocio.title}
              </CardTitle>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {negocio.company && (
                  <span className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {negocio.company.name}
                  </span>
                )}
                
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Criado em {format(new Date(negocio.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                </span>
              </div>
            </div>

            <div className="text-right space-y-2">
              <Badge 
                variant="secondary" 
                className="text-sm px-3 py-1"
              >
                {negocio.stage || 'Lead'}
              </Badge>
              
              {negocio.value && (
                <div className="flex items-center gap-1 text-lg font-bold">
                  <DollarSign className="h-5 w-5" />
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  }).format(Number(negocio.value))}
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Responsável */}
            <div>
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Responsável</h4>
              <div className="space-y-1">
                <p className="font-medium">
                  {negocio.profiles_negocios_assigned_toToprofiles?.first_name} {negocio.profiles_negocios_assigned_toToprofiles?.last_name}
                </p>
                {negocio.profiles_negocios_assigned_toToprofiles?.email && (
                  <p className="text-sm text-muted-foreground">
                    {negocio.profiles_negocios_assigned_toToprofiles.email}
                  </p>
                )}
              </div>
            </div>

            {/* Criado por */}
            <div>
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Criado por</h4>
              <div className="space-y-1">
                <p className="font-medium">
                  {negocio.profiles_negocios_created_byToprofiles?.first_name} {negocio.profiles_negocios_created_byToprofiles?.last_name}
                </p>
                {negocio.profiles_negocios_created_byToprofiles?.email && (
                  <p className="text-sm text-muted-foreground">
                    {negocio.profiles_negocios_created_byToprofiles.email}
                  </p>
                )}
              </div>
            </div>

            {/* Prioridade */}
            <div>
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Prioridade</h4>
              <Badge 
                variant={
                  negocio.priority === 'high' ? 'destructive' : 
                  negocio.priority === 'medium' ? 'default' : 
                  'secondary'
                }
              >
                {negocio.priority === 'high' ? 'Alta' : 
                 negocio.priority === 'medium' ? 'Média' : 'Baixa'}
              </Badge>
            </div>

            {/* Previsão de Fechamento */}
            {negocio.estimated_close_date && (
              <div>
                <h4 className="font-medium text-sm text-muted-foreground mb-2">
                  Previsão de Fechamento
                </h4>
                <p className="flex items-center gap-1">
                  <Target className="h-4 w-4" />
                  {format(new Date(negocio.estimated_close_date), 'dd/MM/yyyy', { locale: ptBR })}
                </p>
              </div>
            )}
          </div>

          {/* Descrição */}
          {negocio.description && (
            <div className="mt-6 pt-6 border-t">
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Descrição</h4>
              <p className="text-sm leading-relaxed p-4 bg-muted/50 rounded-lg">
                {negocio.description}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deal Actions Panel */}
      <DealActionsPanel
        dealId={negocio.id}
        dealTitle={negocio.title}
        dealValue={negocio.value}
        companyName={negocio.company?.name}
      />
    </div>
  );
};
