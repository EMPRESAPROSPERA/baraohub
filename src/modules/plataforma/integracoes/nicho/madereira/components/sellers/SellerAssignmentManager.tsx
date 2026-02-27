import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { AlertTriangle, Plus, RefreshCw, Settings, Smartphone, Trash2, Users } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useSellerAssignments } from '../../hooks/useSellerAssignments';
import { Alert, AlertDescription } from "@/core/ui/library/alert";

interface NewAssignmentData {
  user_id: string;
  instance_name: string;
  seller_name: string;
  seller_tag: string;
}

export const SellerAssignmentManager = () => {
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newAssignment, setNewAssignment] = useState<NewAssignmentData>({
    user_id: '',
    instance_name: '',
    seller_name: '',
    seller_tag: ''
  });

  // Usar o hook personalizado
  const {
    assignments,
    availableSellers,
    isLoading,
    saveAssignment,
    removeAssignment
  } = useSellerAssignments();

  // Buscar instâncias WhatsApp disponíveis
  const { data: availableInstances } = useQuery({
    queryKey: ['whatsapp-instances'],
    queryFn: async () => {
      const { data, error } = await supabase
        .schema('mod_attendance')
        .from('integrations')
        .select('instance_name')
        .eq('is_active', true)
        .eq('is_connected', true);

      if (error) throw error;
      return data || [];
    }
  });

  // Sincronizar todos os vendedores
  const syncAllSellers = useMutation({
    mutationFn: async () => {
      console.log('🔄 [SellerAssignmentManager] Sincronizando todos os vendedores...');
      
      const { data, error } = await supabase.rpc('sync_all_sellers_to_instances');
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Vendedores sincronizados: ${data}`);
      queryClient.invalidateQueries({ queryKey: ['seller-assignments'] });
    },
    onError: (error: unknown) => {
      console.error('❌ [SellerAssignmentManager] Erro na sincronização:', error);
      toast.error(`Erro ao sincronizar vendedores: ${error.message}`);
    }
  });

  const handleCreateAssignment = () => {
    if (!newAssignment.user_id || !newAssignment.instance_name) {
      toast.error('Selecione um vendedor e uma instância');
      return;
    }

    // Encontrar dados do vendedor selecionado
    const selectedSeller = availableSellers.find(s => s.id === newAssignment.user_id);
    if (!selectedSeller) {
      toast.error('Vendedor não encontrado');
      return;
    }

    const assignmentData = {
      user_id: newAssignment.user_id,
      instance_name: newAssignment.instance_name,
      seller_name: `${selectedSeller.first_name} ${selectedSeller.last_name || ''}`.trim(),
      seller_tag: newAssignment.seller_tag || selectedSeller.first_name || 'Vendedor',
      is_active: true,
      can_see_all_instances: false
    };

    saveAssignment.mutate(assignmentData);
  };

  const handleDeleteAssignment = (assignmentId: string) => {
    if (window.confirm('Tem certeza que deseja remover esta atribuição?')) {
      removeAssignment.mutate(assignmentId);
    }
  };

  const resetForm = () => {
    setNewAssignment({
      user_id: '',
      instance_name: '',
      seller_name: '',
      seller_tag: ''
    });
    setIsAddModalOpen(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Carregando atribuições...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Vendedores Atribuídos ({assignments?.length || 0})</h3>
            <div className="flex gap-2">
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!availableSellers?.length || !availableInstances?.length}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Vendedor
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Vendedor</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Vendedor</label>
                    <Select
                      value={newAssignment.user_id}
                      onValueChange={(value) => setNewAssignment(prev => ({ ...prev, user_id: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um vendedor" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSellers?.map((seller) => (
                          <SelectItem key={seller.id} value={seller.id}>
                            {seller.first_name} {seller.last_name} - {seller.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Instância WhatsApp</label>
                    <Select
                      value={newAssignment.instance_name}
                      onValueChange={(value) => setNewAssignment(prev => ({ ...prev, instance_name: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma instância" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableInstances?.map((instance) => (
                          <SelectItem key={instance.instance_name} value={instance.instance_name}>
                            {instance.instance_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Tag do Vendedor (opcional)</label>
                    <Input
                      value={newAssignment.seller_tag}
                      onChange={(e) => setNewAssignment(prev => ({ ...prev, seller_tag: e.target.value }))}
                      placeholder="Ex: vendedor_joao"
                    />
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={handleCreateAssignment}
                      disabled={saveAssignment.isPending || !newAssignment.user_id || !newAssignment.instance_name}
                      className="flex-1"
                    >
                      {saveAssignment.isPending ? 'Criando...' : 'Criar Atribuição'}
                    </Button>
                    <Button variant="outline" onClick={resetForm}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Button
              variant="default"
              size="sm"
              onClick={() => syncAllSellers.mutate()}
              disabled={syncAllSellers.isPending}
            >
              {syncAllSellers.isPending ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Sincronizar Todos
            </Button>
          </div>
        </div>

        {!availableInstances?.length && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Nenhuma instância WhatsApp ativa encontrada. Configure uma instância primeiro.
            </AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-4">
          {assignments?.length === 0 ? (
            <div className="text-center py-8 border rounded-lg border-dashed">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">Nenhum vendedor atribuído ainda.</p>
              <Button
                onClick={() => syncAllSellers.mutate()}
                disabled={syncAllSellers.isPending}
              >
                <Plus className="h-4 w-4 mr-2" />
                Sincronizar Vendedores
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {assignments?.map((assignment) => (
                <div key={assignment.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">
                        {assignment.seller_name}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {assignment.user_email}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant={assignment.is_active ? "default" : "secondary"}>
                        <Smartphone className="h-3 w-3 mr-1" />
                        {assignment.instance_name}
                      </Badge>
                      <Badge variant="outline">
                        {assignment.seller_tag}
                      </Badge>
                      {assignment.can_see_all_instances && (
                        <Badge variant="secondary">Todas as Instâncias</Badge>
                      )}
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteAssignment(assignment.id)}
                    disabled={removeAssignment.isPending}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t space-y-2">
          <p className="text-sm text-muted-foreground">
            💡 <strong>Dica:</strong> Use "Sincronizar Todos" para automaticamente criar atribuições 
            para todos os vendedores aprovados com todas as instâncias WhatsApp ativas.
          </p>
          {availableSellers?.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {availableSellers.length} vendedores disponíveis para atribuição
            </p>
          )}
        </div>
        </CardContent>
      </Card>
    </div>
  );
};