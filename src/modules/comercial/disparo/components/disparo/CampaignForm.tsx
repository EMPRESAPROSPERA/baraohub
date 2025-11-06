
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { CampaignData } from '../../types';

interface CampaignFormProps {
  campaignData: CampaignData;
  updateCampaignData: (updates: Partial<CampaignData>) => void;
  funnels?: Array<{ id: string; name: string }>;
}

const stages = [
  { value: 'lead', label: 'Lead' },
  { value: 'qualified', label: 'Qualificado' },
  { value: 'proposal', label: 'Proposta' },
  { value: 'negotiation', label: 'Negociação' },
  { value: 'won', label: 'Ganho' },
  { value: 'lost', label: 'Perdido' }
];

export const CampaignForm: React.FC<CampaignFormProps> = ({
  campaignData,
  updateCampaignData,
  funnels
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>🎯 Segmentação da Campanha</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Funil *</Label>
            <Select 
              value={campaignData.funnel_id || ''} 
              onValueChange={(value) => updateCampaignData({ funnel_id: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um funil" />
              </SelectTrigger>
              <SelectContent>
                {funnels?.length ? (
                  funnels.map((funnel) => (
                    <SelectItem key={funnel.id} value={funnel.id}>
                      {funnel.name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-funnels" disabled>
                    Nenhum funil encontrado
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Etapa do Funil *</Label>
            <Select 
              value={campaignData.stage || ''} 
              onValueChange={(value) => updateCampaignData({ stage: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma etapa" />
              </SelectTrigger>
              <SelectContent>
                {stages.map((stage) => (
                  <SelectItem key={stage.value} value={stage.value}>
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
