import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Settings, ArrowLeft, Plus, Edit, Trash2, Webhook, MessageSquare, Image, Mic, Save, AlertCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';

interface Funnel {
  id: string;
  name: string;
  description: string;
  stages: FunnelStage[];
  is_active: boolean;
  n8n_webhook_url?: string;
  created_at: string;
}

interface FunnelStage {
  id: string;
  name: string;
  order: number;
  color: string;
  conversion_triggers: string[];
}

// Schema de validação usando Zod
const funnelFormSchema = z.object({
  name: z.string().trim().min(1, "Nome do funil é obrigatório").max(100, "Nome deve ter no máximo 100 caracteres"),
  description: z.string().max(500, "Descrição deve ter no máximo 500 caracteres").optional(),
  n8n_webhook_url: z.string().url("URL deve ser válida").optional().or(z.literal("")),
  stages: z.array(z.object({
    name: z.string().trim().min(1, "Nome da etapa é obrigatório"),
    order: z.number(),
    color: z.string().regex(/^#[0-9A-F]{6}$/i, "Cor deve ser um hexadecimal válido"),
    conversion_triggers: z.array(z.string())
  })).min(1, "Deve ter pelo menos uma etapa")
});

const FunnelManager: React.FC = () => {
  const [editingFunnel, setEditingFunnel] = useState<Funnel | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [funnelForm, setFunnelForm] = useState({
    name: '',
    description: '',
    n8n_webhook_url: '',
    stages: [
      { name: 'Lead', order: 1, color: '#3b82f6', conversion_triggers: [] },
      { name: 'Qualificado', order: 2, color: '#f59e0b', conversion_triggers: [] },
      { name: 'Proposta', order: 3, color: '#8b5cf6', conversion_triggers: [] },
      { name: 'Fechado', order: 4, color: '#10b981', conversion_triggers: [] }
    ]
  });

  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: funnels, isLoading } = useQuery({
    queryKey: ['funnels', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  const createFunnelMutation = useMutation({
    mutationFn: async (funnel: any) => {
      // Buscar user_id do usuário autenticado
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .insert({
          name: funnel.name,
          description: funnel.description,
          type: funnel.type,
          color: funnel.color,
          is_active: true,
          user_id: user.id,
          is_global: true, // Por padrão global
          effective_scope: 'global'
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      toast({ 
        title: "Sucesso!", 
        description: "Funil criado com sucesso!",
        variant: "default"
      });
      setIsCreating(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({ 
        title: "Erro ao criar funil", 
        description: error.message || "Ocorreu um erro inesperado. Tente novamente.",
        variant: "destructive"
      });
    }
  });

  const updateFunnelMutation = useMutation({
    mutationFn: async ({ id, ...funnel }: any) => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .update({
          ...funnel,
          stages: JSON.stringify(funnel.stages)
        })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      toast({ 
        title: "Sucesso!", 
        description: "Funil atualizado com sucesso!",
        variant: "default"
      });
      setEditingFunnel(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({ 
        title: "Erro ao atualizar funil", 
        description: error.message || "Ocorreu um erro inesperado. Tente novamente.",
        variant: "destructive"
      });
    }
  });

  const deleteFunnelMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mod_comercial_crm_funnels')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      toast({ 
        title: "Sucesso!", 
        description: "Funil excluído com sucesso!",
        variant: "default"
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Erro ao excluir funil", 
        description: error.message || "Ocorreu um erro inesperado. Tente novamente.",
        variant: "destructive"
      });
    }
  });

  const resetForm = () => {
    setFunnelForm({
      name: '',
      description: '',
      n8n_webhook_url: '',
      stages: [
        { name: 'Lead', order: 1, color: '#3b82f6', conversion_triggers: [] },
        { name: 'Qualificado', order: 2, color: '#f59e0b', conversion_triggers: [] },
        { name: 'Proposta', order: 3, color: '#8b5cf6', conversion_triggers: [] },
        { name: 'Fechado', order: 4, color: '#10b981', conversion_triggers: [] }
      ]
    });
    setValidationErrors({});
  };

  const handleEdit = (funnel: any) => {
    setEditingFunnel(funnel);
    setValidationErrors({});
    const stages = typeof funnel.stages === 'string' ? JSON.parse(funnel.stages) : funnel.stages || [];
    // Garantir que todas as etapas têm conversion_triggers
    const normalizedStages = stages.map((stage: any) => ({
      ...stage,
      conversion_triggers: stage.conversion_triggers || []
    }));
    setFunnelForm({
      name: funnel.name,
      description: funnel.description || '',
      n8n_webhook_url: funnel.n8n_webhook_url || '',
      stages: normalizedStages
    });
  };

  const validateForm = () => {
    try {
      funnelFormSchema.parse(funnelForm);
      setValidationErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          const path = err.path.join('.');
          errors[path] = err.message;
        });
        setValidationErrors(errors);
      }
      return false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({ 
        title: "Erro de validação", 
        description: "Verifique os campos obrigatórios e tente novamente.",
        variant: "destructive"
      });
      return;
    }
    
    if (editingFunnel) {
      updateFunnelMutation.mutate({ id: editingFunnel.id, ...funnelForm });
    } else {
      createFunnelMutation.mutate(funnelForm);
    }
  };

  const addStage = () => {
    const newStage = {
      name: `Etapa ${funnelForm.stages.length + 1}`,
      order: funnelForm.stages.length + 1,
      color: '#6b7280',
      conversion_triggers: [] as string[]
    };
    setFunnelForm(prev => ({
      ...prev,
      stages: [...prev.stages, newStage]
    }));
    // Limpar erros ao adicionar nova etapa
    setValidationErrors(prev => ({
      ...prev,
      stages: ''
    }));
  };

  const updateStage = (index: number, field: string, value: any) => {
    setFunnelForm(prev => ({
      ...prev,
      stages: prev.stages.map((stage, i) => {
        if (i === index) {
          const updatedStage = { 
            ...stage, 
            [field]: value,
            // Garantir que conversion_triggers sempre existe
            conversion_triggers: stage.conversion_triggers || []
          };
          // Se mudou o nome, atualizar a ordem também
          if (field === 'name') {
            updatedStage.order = i + 1;
          }
          return updatedStage;
        }
        return stage;
      })
    }));
    
    // Limpar erros específicos do campo alterado
    const errorKey = `stages.${index}.${field}`;
    if (validationErrors[errorKey]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  };

  const removeStage = (index: number) => {
    if (funnelForm.stages.length > 1) {
      setFunnelForm(prev => ({
        ...prev,
        stages: prev.stages.filter((_, i) => i !== index).map((stage, i) => ({
          ...stage,
          order: i + 1 // Reordenar após remoção
        }))
      }));
      
      // Limpar erros relacionados às etapas removidas
      const newErrors = { ...validationErrors };
      Object.keys(newErrors).forEach(key => {
        if (key.startsWith(`stages.${index}`)) {
          delete newErrors[key];
        }
      });
      setValidationErrors(newErrors);
    }
  };

  const handleBackClick = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/comercial');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Gestão de Funis de Vendas</h2>
        <Button onClick={handleBackClick} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar ao CRM
        </Button>
      </div>

      {/* Lista de Funis Existentes */}
      <div className="grid gap-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-2 text-muted-foreground">Carregando funis...</p>
            </CardContent>
          </Card>
        ) : funnels?.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum funil criado</h3>
              <p className="text-muted-foreground mb-4">
                Crie seu primeiro funil de vendas para começar a organizar seus leads
              </p>
              <Button onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Funil
              </Button>
            </CardContent>
          </Card>
        ) : (
          funnels?.map((funnel: any) => (
            <Card key={funnel.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {funnel.name}
                      <Badge variant={funnel.is_active ? "default" : "secondary"}>
                        {funnel.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </CardTitle>
                    <p className="text-muted-foreground">{funnel.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(funnel)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteFunnelMutation.mutate(funnel.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 mb-3">
                  <Webhook className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {funnel.n8n_webhook_url ? "Integração N8N configurada" : "Sem integração"}
                  </span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {(typeof funnel.stages === 'string' ? JSON.parse(funnel.stages) : funnel.stages || []).map((stage: any, index: number) => (
                    <Badge key={index} style={{ backgroundColor: stage.color + '20', color: stage.color }}>
                      {stage.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Botão Criar Novo Funil */}
      {funnels && funnels.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <Button onClick={() => setIsCreating(true)} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Criar Novo Funil
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Dialog para Criar/Editar Funil */}
      <Dialog open={isCreating || !!editingFunnel} onOpenChange={(open) => {
        if (!open) {
          setIsCreating(false);
          setEditingFunnel(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingFunnel ? 'Editar Funil' : 'Criar Novo Funil'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informações Básicas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nome do Funil *</Label>
                <Input
                  id="name"
                  value={funnelForm.name}
                  onChange={(e) => setFunnelForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Funil de Vendas Principal"
                  required
                  className={validationErrors.name ? "border-red-500" : ""}
                />
                {validationErrors.name && (
                  <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {validationErrors.name}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="n8n_webhook">URL Webhook N8N (Opcional)</Label>
                <Input
                  id="n8n_webhook"
                  value={funnelForm.n8n_webhook_url}
                  onChange={(e) => setFunnelForm(prev => ({ ...prev, n8n_webhook_url: e.target.value }))}
                  placeholder="https://n8n.exemplo.com/webhook/..."
                  className={validationErrors.n8n_webhook_url ? "border-red-500" : ""}
                />
                {validationErrors.n8n_webhook_url && (
                  <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {validationErrors.n8n_webhook_url}
                  </p>
                )}
              </div>
            </div>
            
            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={funnelForm.description}
                onChange={(e) => setFunnelForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descreva o objetivo deste funil..."
                rows={3}
                className={validationErrors.description ? "border-red-500" : ""}
              />
              {validationErrors.description && (
                <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {validationErrors.description}
                </p>
              )}
            </div>

            {/* Configuração das Etapas */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <Label className="text-lg">Etapas do Funil *</Label>
                <Button type="button" onClick={addStage} variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Etapa
                </Button>
              </div>
              
              {validationErrors.stages && (
                <p className="text-sm text-red-500 mb-4 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {validationErrors.stages}
                </p>
              )}
              
              <div className="space-y-4">
                {funnelForm.stages.map((stage, index) => (
                  <Card key={index} className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label>Nome da Etapa *</Label>
                        <Input
                          value={stage.name}
                          onChange={(e) => updateStage(index, 'name', e.target.value)}
                          placeholder="Ex: Lead Qualificado"
                          className={validationErrors[`stages.${index}.name`] ? "border-red-500" : ""}
                          required
                        />
                        {validationErrors[`stages.${index}.name`] && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {validationErrors[`stages.${index}.name`]}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label>Cor</Label>
                        <Input
                          type="color"
                          value={stage.color}
                          onChange={(e) => updateStage(index, 'color', e.target.value)}
                          className={validationErrors[`stages.${index}.color`] ? "border-red-500" : ""}
                        />
                        {validationErrors[`stages.${index}.color`] && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {validationErrors[`stages.${index}.color`]}
                          </p>
                        )}
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => removeStage(index)}
                          disabled={funnelForm.stages.length === 1}
                          className="w-full"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remover
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            {/* Integração N8N Info */}
            {funnelForm.n8n_webhook_url && (
              <Card className="p-4 bg-blue-50 border-blue-200">
                <div className="flex items-start gap-3">
                  <MessageSquare className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900">Integração N8N Configurada</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Este funil enviará eventos para o N8N, incluindo:
                    </p>
                    <ul className="text-sm text-blue-700 mt-2 space-y-1">
                      <li className="flex items-center gap-2">
                        <MessageSquare className="h-3 w-3" />
                        Mensagens de texto recebidas
                      </li>
                      <li className="flex items-center gap-2">
                        <Mic className="h-3 w-3" />
                        Mensagens de áudio (com transcrição automática)
                      </li>
                      <li className="flex items-center gap-2">
                        <Image className="h-3 w-3" />
                        Imagens e documentos enviados
                      </li>
                    </ul>
                  </div>
                </div>
              </Card>
            )}

            {/* Botões de Ação */}
            <div className="flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  setIsCreating(false);
                  setEditingFunnel(null);
                  resetForm();
                }}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={createFunnelMutation.isPending || updateFunnelMutation.isPending}
              >
                {createFunnelMutation.isPending || updateFunnelMutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></div>
                    Salvando...
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {editingFunnel ? 'Atualizar' : 'Criar'} Funil
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FunnelManager;