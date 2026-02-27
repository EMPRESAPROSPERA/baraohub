/**
 * Card moderno de negócio para o Kanban
 * Replicado do mp-consorcio e adaptado para Baron Hub com design tokens
 */

import React, { useState } from 'react';
import { Card } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Calendar, Check, DollarSign, Loader2, Trash2 } from 'lucide-react';
import { Negocio } from '../../services/negociosService';
import { formatCurrency } from '../../utils/formatters';
import { getStageColor } from '../../utils/stageUtils';
import { mapColorToToken } from '@/modules/comercial/crm/utils/colorMappings';

interface ModernNegocioCardProps {
  negocio: Negocio;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
  onViewDetails?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isUpdating?: boolean;
  pendingStage?: string;
  stageColor?: string;
}

export const ModernNegocioCard = ({ 
  negocio,
  isSelectionMode = false,
  isSelected = false,
  onToggleSelection,
  onViewDetails,
  onEdit,
  onDelete,
  isUpdating = false,
  pendingStage,
  stageColor
}: ModernNegocioCardProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const displayStage = pendingStage || negocio.stage;

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.();
  };

  const handleSelectionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSelection?.();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short'
    });
  };

  const getStageColorValue = (stage?: string) => {
    if (!stage) return mapColorToToken('#6B7280'); // Default to muted-foreground
    const hexColor = getStageColor(stage);
    return mapColorToToken(hexColor);
  };

  const cardColor = stageColor || getStageColorValue(displayStage);

  return (
    <Card 
      className={`
        bg-[--color-card] rounded-lg shadow-sm border border-[--color-border]
        transition-all duration-200 cursor-pointer
        relative group hover:shadow-md
        ${isUpdating ? 'opacity-75' : ''}
        ${isSelected ? 'ring-2 ring-[--color-primary] bg-[--color-primary]/10' : ''}
      `}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onViewDetails}
    >
      {/* Barra colorida no topo */}
      <div 
        className="absolute top-0 left-0 right-0 h-1 rounded-t-lg"
        style={{ backgroundColor: cardColor }}
      ></div>

      {/* Loading Indicator */}
      {isUpdating && (
        <div className="absolute top-3 right-3 z-10">
          <Loader2 className="h-4 w-4 animate-spin text-[--color-primary]" />
        </div>
      )}

      {/* Selection Mode */}
      {isSelectionMode && (
        <div className="absolute top-3 left-3 z-10">
          <Button
            size="sm"
            variant="ghost"
            className={`h-5 w-5 p-0 rounded-full ${
              isSelected 
                ? 'bg-[--color-primary] hover:bg-[--color-primary]/90 text-white' 
                : 'bg-[--color-card] border border-[--color-border] hover:bg-[--color-muted]'
            }`}
            onClick={handleSelectionClick}
          >
            {isSelected && <Check className="h-3 w-3" />}
          </Button>
        </div>
      )}

      {/* Conteúdo Principal */}
      <div className="p-4 space-y-3">
        {/* Título e Ações */}
        <div className="flex items-start justify-between">
          <h3 className="font-semibold text-[--color-foreground] text-sm leading-tight line-clamp-2 flex-1 pr-2">
            {negocio.title || 'Sem título'}
          </h3>
          {!isSelectionMode && !isUpdating && (
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 text-[--color-muted-foreground] hover:text-[--color-destructive]"
                onClick={handleDeleteClick}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>

        {/* Data */}
        {negocio.created_at && (
          <div className="flex items-center gap-2 text-xs text-[--color-muted-foreground]">
            <Calendar className="h-3 w-3" />
            <span>{formatDate(negocio.created_at)}</span>
          </div>
        )}

        {/* Barra de Progresso */}
        <div className="w-full bg-[--color-muted] rounded-full h-1.5">
          <div 
            className="h-1.5 rounded-full transition-all duration-300"
            style={{ 
              backgroundColor: cardColor,
              width: displayStage === 'Lead' ? '20%' : 
                     displayStage === 'ATENDIMENTO' ? '40%' :
                     displayStage === 'PROPOSTA' ? '60%' :
                     displayStage === 'NEGOCIACAO/FOLLOWUP' ? '80%' :
                     displayStage === 'GANHO' ? '100%' : '10%'
            }}
          ></div>
        </div>

        {/* Avatar e Valor */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-r from-[--color-primary] to-[--color-primary]/80 rounded-full flex items-center justify-center text-white text-xs font-semibold">
              {negocio.title?.charAt(0)?.toUpperCase() || 'N'}
            </div>
            <span className="text-xs text-[--color-muted-foreground] truncate max-w-[80px]">
              {negocio.companies?.name || 'Cliente'}
            </span>
          </div>
          
          {/* Valor */}
          {negocio.value && negocio.value > 0 && (
            <div className="flex items-center gap-1">
              <DollarSign className="h-3 w-3 text-[--color-success]" />
              <span className="font-semibold text-[--color-success] text-xs">
                {formatCurrency(negocio.value)}
              </span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

