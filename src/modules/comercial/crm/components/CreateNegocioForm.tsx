
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCreateNegocioFromConversation } from '@/features/crm/hooks/useCreateNegocioFromConversation';
import { useAvailableFunnels } from '@/modules/comercial/crm/hooks/useAvailableFunnels';
import { useFunnelStages } from '@/modules/comercial/crm/hooks/useFunnelStages';
import { useCompanies } from '@/modules/comercial/crm/hooks/useCompanies';
import { toast } from 'sonner';

interface CreateNegocioFormProps {
  conversationId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const CreateNegocioForm: React.FC<CreateNegocioFormProps> = ({
  conversationId,
  onSuccess,
  onCancel
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    value: '',
    company_id: '',
    funnel_id: '',
    stage: '',
    priority: 'medium' as const,
    estimated_close_date: ''
  });

  const createNegocio = useCreateNegocioFromConversation();
  const { data: funnels, isLoading: funnelsLoading, error: funnelsError } = useAvailableFunnels();
  const { data: companies, isLoading: companiesLoading } = useCompanies();
  const { data: funnelStages, isLoading: stagesLoading, error: stagesError } = useFunnelStages(formData.funnel_id);

  console.log('🔍 CreateNegocioForm Debug:', {
    funnels,
    funnelsLoading,
    funnelsError,
    funnelsCount: funnels?.length || 0,
    selectedFunnelId: formData.funnel_id,
    funnelStages,
    stagesLoading,
    stagesError,
    stagesCount: funnelStages?.length || 0
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validação básica
    if (!formData.title.trim()) {
      toast.error('Título é obrigatório');
      return;
    }

    if (!formData.funnel_id) {
      toast.error('Funil é obrigatório');
      return;
    }

    if (!formData.stage && funnelStages && funnelStages.length > 0) {
      toast.error('Etapa é obrigatória');
      return;
    }

    try {
      const negocioData = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        value: formData.value ? parseFloat(formData.value) : undefined,
        company_id: formData.company_id === 'none' ? undefined : formData.company_id || undefined,
        funnel_id: formData.funnel_id,
        stage: formData.stage || (funnelStages?.[0]?.name || 'lead'),
        priority: formData.priority,
        estimated_close_date: formData.estimated_close_date || undefined
      };

      console.log('📤 Enviando dados do negócio:', negocioData);

      await createNegocio.mutateAsync({
        negocioData,
        conversationId
      });

      // Resetar formulário
      setFormData({
        title: '',
        description: '',
        value: '',
        company_id: '',
        funnel_id: '',
        stage: '',
        priority: 'medium',
        estimated_close_date: ''
      });

      toast.success('Negócio criado e vinculado ao atendimento!');
      onSuccess?.();
    } catch (error) {
      console.error('❌ Erro no formulário:', error);
      toast.error('Erro ao criar negócio. Tente novamente.');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFunnelChange = (funnelId: string) => {
    console.log('🔄 Mudança de funil:', funnelId);
    
    setFormData(prev => ({
      ...prev,
      funnel_id: funnelId,
      stage: '' // Reset stage quando funil muda
    }));
  };

  // Verificar se não há funis disponíveis
  if (!funnelsLoading && (!funnels || funnels.length === 0)) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Criar Negócio a partir do Atendimento</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-gray-600 mb-4">
              Nenhum funil encontrado. É necessário criar pelo menos um funil para criar negócios.
            </p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={onCancel}>
                Cancelar
              </Button>
              <Button onClick={() => window.open('/crm', '_blank')}>
                Criar Funil no CRM
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Criar Negócio a partir do Atendimento</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="Digite o título do negócio"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Descreva o negócio"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="value">Valor</Label>
              <Input
                id="value"
                type="number"
                step="0.01"
                value={formData.value}
                onChange={(e) => handleInputChange('value', e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimated_close_date">Data Prevista</Label>
              <Input
                id="estimated_close_date"
                type="date"
                value={formData.estimated_close_date}
                onChange={(e) => handleInputChange('estimated_close_date', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="funnel_id">Funil *</Label>
            <Select 
              value={formData.funnel_id} 
              onValueChange={handleFunnelChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um funil" />
              </SelectTrigger>
              <SelectContent>
                {funnelsLoading ? (
                  <SelectItem value="loading" disabled>Carregando funis...</SelectItem>
                ) : funnelsError ? (
                  <SelectItem value="error" disabled>Erro ao carregar funis</SelectItem>
                ) : !funnels || funnels.length === 0 ? (
                  <SelectItem value="empty" disabled>Nenhum funil disponível</SelectItem>
                ) : (
                  funnels.map((funnel) => (
                    <SelectItem key={funnel.id} value={funnel.id}>
                      {funnel.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {funnelsError && (
              <p className="text-sm text-red-600">
                Erro ao carregar funis. Verifique sua conexão.
              </p>
            )}
          </div>

          {/* Etapa - só aparece quando um funil está selecionado */}
          {formData.funnel_id && (
            <div className="space-y-2">
              <Label htmlFor="stage">Etapa *</Label>
              <Select 
                value={formData.stage} 
                onValueChange={(value) => handleInputChange('stage', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma etapa" />
                </SelectTrigger>
                <SelectContent>
                  {stagesLoading ? (
                    <SelectItem value="loading" disabled>Carregando etapas...</SelectItem>
                  ) : stagesError ? (
                    <SelectItem value="error" disabled>Erro ao carregar etapas</SelectItem>
                  ) : !funnelStages || funnelStages.length === 0 ? (
                    <SelectItem value="empty" disabled>Nenhuma etapa disponível</SelectItem>
                  ) : (
                    funnelStages.map((stage) => (
                      <SelectItem key={stage.id} value={stage.name}>
                        {stage.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {stagesError && (
                <p className="text-sm text-red-600">
                  Erro ao carregar etapas. Verifique sua conexão.
                </p>
              )}
              {funnelStages && funnelStages.length === 0 && !stagesLoading && (
                <p className="text-sm text-amber-600">
                  Este funil não possui etapas configuradas.
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="company_id">Empresa</Label>
            <Select 
              value={formData.company_id} 
              onValueChange={(value) => handleInputChange('company_id', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma empresa (opcional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhuma empresa</SelectItem>
                {companiesLoading ? (
                  <SelectItem value="loading" disabled>Carregando empresas...</SelectItem>
                ) : (
                  companies?.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Prioridade</Label>
            <Select 
              value={formData.priority} 
              onValueChange={(value) => handleInputChange('priority', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Baixa</SelectItem>
                <SelectItem value="medium">Média</SelectItem>
                <SelectItem value="high">Alta</SelectItem>
                <SelectItem value="urgent">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              disabled={
                createNegocio.isPending || 
                !formData.funnel_id || 
                !formData.title.trim() ||
                (funnelStages && funnelStages.length > 0 && !formData.stage)
              }
              className="flex-1"
            >
              {createNegocio.isPending ? 'Criando...' : 'Criar Negócio'}
            </Button>
            {onCancel && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel}
                disabled={createNegocio.isPending}
              >
                Cancelar
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
