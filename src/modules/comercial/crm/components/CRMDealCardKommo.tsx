
import React, { useState } from 'react';
import { Card } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Phone, DollarSign, User } from 'lucide-react';
import { Negocio } from '../hooks/useNegocios';
import { useCreateConversationFromNegocio } from '../hooks/useCRMIntegration';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getStageColor, getStatusColor, getStageLabel } from '../utils/stageUtils';

interface CRMDealCardKommoProps {
  negocio: Negocio;
  onViewDetails: () => void;
  onCreateTask: () => void;
  onScheduleContact: () => void;
}

export const CRMDealCardKommo = ({ negocio, onViewDetails }: CRMDealCardKommoProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const createConversation = useCreateConversationFromNegocio();


  const handleStartConversation = (e: React.MouseEvent) => {
    e.stopPropagation();
    createConversation.mutate({
      negocioId: negocio.id,
      negocioTitle: negocio.title,
      funnelName: 'CRM',
      stageName: getStageLabel(negocio.stage),
      clientName: negocio.companies?.name || negocio.title,
      clientPhone: negocio.companies?.phone || '(00) 00000-0000',
      clientEmail: negocio.companies?.email
    });
  };


  return (
    <Card 
      className={`bg-white/70 backdrop-blur-sm rounded-lg p-3 shadow hover:shadow-lg border-l-4 ${getStageColor(negocio.stage)} transition-all duration-200 cursor-pointer min-h-[120px] relative group hover:scale-105`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onViewDetails}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-indigo-600 truncate">
            {negocio.companies?.name || negocio.title}
          </h3>
          <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">
            Negócio #{negocio.id.slice(-8).toUpperCase()}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-400">
            {formatDate(negocio.created_at)}
          </span>
          <Button 
            size="sm" 
            variant="ghost"
            className={`h-6 w-6 p-0 bg-blue-500 hover:bg-blue-600 text-white transition-all ${isHovered ? 'opacity-100 scale-110' : 'opacity-80'}`}
            onClick={handleStartConversation}
            disabled={createConversation.isPending}
            title="Iniciar Atendimento"
          >
            <Phone className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center gap-2 mb-2">
        <span className={`h-2 w-2 rounded-full ${getStatusColor(negocio.stage)}`} />
        <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">{getStageLabel(negocio.stage)}</span>
      </div>

      {/* Value */}
      {negocio.value && negocio.value > 0 && (
        <div className="flex items-center gap-1 mb-2">
          <DollarSign className="h-3 w-3 text-green-600" />
          <span className="text-xs font-semibold text-green-600">
            {formatCurrency(negocio.value)}
          </span>
        </div>
      )}

      {/* Assigned To */}
      {negocio.assigned_user && (
        <div className="flex items-center gap-1">
          <User className="h-3 w-3 text-gray-400" />
          <span className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate">
            {negocio.assigned_user.first_name} {negocio.assigned_user.last_name}
          </span>
        </div>
      )}

      {/* Hover Effect Overlay */}
      <div className={`absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg transition-opacity ${isHovered ? 'opacity-100' : 'opacity-0'}`} />
    </Card>
  );
};
