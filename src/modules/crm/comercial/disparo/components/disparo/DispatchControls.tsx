
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { RadioGroup, RadioGroupItem } from "@/core/ui/library/radio-group";
import { Send, Loader2, MessageSquare, Mail, ArrowLeft } from 'lucide-react';
import { CampaignData, ProcessedLead } from '../../types';

interface DispatchControlsProps {
  campaignData: CampaignData;
  processedData: ProcessedLead[] | null;
  funnels?: Array<{ id: string; name: string }>;
  dispatchChannel: 'whatsapp' | 'email' | 'both';
  setDispatchChannel: (channel: 'whatsapp' | 'email' | 'both') => void;
  isIntegrationConfigured: boolean;
  isEmailConfigured: boolean;
  isCreating: boolean;
  isDispatching: boolean;
  createdCampaignId: string | null;
  onCreateCampaign: () => void;
  onDispatchCampaign: () => void;
  onBack: () => void;
}

const stages = [
  { value: 'lead', label: 'Lead' },
  { value: 'qualified', label: 'Qualificado' },
  { value: 'proposal', label: 'Proposta' },
  { value: 'negotiation', label: 'Negociação' },
  { value: 'won', label: 'Ganho' },
  { value: 'lost', label: 'Perdido' }
];

export const DispatchControls: React.FC<DispatchControlsProps> = ({
  campaignData,
  processedData,
  funnels,
  dispatchChannel,
  setDispatchChannel,
  isIntegrationConfigured,
  isEmailConfigured,
  isCreating,
  isDispatching,
  createdCampaignId,
  onCreateCampaign,
  onDispatchCampaign,
  onBack
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>🚀 Executar Campanha</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Canal de Disparo */}
          <div className="space-y-4">
            <Label>Selecione o canal para disparo:</Label>
            <RadioGroup 
              value={dispatchChannel} 
              onValueChange={(value: 'whatsapp' | 'email' | 'both') => setDispatchChannel(value)}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="whatsapp" id="whatsapp" disabled={!isIntegrationConfigured} />
                <Label htmlFor="whatsapp" className={!isIntegrationConfigured ? 'text-gray-400' : ''}>
                  <MessageSquare className="w-4 h-4 inline mr-2" />
                  WhatsApp {!isIntegrationConfigured && '(não configurado)'}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="email" id="email" disabled={!isEmailConfigured} />
                <Label htmlFor="email" className={!isEmailConfigured ? 'text-gray-400' : ''}>
                  <Mail className="w-4 h-4 inline mr-2" />
                  E-mail {!isEmailConfigured && '(não configurado)'}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="both" id="both" disabled={!isIntegrationConfigured || !isEmailConfigured} />
                <Label htmlFor="both" className={!isIntegrationConfigured || !isEmailConfigured ? 'text-gray-400' : ''}>
                  <Send className="w-4 h-4 inline mr-2" />
                  Ambos {(!isIntegrationConfigured || !isEmailConfigured) && '(configuração incompleta)'}
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Resumo */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Resumo da Campanha:</h4>
            <ul className="text-sm space-y-1">
              <li>• <strong>Nome:</strong> {campaignData.name || 'Não informado'}</li>
              <li>• <strong>Funil:</strong> {funnels?.find(f => f.id === campaignData.funnel_id)?.name || 'Não selecionado'}</li>
              <li>• <strong>Etapa:</strong> {stages.find(s => s.value === campaignData.stage)?.label || 'Não selecionada'}</li>
              <li>• <strong>Canal:</strong> {dispatchChannel === 'both' ? 'WhatsApp + E-mail' : dispatchChannel === 'whatsapp' ? 'WhatsApp' : 'E-mail'}</li>
              <li>• <strong>Leads:</strong> {processedData?.length || 0} importados</li>
            </ul>
          </div>

          {/* Botões */}
          <div className="flex flex-col gap-3">
            <Button 
              onClick={onCreateCampaign}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={isCreating}
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando Campanha...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Criar Campanha
                </>
              )}
            </Button>

            {createdCampaignId && (
              <Button 
                onClick={onDispatchCampaign}
                className="bg-green-600 hover:bg-green-700"
                disabled={isDispatching || !processedData?.length}
              >
                {isDispatching ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Disparando...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Disparar via {dispatchChannel === 'both' ? 'WhatsApp + E-mail' : dispatchChannel} ({processedData?.length || 0} leads)
                  </>
                )}
              </Button>
            )}
          </div>

          <div className="flex justify-start">
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar: Editar Criativo
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
