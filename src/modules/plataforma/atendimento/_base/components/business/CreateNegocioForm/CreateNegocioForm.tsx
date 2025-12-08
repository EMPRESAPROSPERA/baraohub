// @ts-nocheck

import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Separator } from "@/core/ui/library/separator";
import { useCreateNegocioFromConversation } from '@/modules/comercial/crm/nicho/madereira/hooks/useCreateNegocioFromConversation';
import { useAvailableFunnels } from '@/modules/comercial/crm/nicho/madereira/hooks/useAvailableFunnels';
import { useFunnelStages } from '@/modules/comercial/crm/nicho/madereira/hooks/useFunnelStages';
import { useCompanies } from '@/modules/comercial/crm/nicho/madereira/hooks/useCompanies';
import { toast } from 'sonner';
import styles from './CreateNegocioForm.module.css';

export interface CreateNegocioFormProps {
  conversationId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  forceMode?: 'conversation' | 'company';
  defaultCompanyId?: string;
  allowedCompanyIds?: string[];
}

export const CreateNegocioForm: React.FC<CreateNegocioFormProps> = ({
  conversationId,
  onSuccess,
  onCancel,
  forceMode,
  defaultCompanyId,
  allowedCompanyIds,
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

    if (forceMode === 'company' && !formData.company_id) {
      toast.error('Selecione a empresa para vincular o negócio');
      return;
    }

    try {
      const companyIdForDeal =
        forceMode === 'company'
          ? (defaultCompanyId || formData.company_id || undefined)
          : (formData.company_id === 'none' ? undefined : formData.company_id || undefined);
      const negocioData = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        value: formData.value ? parseFloat(formData.value) : undefined,
        company_id: companyIdForDeal,
        funnel_id: formData.funnel_id,
        stage: formData.stage || (funnelStages?.[0]?.name || 'lead'),
        priority: formData.conv_priority,
        estimated_close_date: formData.estimated_close_date || undefined
      };

      console.log('📤 Enviando dados do negócio:', negocioData);

      await createNegocio.mutateAsync({
        conversationId,
        ...negocioData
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

  // Pré-selecionar company se default disponível
  React.useEffect(() => {
    if (defaultCompanyId) {
      setFormData(prev => ({ ...prev, company_id: defaultCompanyId }));
    }
  }, [defaultCompanyId]);

  // Verificar se não há funis disponíveis
  if (!funnelsLoading && (!funnels || funnels.length === 0)) {
    return (
      <Card className={styles.card}>
        <CardHeader className={styles.header}>
          <CardTitle className={styles.title}>Criar Negócio a partir do Atendimento</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>
              Nenhum funil encontrado. É necessário criar pelo menos um funil para criar negócios.
            </p>
            <div className={styles.emptyActions}>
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

  const selectedCompany = (companies || []).find(c => c.id === (defaultCompanyId || formData.company_id));

  return (
    <Card className={styles.card}>
      <CardHeader className={styles.header}>
        <CardTitle className={styles.title}>
          {forceMode === 'company' ? 'Criar Negócio para Empresa' : 'Criar Negócio a partir do Atendimento'}
        </CardTitle>
        <p className={styles.subtitle}>Preencha os detalhes e selecione o funil/etapa para iniciar o acompanhamento.</p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Informações do Negócio</div>
            <div className={styles.field}>
            <Label htmlFor="title" className={styles.fieldLabel}>Título *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="Ex: Proposta de Venda - Plano X"
              required
              autoFocus
            />
          </div>

            <div className={styles.field}>
            <Label htmlFor="description" className={styles.fieldLabel}>Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Detalhes relevantes, contexto, próximo passo..."
              rows={4}
            />
          </div>
          </div>

          <Separator />

          <div className={styles.section}>
            <div className={styles.sectionTitle}>Pipeline</div>
            <div className={styles.gridCols2}>
              <div className={styles.field}>
                <Label htmlFor="funnel_id" className={styles.fieldLabel}>Funil *</Label>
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
                  <p className={styles.errorMessage}>Erro ao carregar funis. Verifique sua conexão.</p>
                )}
              </div>
              <div className={styles.field}>
                <Label htmlFor="stage" className={styles.fieldLabel}>Etapa {formData.funnel_id ? '*' : ''}</Label>
                <Select 
                  value={formData.stage} 
                  onValueChange={(value) => handleInputChange('stage', value)}
                  disabled={!formData.funnel_id}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={formData.funnel_id ? 'Selecione uma etapa' : 'Selecione um funil primeiro'} />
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
                  <p className={styles.errorMessage}>Erro ao carregar etapas. Verifique sua conexão.</p>
                )}
                {funnelStages && funnelStages.length === 0 && !stagesLoading && (
                  <p className={styles.warningMessage}>Este funil não possui etapas configuradas.</p>
                )}
              </div>
            </div>
          </div>

          <Separator />

          <div className={styles.section}>
            <div className={styles.sectionTitle}>Valores & Datas</div>
            <div className={styles.gridCols3}>
              <div className={styles.field}>
                <Label htmlFor="value" className={styles.fieldLabel}>Valor</Label>
                <Input
                  id="value"
                  type="number"
                  step="0.01"
                  value={formData.value}
                  onChange={(e) => handleInputChange('value', e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div className={styles.field}>
                <Label htmlFor="estimated_close_date" className={styles.fieldLabel}>Data Prevista</Label>
                <Input
                  id="estimated_close_date"
                  type="date"
                  value={formData.estimated_close_date}
                  onChange={(e) => handleInputChange('estimated_close_date', e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <Label htmlFor="priority" className={styles.fieldLabel}>Prioridade</Label>
                <Select 
                  value={formData.conv_priority} 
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
            </div>
          </div>

          {forceMode !== 'conversation' && (
            <>
              <Separator />
              <div className={styles.section}>
                <div className={styles.sectionTitle}>Empresa</div>
                {forceMode === 'company' && defaultCompanyId ? (
                  <div className={styles.companyBox}>
                    <div className={styles.companyBoxTitle}>Empresa vinculada</div>
                    <div className={styles.companyBoxValue}>{selectedCompany?.name || defaultCompanyId}</div>
                  </div>
                ) : (
                  <div className={styles.field}>
                    <Label htmlFor="company_id" className={styles.fieldLabel}>Empresa</Label>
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
                          (companies || [])
                            .filter((c) => !allowedCompanyIds || allowedCompanyIds.includes(c.id))
                            .map((company) => (
                              <SelectItem key={company.id} value={company.id}>
                                {company.name}
                              </SelectItem>
                            ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </>
          )}

          <div className={styles.actions}>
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
            <Button 
              type="submit"
              className={styles.submitButton}
              disabled={
                createNegocio.isPending || 
                !formData.funnel_id || 
                !formData.title.trim() ||
                (funnelStages && funnelStages.length > 0 && !formData.stage)
              }
            >
              {createNegocio.isPending ? 'Criando...' : 'Criar Negócio'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

