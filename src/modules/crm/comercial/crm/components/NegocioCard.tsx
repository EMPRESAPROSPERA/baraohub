
import React from 'react';
import { Calendar, DollarSign, User, Check, Square, Share2 } from 'lucide-react';
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Negocio } from '../hooks/useNegocios';
import { formatCurrency } from '../utils/formatters';

interface NegocioCardProps {
  negocio: Negocio;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
}

export const NegocioCard = ({ 
  negocio, 
  isSelectionMode = false,
  isSelected = false,
  onToggleSelection
}: NegocioCardProps) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    }
  };


  const handleSelectionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSelection?.();
  };

  return (
    <div className={`p-4 border border-white/20 rounded-xl bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300 cursor-pointer mp-hover-lift ${
      isSelected ? 'ring-2 ring-blue-500 bg-blue-50/30' : ''
    }`}>
      <div className="space-y-3">
        {/* Header com seleção */}
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-2 flex-1">
            {isSelectionMode && (
              <Button
                size="sm"
                variant="ghost"
                className={`h-6 w-6 p-0 rounded-full flex-shrink-0 ${
                  isSelected 
                    ? 'bg-blue-500 hover:bg-blue-600 text-white' 
                    : 'bg-white/80 hover:bg-background dark:bg-background text-gray-600'
                }`}
                onClick={handleSelectionClick}
              >
                {isSelected ? <Check className="h-3 w-3" /> : <Square className="h-3 w-3" />}
              </Button>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm text-foreground dark:text-foreground dark:text-white line-clamp-2">
                {negocio.title}
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Badge className={getPriorityColor(negocio.priority)} variant="secondary">
              {negocio.priority}
            </Badge>
          </div>
        </div>

        {/* Empresa */}
        {negocio.companies?.name && (
          <div className="flex items-center gap-2">
            <User className="h-3 w-3 mp-text-soft" />
            <span className="text-xs mp-text-soft truncate">{negocio.companies.name}</span>
          </div>
        )}

        {/* Valor */}
        {negocio.value > 0 && (
          <div className="flex items-center gap-2">
            <DollarSign className="h-3 w-3 text-green-600" />
            <span className="text-sm font-semibold text-green-600">
              {formatCurrency(negocio.value)}
            </span>
          </div>
        )}

        {/* Data estimada */}
        {negocio.estimated_close_date && (
          <div className="flex items-center gap-2">
            <Calendar className="h-3 w-3 mp-text-soft" />
            <span className="text-xs mp-text-soft">
              {new Date(negocio.estimated_close_date).toLocaleDateString('pt-BR')}
            </span>
          </div>
        )}

        {/* Responsável */}
        {negocio.assigned_user && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-r from-mp-lavender to-mp-pastel-blue rounded-full flex items-center justify-center">
                <span className="text-xs text-white font-medium">
                  {negocio.assigned_user.first_name?.[0] ?? 'U'}
                </span>
              </div>
              <span className="text-xs mp-text-soft">
                {negocio.assigned_user.first_name} {negocio.assigned_user.last_name}
              </span>
            </div>
            {!isSelectionMode && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Compartilhar"
              >
                <Share2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
