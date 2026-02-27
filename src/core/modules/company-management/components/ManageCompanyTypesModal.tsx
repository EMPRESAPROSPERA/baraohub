/**
 * Modal para Gerenciar Tipos de Empresa
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Edit, Plus, Shield, Trash2 } from 'lucide-react';
import { type CompanyType, useAllCompanyTypes, useCreateCompanyType, useDeleteCompanyType, useUpdateCompanyType } from '../hooks/useCompanyTypes';

interface ManageCompanyTypesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ManageCompanyTypesModal({ isOpen, onClose }: ManageCompanyTypesModalProps) {
  const { data: types, isLoading } = useAllCompanyTypes();
  const createType = useCreateCompanyType();
  const updateType = useUpdateCompanyType();
  const deleteType = useDeleteCompanyType();

  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [newType, setNewType] = useState({
    code: '',
    name: '',
    description: ''
  });

  const handleCreate = async () => {
    if (!newType.code || !newType.name) return;

    await createType.mutateAsync({
      code: newType.code.toUpperCase(),
      name: newType.name,
      description: newType.description
    });

    setNewType({ code: '', name: '', description: '' });
    setIsCreating(false);
  };

  const handleToggleActive = async (type: CompanyType) => {
    await updateType.mutateAsync({
      id: type.id,
      data: { ...type, is_active: !type.is_active }
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja deletar este tipo de empresa?')) return;
    await deleteType.mutateAsync(id);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Gerenciar Tipos de Empresa</DialogTitle>
          <DialogDescription>
            Adicione ou edite tipos customizados de empresa
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-4">
            {/* Botão para criar novo */}
            {!isCreating && (
              <Button onClick={() => setIsCreating(true)} variant="outline" className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Novo Tipo
              </Button>
            )}

            {/* Formulário de criação */}
            {isCreating && (
              <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/30">
                <h4 className="font-semibold">Novo Tipo de Empresa</h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Código *</Label>
                    <Input
                      value={newType.code}
                      onChange={(e) => setNewType({ ...newType, code: e.target.value.toUpperCase() })}
                      placeholder="Ex: TECNOLOGIA"
                      maxLength={50}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Nome *</Label>
                    <Input
                      value={newType.name}
                      onChange={(e) => setNewType({ ...newType, name: e.target.value })}
                      placeholder="Ex: Tecnologia"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Input
                    value={newType.description}
                    onChange={(e) => setNewType({ ...newType, description: e.target.value })}
                    placeholder="Descrição do tipo de empresa"
                  />
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleCreate} disabled={!newType.code || !newType.name}>
                    Criar Tipo
                  </Button>
                  <Button onClick={() => setIsCreating(false)} variant="outline">
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            {/* Lista de tipos existentes */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Tipos Existentes</h4>
              
              {isLoading ? (
                <div className="text-sm text-muted-foreground">Carregando...</div>
              ) : (
                <div className="space-y-2">
                  {types?.map((type) => (
                    <div 
                      key={type.id} 
                      className="border border-border rounded-lg p-3 flex items-center justify-between hover:bg-muted/20 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{type.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {type.code}
                          </Badge>
                          {type.is_system && (
                            <Badge variant="secondary" className="text-xs gap-1">
                              <Shield className="h-3 w-3" />
                              Sistema
                            </Badge>
                          )}
                          {!type.is_active && (
                            <Badge variant="destructive" className="text-xs">
                              Inativo
                            </Badge>
                          )}
                        </div>
                        {type.description && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {type.description}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleActive(type)}
                          className="h-8 w-8 p-0"
                          title={type.is_active ? 'Desativar' : 'Ativar'}
                        >
                          {type.is_active ? '👁️' : '🙈'}
                        </Button>

                        {!type.is_system && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(type.id)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            title="Deletar"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Legenda */}
            <div className="border-t border-border pt-3 mt-4">
              <h5 className="text-xs font-semibold mb-2">Legenda:</h5>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• <strong>Sistema:</strong> Tipos padrão (não podem ser deletados)</li>
                <li>• <strong>Inativo:</strong> Não aparece na listagem ao criar empresas</li>
                <li>• Você pode desativar/ativar qualquer tipo</li>
                <li>• Apenas tipos customizados podem ser deletados</li>
              </ul>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

