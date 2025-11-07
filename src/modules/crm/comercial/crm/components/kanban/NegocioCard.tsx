
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { DollarSign, User, Loader2, Tag, Trash2, Check, Phone } from 'lucide-react';
import { Negocio } from '../../hooks/useNegocios';
import { formatCurrency } from '../../utils/formatters';
import { getStageColor, getStatusColor, getStageLabel } from '../../utils/stageUtils';

interface NegocioCardProps {
  negocio: Negocio;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
  onViewDetails?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isUpdating?: boolean;
  pendingStage?: string;
}

export const NegocioCard = ({ 
  negocio,
  isSelectionMode = false,
  isSelected = false,
  onToggleSelection,
  onViewDetails,
  onEdit,
  onDelete,
  isUpdating = false,
  pendingStage
}: NegocioCardProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();

  const displayStage = pendingStage || negocio.stage;



  const getTagColor = (tag: string) => {
    const colors = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#06B6D4', '#84CC16'];
    const hash = tag.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    return colors[Math.abs(hash) % colors.length];
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.();
  };

  const handleSelectionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSelection?.();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <Card 
      className={`
        bg-white/70 backdrop-blur-sm rounded-lg p-3 shadow 
        border-l-4 ${getStageColor(displayStage)} 
        transition-all duration-300 cursor-pointer min-h-[120px] 
        relative group 
        ${isUpdating ? 'opacity-75 scale-98' : 'hover:shadow-lg hover:scale-105'}
        ${isHovered && !isUpdating ? 'shadow-lg scale-105' : ''}
        ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50/30' : ''}
      `}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onViewDetails}
    >
      {/* Loading Indicator */}
      {isUpdating && (
        <div className="absolute top-2 right-2 z-10">
          <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
        </div>
      )}

      {/* Selection Mode */}
      {isSelectionMode && (
        <div className="absolute top-2 left-2 z-10">
          <Button
            size="sm"
            variant="ghost"
            className={`h-6 w-6 p-0 rounded-full ${
              isSelected 
                ? 'bg-blue-500 hover:bg-blue-600 text-white' 
                : 'bg-white/80 hover:bg-background dark:bg-background text-gray-600'
            }`}
            onClick={handleSelectionClick}
          >
            {isSelected ? <Check className="h-3 w-3" /> : null}
          </Button>
        </div>
      )}

      {/* Action Buttons - Horizontal Layout at Bottom Right */}
      {!isSelectionMode && (isHovered || isUpdating) && (
        <div className="absolute bottom-2 right-2 z-10 flex gap-1">
          {/* Phone Button */}
          <Button 
            size="sm" 
            variant="ghost"
            className={`h-6 w-6 p-0 bg-blue-500 hover:bg-blue-600 text-white transition-all ${
              isHovered && !isUpdating ? 'opacity-100 scale-110' : 'opacity-80'
            }`}
            onClick={() => navigate('/comercial/atendimento-live')}
            disabled={isUpdating}
            title="Iniciar Atendimento"
          >
            <Phone className="h-3 w-3" />
          </Button>

          {/* Delete Button */}
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 bg-red-500 hover:bg-red-600 text-white transition-all opacity-80 hover:opacity-100"
            onClick={handleDeleteClick}
            disabled={isUpdating}
            title="Excluir negócio"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      )}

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
        </div>
      </div>

      {/* Status with animation */}
      <div className="flex items-center gap-2 mb-2">
        <span 
          className={`h-2 w-2 rounded-full transition-all duration-300 ${getStatusColor(displayStage)}`} 
        />
        <span className={`text-xs transition-colors duration-300 ${
          isUpdating ? 'text-blue-600 font-medium' : 'text-gray-600'
        }`}>
          {getStageLabel(displayStage)}
          {isUpdating && ' (atualizando...)'}
        </span>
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
        <div className="flex items-center gap-1 mb-2">
          <User className="h-3 w-3 text-gray-400" />
          <span className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate">
            {negocio.assigned_user.first_name} {negocio.assigned_user.last_name}
          </span>
        </div>
      )}

      {/* Tags */}
      {negocio.companies?.tags && negocio.companies.tags.length > 0 && (
        <div className="flex items-start gap-1 mb-1">
          <Tag className="h-3 w-3 text-gray-400 mt-0.5" />
          <div className="flex flex-wrap gap-1 flex-1">
            {negocio.companies.tags.slice(0, 2).map((tag: string, index: number) => (
              <Badge
                key={index}
                variant="secondary"
                className="text-xs px-1 py-0"
                style={{ 
                  backgroundColor: getTagColor(tag) + '20',
                  color: getTagColor(tag),
                  fontSize: '9px'
                }}
              >
                {tag}
              </Badge>
            ))}
            {negocio.companies.tags.length > 2 && (
              <Badge variant="secondary" className="text-xs px-1 py-0" style={{ fontSize: '9px' }}>
                +{negocio.companies.tags.length - 2}
              </Badge>
            )}
          </div>
        </div>
      )}

      {/* Smooth Hover Effect Overlay */}
      <div className={`
        absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 
        rounded-lg transition-opacity duration-300 pointer-events-none
        ${isHovered && !isUpdating ? 'opacity-100' : 'opacity-0'}
      `} />
    </Card>
  );
};
