/**
 * Aba de Envio do Disparo - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useCallback, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { ArrowLeft, Loader2, Send, Upload } from 'lucide-react';
import { useDispatch } from '../../hooks/useDispatch';
import { useCreateMassCampaign } from '../../hooks/useMassCampaigns';
import { useToast } from '@/core/ui/hooks/useToast';

interface SendTabProps {
  campaignData: unknown;
  updateCampaignData: (updates: unknown) => void;
  onBack: () => void;
}

export const SendTab: React.FC<SendTabProps> = ({ 
  campaignData, 
  updateCampaignData, 
  onBack 
}) => {
  const [leadsFile, setLeadsFile] = useState<File | null>(null);
  const [instanceName, setInstanceName] = useState('');
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const { toast } = useToast();
  
  const createCampaign = useCreateMassCampaign();
  const { dispatchCampaign, isDispatching, dispatchChannel, setDispatchChannel } = useDispatch();

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLeadsFile(file);
      toast({
        title: "Arquivo selecionado",
        description: `${file.name} pronto para processamento`,
      });
    }
  }, [toast]);

  const handleCreateAndDispatch = useCallback(async () => {
    try {
      // Criar campanha
      const campaign = await createCampaign.mutateAsync({
        name: campaignData.name,
        message_template: campaignData.message,
        status: 'draft',
        leads_count: 0,
      });

      // TODO: Processar arquivo de leads e fazer disparo
      toast({
        title: "Sucesso",
        description: "Campanha criada! Processamento de leads será implementado.",
      });
    } catch (error: unknown) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar campanha",
        variant: "destructive",
      });
    }
  }, [campaignData, createCampaign, toast]);

  return (
    <div className="space-y-6">
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Configurar Envio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="instance-name" className="text-[--color-foreground]">Nome da Instância WhatsApp</Label>
            <Input
              id="instance-name"
              placeholder="Ex: minha-instancia"
              value={instanceName}
              onChange={(e) => setInstanceName(e.target.value)}
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-url" className="text-[--color-foreground]">URL da API Evolution</Label>
            <Input
              id="api-url"
              placeholder="https://api.evolution.com"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-key" className="text-[--color-foreground]">Chave da API</Label>
            <Input
              id="api-key"
              type="password"
              placeholder="Sua chave da API"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[--color-foreground]">Upload de Leads (Excel)</Label>
            <div className="border-2 border-dashed border-[--color-border] rounded-lg p-8 text-center">
              <Upload className="h-12 w-12 mx-auto mb-4 text-[--color-muted-foreground]" />
              <p className="text-sm text-[--color-muted-foreground] mb-2">
                Faça upload do arquivo Excel com os leads
              </p>
              <Input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
                id="leads-upload"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('leads-upload')?.click()}
                className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
              >
                Selecionar Arquivo
              </Button>
              {leadsFile && (
                <p className="mt-2 text-sm text-[--color-foreground]">
                  Arquivo selecionado: {leadsFile.name}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <Button 
              onClick={onBack}
              variant="outline"
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
            <Button 
              onClick={handleCreateAndDispatch}
              disabled={createCampaign.isPending || isDispatching || !instanceName || !apiUrl || !apiKey}
              className="bg-[--color-primary] text-white"
            >
              {(createCampaign.isPending || isDispatching) ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Criar e Enviar
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

