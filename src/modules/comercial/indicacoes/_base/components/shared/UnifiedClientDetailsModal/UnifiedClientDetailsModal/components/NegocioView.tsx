import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { 
  Building2, 
  DollarSign, 
  Calendar, 
  User,
  Clock,
  Target
} from 'lucide-react';
import { DealActionsPanel } from '@/modules/comercial/crm/nicho/madereira/components/deal/DealActionsPanel';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/modules/comercial/indicacoes/_base/utils/formatters';
import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';

interface NegocioViewProps {
  negocio: Negocio;
  isEditMode: boolean;
  onFieldChange?: (field: string, value: any) => void;
}

export const NegocioView: React.FC<NegocioViewProps> = ({ 
  negocio, 
  isEditMode,
  onFieldChange
}) => {
  return (
    <div className="space-y-6">
      {/* Header Card - Basic Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <CardTitle className="text-2xl flex items-center gap-3">
                <Building2 className="h-6 w-6" />
                {isEditMode ? (
                  <Input
                    value={negocio.title}
                    onChange={(e) => onFieldChange?.('title', e.target.value)}
                    className="text-2xl font-bold border-0 p-0 h-auto bg-transparent focus-visible:ring-0"
                    placeholder="Título do negócio"
                  />
                ) : (
                  negocio.title
                )}
              </CardTitle>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {negocio.companies?.name && (
                  <span className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {negocio.companies.name}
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
                {typeof negocio.stage === 'string' ? negocio.stage : (negocio.stage as any)?.name || (negocio.stage as any)?.id || 'Lead'}
              </Badge>
              
              {(negocio.value || isEditMode) && (
                <div className="flex items-center gap-1 text-lg font-bold">
                  <DollarSign className="h-5 w-5" />
                  {isEditMode ? (
                    <Input
                      type="number"
                      value={negocio.value || ''}
                      onChange={(e) => onFieldChange?.('value', parseFloat(e.target.value) || null)}
                      className="text-lg font-bold border-0 p-0 h-auto bg-transparent focus-visible:ring-0 w-32"
                      placeholder="0,00"
                    />
                  ) : (
                    formatCurrency(Number(negocio.value))
                  )}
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
                  {negocio.assigned_user?.first_name} {negocio.assigned_user?.last_name}
                </p>
                {negocio.assigned_user?.email && (
                  <p className="text-sm text-muted-foreground">
                    {negocio.assigned_user.email}
                  </p>
                )}
              </div>
            </div>

            {/* Criado por */}
            <div>
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Criado por</h4>
              <div className="space-y-1">
                <p className="font-medium">
                  {negocio.created_by}
                </p>
              </div>
            </div>

            {/* Prioridade */}
            <div>
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Prioridade</h4>
              {isEditMode ? (
                <Select
                  value={negocio.priority || 'low'}
                  onValueChange={(value) => onFieldChange?.('priority', value)}
                >
                  <SelectTrigger className="w-full z-50">
                    <SelectValue placeholder="Selecione a prioridade" />
                  </SelectTrigger>
                  <SelectContent className="z-[60]">
                    <SelectItem value="low">Baixa</SelectItem>
                    <SelectItem value="medium">Média</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge 
                  variant={
                    negocio.priority === 'high' ? 'destructive' : 
                    negocio.priority === 'medium' ? 'default' : 
                    'secondary'
                  }
                >
                  {negocio.priority === 'high' ? 'Alta' : 
                   negocio.priority === 'medium' ? 'Média' : 
                   negocio.priority === 'urgent' ? 'Urgente' : 'Baixa'}
                </Badge>
              )}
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
          {(negocio.description || isEditMode) && (
            <div className="mt-6 pt-6 border-t">
              <h4 className="font-medium text-sm text-muted-foreground mb-2">Descrição</h4>
              {isEditMode ? (
                <Textarea
                  value={negocio.description || ''}
                  onChange={(e) => onFieldChange?.('description', e.target.value)}
                  placeholder="Descrição do negócio..."
                  className="min-h-[100px]"
                />
              ) : (
                <p className="text-sm leading-relaxed p-4 bg-muted/50 rounded-lg">
                  {negocio.description}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deal Actions Panel */}
      <DealActionsPanel
        dealId={negocio.id}
        dealTitle={negocio.title}
        dealValue={negocio.value}
        companyName={negocio.companies?.name}
      />
    </div>
  );
};
