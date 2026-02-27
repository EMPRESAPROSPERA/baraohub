import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { GripVertical, Lock, Shield } from 'lucide-react';
import { CustomRole } from '../hooks/useRoleManagement';
import { DragDropContext, Draggable, DropResult, Droppable } from '@hello-pangea/dnd';

const levelColumns = [
  { level: 0, label: 'N�vel 0 - SuperAdmin', color: 'purple', gradient: 'from-purple-600 to-pink-600' },
  { level: 1, label: 'N�vel 1 - Admin', color: 'red', gradient: 'from-red-500 to-orange-500' },
  { level: 2, label: 'N�vel 2 - Supervisor', color: 'blue', gradient: 'from-blue-500 to-cyan-500' },
  { level: 3, label: 'N�vel 3 - Marketing', color: 'pink', gradient: 'from-pink-500 to-rose-500' },
  { level: 4, label: 'N�vel 4 - Vendedor', color: 'green', gradient: 'from-green-500 to-emerald-500' },
  { level: 5, label: 'N�vel 5 - Parceiro', color: 'indigo', gradient: 'from-purple-500 to-indigo-500' },
  { level: 6, label: 'N�vel 6 - Indicador', color: 'orange', gradient: 'from-orange-500 to-yellow-500' },
  { level: 7, label: 'N�vel 7 - Sem Acesso', color: 'gray', gradient: 'from-gray-500 to-gray-600' },
];

interface RoleKanbanViewProps {
  roles: CustomRole[];
  onDragEnd: (result: DropResult) => void;
}

export const RoleKanbanView: React.FC<RoleKanbanViewProps> = ({
  roles,
  onDragEnd
}) => {
  const rolesByLevel = levelColumns.map(column => ({
    ...column,
    roles: roles.filter(r => r.access_level === column.level)
  }));

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-6">
        {rolesByLevel.map(column => (
          <div key={column.level} className="min-w-[300px] flex-shrink-0">
            <Card className="h-full border-2">
              <CardHeader className={`pb-3 bg-gradient-to-r ${column.gradient} text-white rounded-t-lg`}>
                <CardTitle className="text-sm font-semibold flex items-center justify-between">
                  <span>{column.label}</span>
                  <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                    {column.roles.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              
              <Droppable droppableId={`level-${column.level}`}>
                {(provided, snapshot) => (
                  <CardContent
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`
                      space-y-3 min-h-[300px] p-4 transition-colors
                      ${snapshot.isDraggingOver ? 'bg-blue-50 border-blue-200' : 'bg-gray-50/30'}
                    `}
                  >
                    {column.roles.length === 0 && !snapshot.isDraggingOver && (
                      <div className="text-center py-12 text-muted-foreground text-sm">
                        Nenhum role neste n�vel
                      </div>
                    )}
                    
                    {column.roles.map((role, index) => (
                      <Draggable
                        key={role.id}
                        draggableId={role.id}
                        index={index}
                        isDragDisabled={role.is_system}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`
                              group relative p-4 bg-background dark:bg-background rounded-xl border-2 shadow-sm
                              transition-all duration-200
                              ${snapshot.isDragging ? 'shadow-2xl rotate-3 scale-105 border-blue-400' : 'border-gray-200'}
                              ${role.is_system ? 'opacity-70' : 'hover:shadow-md hover:border-gray-300 cursor-grab active:cursor-grabbing'}
                            `}
                          >
                            {/* Indicador de drag */}
                            {!role.is_system && (
                              <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 transition-opacity">
                                <GripVertical className="h-4 w-4 text-gray-400" />
                              </div>
                            )}

                            {/* Conte�do */}
                            <div className="flex items-start gap-3">
                              <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${column.gradient} flex items-center justify-center flex-shrink-0 shadow-md`}>
                                {role.is_system ? (
                                  <Lock className="h-5 w-5 text-white" />
                                ) : (
                                  <Shield className="h-5 w-5 text-white" />
                                )}
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold text-sm truncate">{role.name}</h4>
                                  {role.is_system && (
                                    <Badge variant="secondary" className="text-xs">
                                      Sistema
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {role.description || 'Sem descri��o'}
                                </p>
                              </div>
                            </div>

                            {/* Sistema lock indicator */}
                            {role.is_system && (
                              <div className="absolute top-2 right-2">
                                <div className="h-6 w-6 rounded-full bg-muted dark:bg-muted/50 flex items-center justify-center">
                                  <Lock className="h-3 w-3 text-muted-foreground dark:text-muted-foreground/80" />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </CardContent>
                )}
              </Droppable>
            </Card>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
};

