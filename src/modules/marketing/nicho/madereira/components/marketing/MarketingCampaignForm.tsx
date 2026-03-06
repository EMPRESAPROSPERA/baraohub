
import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { useCreateMarketingCampaign } from '../../hooks/useMarketingCampaignsOptimized';
import { useCostCenters } from '@/modules/financeiro/contas/hooks/useCostCenters';
import { useMarketingChannels } from '../../hooks/useMarketingDomain';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

interface MarketingCampaignFormProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MarketingCampaignForm: React.FC<MarketingCampaignFormProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    channel: '',
    investment: '',
    lead_goal: '',
    start_date: '',
    end_date: '',
    cost_center_id: ''
  });

  const createCampaign = useCreateMarketingCampaign();
  const { data: costCenters } = useCostCenters();
  const { data: channels, isLoading: isLoadingChannels } = useMarketingChannels();
  const { data: companyScope } = useCompanyScope();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await createCampaign.mutateAsync({
        name: formData.name,
        channel: formData.channel as unknown,
        investment: parseFloat(formData.investment) || 0,
        lead_goal: parseInt(formData.lead_goal) || 0,
        start_date: formData.start_date || undefined,
        end_date: formData.end_date || undefined,
        cost_center_id: formData.cost_center_id || undefined,
        company_id: companyScope?.companyId
      });
      
      // Reset form and close
      setFormData({
        name: '',
        channel: '',
        investment: '',
        lead_goal: '',
        start_date: '',
        end_date: '',
        cost_center_id: ''
      });
      onClose();
    } catch (error) {
      console.error('Erro ao criar campanha:', error);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova Campanha de Marketing</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome da Campanha</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="Ex: Campanha Black Friday 2024"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="channel">Canal</Label>
            <Select 
              value={formData.channel || 'none'} 
              onValueChange={(value) => handleInputChange('channel', value === 'none' ? '' : value)}
              disabled={isLoadingChannels}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingChannels ? "Carregando canais..." : "Selecione o canal"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none" disabled>Selecione o canal</SelectItem>
                {channels?.map((c) => (
                  <SelectItem key={c.id} value={c.code}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="investment">Investimento (R$)</Label>
              <Input
                id="investment"
                type="number"
                step="0.01"
                value={formData.investment}
                onChange={(e) => handleInputChange('investment', e.target.value)}
                placeholder="0,00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lead_goal">Meta de Leads</Label>
              <Input
                id="lead_goal"
                type="number"
                value={formData.lead_goal}
                onChange={(e) => handleInputChange('lead_goal', e.target.value)}
                placeholder="Ex: 100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Data de Início</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => handleInputChange('start_date', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">Data de Fim</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => handleInputChange('end_date', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost_center">Centro de Custo</Label>
            <Select value={formData.cost_center_id || 'none'} onValueChange={(value) => handleInputChange('cost_center_id', value === 'none' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um centro de custo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none" disabled>Selecione um centro de custo</SelectItem>
                {costCenters?.map((center) => (
                  <SelectItem key={center.id} value={center.id}>
                    {center.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createCampaign.isPending || !companyScope?.companyId}
            >
              {createCampaign.isPending ? 'Criando...' : 'Criar Campanha'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
