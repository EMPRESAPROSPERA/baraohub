import React, { useState } from 'react';
import { Plus, Edit, Trash2, GripVertical, Save, X, Globe, Building2 } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { useFunnels, useDeleteFunnel, Funnel } from '../../hooks/useFunnels';
import { useFunnelStages, useCreateFunnelStage, useUpdateFunnelStage, useDeleteFunnelStage } from '../../hooks/useFunnelStages';
import { EditFunnelModal } from './EditFunnelModal';
import { FunnelScopeDisplay } from './FunnelScopeDisplay';

const stageColors = [
  { value: '#3B82F6', name: 'Azul' },
  { value: '#EAB308', name: 'Amarelo' },
  { value: '#8B5CF6', name: 'Roxo' },
  { value: '#F97316', name: 'Laranja' },
  { value: '#10B981', name: 'Verde' },
  { value: '#EF4444', name: 'Vermelho' },
];

export const FunnelManagement = () => {
  const [selectedFunnel, setSelectedFunnel] = useState<string>('');
  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('#3B82F6');
  const [isAddingStage, setIsAddingStage] = useState(false);
  const [editingFunnel, setEditingFunnel] = useState<Funnel | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editingStageNewName, setEditingStageNewName] = useState('');

  const { data: funnels } = useFunnels();
  const { data: stages } = useFunnelStages(selectedFunnel);
  const createStage = useCreateFunnelStage();
  const updateStage = useUpdateFunnelStage();
  const deleteStage = useDeleteFunnelStage();
  const deleteFunnel = useDeleteFunnel();

  const handleAddStage = () => {
    if (!newStageName.trim() || !selectedFunnel) return;

    const maxPosition = Math.max(...(stages?.map(s => s.position) || [0]));
    
    createStage.mutate({
      funnel_id: selectedFunnel,
      name: newStageName.trim(),
      color: newStageColor,
      position: maxPosition + 1,
      is_active: true,
    }, {
      onSuccess: () => {
        setNewStageName('');
        setIsAddingStage(false);
      }
    });
  };

  const handleDeleteStage = (stageId: string) => {
    if (window.confirm('Tem certeza que deseja remover esta etapa?')) {
      deleteStage.mutate(stageId);
    }
  };

  const handleEditFunnel = (funnel: Funnel) => {
    setEditingFunnel(funnel);
    setIsEditModalOpen(true);
  };

  const handleDeleteFunnel = (funnel: Funnel) => {
    if (window.confirm(`Tem certeza que deseja excluir o funil "${funnel.name}"? Esta ação não pode ser desfeita.`)) {
      deleteFunnel.mutate(funnel.id);
    }
  };

  const handleStartEditStage = (stageId: string, currentName: string) => {
    setEditingStageId(stageId);
    setEditingStageNewName(currentName);
  };

  const handleSaveStageEdit = () => {
    if (!editingStageId || !editingStageNewName.trim()) return;

    updateStage.mutate({
      id: editingStageId,
      name: editingStageNewName.trim(),
    }, {
      onSuccess: () => {
        setEditingStageId(null);
        setEditingStageNewName('');
      }
    });
  };

  const handleCancelStageEdit = () => {
    setEditingStageId(null);
    setEditingStageNewName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold mp-text-gradient">Gerenciar Funis e Etapas</h2>
      </div>

      {/* Lista de Funis */}
      <div className="mp-glass-card p-6 rounded-2xl">
        <h3 className="text-lg font-semibold mb-4">Seus Funis</h3>
        <div className="space-y-3">
          {funnels?.map((funnel) => (
            <div
              key={funnel.id}
              className="flex items-center gap-3 p-3 border rounded-lg bg-background dark:bg-background"
            >
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: funnel.color }}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{funnel.name}</span>
                  {funnel.is_global ? (
                    <Badge variant="outline" className="text-xs">
                      <Globe className="h-3 w-3 mr-1" />
                      Global
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">
                      <Building2 className="h-3 w-3 mr-1" />
                      Por Empresa
                    </Badge>
                  )}
                </div>
                {funnel.description && (
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">{funnel.description}</p>
                )}
                {/* Exibir empresas vinculadas */}
                <FunnelScopeDisplay funnel={funnel} />
              </div>
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/70 capitalize">{funnel.type}</span>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditFunnel(funnel)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteFunnel(funnel)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          {!funnels?.length && (
            <p className="text-muted-foreground dark:text-muted-foreground/70 text-center py-4">
              Nenhum funil encontrado. Crie seu primeiro funil!
            </p>
          )}
        </div>
      </div>

      {/* Seleção de Funil para Gerenciar Etapas */}
      <div>
        <Label htmlFor="funnel-select">Selecione um Funil para Gerenciar Etapas</Label>
        <select
          id="funnel-select"
          value={selectedFunnel}
          onChange={(e) => setSelectedFunnel(e.target.value)}
          className="w-full mt-1 p-2 border rounded-lg bg-background dark:bg-background"
        >
          <option value="">Selecione um funil...</option>
          {funnels?.map((funnel) => (
            <option key={funnel.id} value={funnel.id}>
              {funnel.name}
            </option>
          ))}
        </select>
      </div>

      {/* Gerenciamento de Etapas */}
      {selectedFunnel && (
        <div className="mp-glass-card p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Etapas do Funil</h3>
            <Button
              onClick={() => setIsAddingStage(true)}
              className="mp-glass-button"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nova Etapa
            </Button>
          </div>

          {/* Lista de Etapas */}
          <div className="space-y-3">
            {stages?.map((stage) => (
              <div
                key={stage.id}
                className="flex items-center gap-3 p-3 border rounded-lg bg-background dark:bg-background group"
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: stage.color }}
                />
                
                {/* Nome da etapa - editável */}
                {editingStageId === stage.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <Input
                      value={editingStageNewName}
                      onChange={(e) => setEditingStageNewName(e.target.value)}
                      className="flex-1"
                      placeholder="Nome da etapa"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSaveStageEdit();
                        } else if (e.key === 'Escape') {
                          handleCancelStageEdit();
                        }
                      }}
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={handleSaveStageEdit}
                      disabled={!editingStageNewName.trim() || updateStage.isPending}
                      className="text-green-600 hover:text-green-700"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCancelStageEdit}
                      className="text-muted-foreground dark:text-muted-foreground/80 hover:text-foreground dark:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center gap-2">
                    <span className="font-medium">{stage.name}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleStartEditStage(stage.id, stage.name)}
                      className="text-muted-foreground dark:text-muted-foreground/80 hover:text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                
                <span className="text-sm text-muted-foreground dark:text-muted-foreground/70">Posição {stage.position}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteStage(stage.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {!stages?.length && (
              <p className="text-muted-foreground dark:text-muted-foreground/70 text-center py-4">
                Nenhuma etapa encontrada para este funil.
              </p>
            )}
          </div>

          {/* Adicionar Nova Etapa */}
          {isAddingStage && (
            <div className="mt-4 p-4 border rounded-lg bg-muted/30 dark:bg-muted/20">
              <div className="space-y-3">
                <div>
                  <Label htmlFor="stage-name">Nome da Etapa</Label>
                  <Input
                    id="stage-name"
                    value={newStageName}
                    onChange={(e) => setNewStageName(e.target.value)}
                    placeholder="Ex: Proposta Enviada"
                  />
                </div>
                
                <div>
                  <Label>Cor da Etapa</Label>
                  <div className="flex gap-2 mt-2">
                    {stageColors.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setNewStageColor(color.value)}
                        className={`w-8 h-8 rounded-full border-2 ${
                          newStageColor === color.value
                            ? 'border-gray-900 scale-110'
                            : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleAddStage}
                    disabled={!newStageName.trim() || createStage.isPending}
                    className="mp-glass-button"
                  >
                    {createStage.isPending ? 'Adicionando...' : 'Adicionar'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsAddingStage(false);
                      setNewStageName('');
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de Edição */}
      <EditFunnelModal
        funnel={editingFunnel}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingFunnel(null);
        }}
      />
    </div>
  );
};
