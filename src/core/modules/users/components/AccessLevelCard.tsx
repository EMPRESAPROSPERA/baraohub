/**
 * Card Visual de Nível de Acesso
 * Exibe informações do nível com ações
 */

import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
  Edit, 
  GripVertical, 
  Power, 
  PowerOff, 
  Shield,
  Users
} from 'lucide-react';
import type { AccessLevelWithStats } from '../hooks/useAccessLevelManagement';

interface AccessLevelCardProps {
  level: AccessLevelWithStats;
  onEdit: (level: AccessLevelWithStats) => void;
  onToggleActive?: (id: number, isActive: boolean) => void;
  draggable?: boolean;
}

export function AccessLevelCard({ 
  level, 
  onEdit, 
  onToggleActive,
  draggable = false 
}: AccessLevelCardProps) {
  const colorStyle = level.color || '#6b7280';
  
  return (
    <Card 
      className="group relative overflow-hidden hover:shadow-lg transition-all duration-200 border-l-4"
      style={{ borderLeftColor: colorStyle }}
    >
      {/* Drag Handle */}
      {draggable && (
        <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 transition-opacity cursor-grab">
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
      )}

      <div className="p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Level Number with Color */}
            <div 
              className="h-12 w-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md flex-shrink-0"
              style={{ backgroundColor: colorStyle }}
            >
              {level.id}
            </div>
            
            {/* Level Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-semibold truncate">
                  {level.name}
                </h3>
                {level.is_system && (
                  <Badge variant="secondary" className="text-xs gap-1">
                    <Shield className="w-3 h-3" />
                    Sistema
                  </Badge>
                )}
                {!level.is_active && (
                  <Badge variant="destructive" className="text-xs">
                    Inativo
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                {level.description || 'Sem descrição'}
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium">{level.user_count || 0}</span>
            <span className="text-muted-foreground">
              {level.user_count === 1 ? 'usuário' : 'usuários'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2 border-t">
          <Button
            onClick={() => onEdit(level)}
            variant="outline"
            size="sm"
            className="gap-2 flex-1"
          >
            <Edit className="w-4 h-4" />
            Editar
          </Button>
          
          {onToggleActive && !level.is_system && (
            <Button
              onClick={() => onToggleActive(level.id, !level.is_active)}
              variant={level.is_active ? "outline" : "default"}
              size="sm"
              className="gap-2"
            >
              {level.is_active ? (
                <>
                  <PowerOff className="w-4 h-4" />
                  Desativar
                </>
              ) : (
                <>
                  <Power className="w-4 h-4" />
                  Ativar
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Subtle gradient overlay */}
      <div 
        className="absolute top-0 right-0 w-32 h-32 opacity-5 blur-3xl pointer-events-none"
        style={{ backgroundColor: colorStyle }}
      />
    </Card>
  );
}

