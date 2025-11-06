import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Separator } from "@/core/ui/library/separator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { 
  Send, 
  Upload, 
  Users, 
  MessageSquare, 
  Clock,
  CheckCircle,
  XCircle,
  Filter,
  Download
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface BulkSendCampaign {
  id?: string;
  name: string;
  message: string;
  target_leads: string[];
  scheduled_at?: string;
  status: 'draft' | 'scheduled' | 'sending' | 'completed' | 'failed';
  sent_count: number;
  total_count: number;
  created_at: string;
}

const BulkSendInterface: React.FC = () => {
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    message: '',
    target_filter: 'all',
    scheduled_at: ''
  });
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar leads disponíveis para envio
  const { data: availableLeads = [] } = useQuery({
    queryKey: ['commercial-leads-bulk', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commercial_leads')
        .select('*')
        .eq('hub_company_id', companyId)
        .not('phone', 'is', null)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Buscar campanhas existentes
  const { data: campaigns = [] } = useQuery({
    queryKey: ['bulk-campaigns'],
    queryFn: async () => {
      // Mock data - implementar com tabela real depois
      return [
        {
          id: '1',
          name: 'Promoção Black Friday',
          message: 'Confira nossas ofertas especiais!',
          target_leads: ['1', '2', '3'],
          status: 'completed',
          sent_count: 150,
          total_count: 150,
          created_at: new Date().toISOString()
        },
        {
          id: '2', 
          name: 'Follow-up Orçamentos',
          message: 'Olá! Gostaria de saber se tem interesse em fechar o orçamento?',
          target_leads: ['4', '5'],
          status: 'sending',
          sent_count: 1,
          total_count: 2,
          created_at: new Date().toISOString()
        }
      ] as BulkSendCampaign[];
    }
  });

  // Mutation para criar campanha
  const createCampaignMutation = useMutation({
    mutationFn: async (campaignData: any) => {
      // Chamar edge function para processar envio em massa
      const response = await supabase.functions.invoke('bulk-send-messages', {
        body: {
          campaign_name: campaignData.name,
          message: campaignData.message,
          target_leads: selectedLeads,
          company_id: companyId,
          scheduled_at: campaignData.scheduled_at || null
        }
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: "Campanha criada!",
        description: "Sua campanha de disparo em massa foi iniciada."
      });
      setCampaignForm({ name: '', message: '', target_filter: 'all', scheduled_at: '' });
      setSelectedLeads([]);
      queryClient.invalidateQueries({ queryKey: ['bulk-campaigns'] });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Erro ao criar campanha de disparo.",
        variant: "destructive"
      });
    }
  });

  const handleLeadSelection = (leadId: string, selected: boolean) => {
    if (selected) {
      setSelectedLeads(prev => [...prev, leadId]);
    } else {
      setSelectedLeads(prev => prev.filter(id => id !== leadId));
    }
  };

  const handleSelectAll = () => {
    if (selectedLeads.length === availableLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(availableLeads.map(lead => lead.id));
    }
  };

  const handleSendCampaign = () => {
    if (!campaignForm.name || !campaignForm.message || selectedLeads.length === 0) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos e selecione ao menos um lead.",
        variant: "destructive"
      });
      return;
    }

    createCampaignMutation.mutate(campaignForm);
  };

  return (
    <div className="h-full flex gap-6 p-6">
      {/* Área Principal - Criação de Campanha */}
      <div className="flex-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Nova Campanha de Disparo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="campaign_name">Nome da Campanha</Label>
              <Input
                id="campaign_name"
                value={campaignForm.name}
                onChange={(e) => setCampaignForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ex: Promoção de Verão"
              />
            </div>

            <div>
              <Label htmlFor="message">Mensagem</Label>
              <Textarea
                id="message"
                value={campaignForm.message}
                onChange={(e) => setCampaignForm(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Digite a mensagem que será enviada para todos os leads selecionados..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {campaignForm.message.length}/1000 caracteres
              </p>
            </div>

            <div>
              <Label htmlFor="scheduled_at">Agendamento (opcional)</Label>
              <Input
                id="scheduled_at"
                type="datetime-local"
                value={campaignForm.scheduled_at}
                onChange={(e) => setCampaignForm(prev => ({ ...prev, scheduled_at: e.target.value }))}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {selectedLeads.length} de {availableLeads.length} leads selecionados
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={handleSelectAll}>
                {selectedLeads.length === availableLeads.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
              </Button>
            </div>

            {/* Lista de Leads */}
            <ScrollArea className="h-64 border rounded-md p-4">
              <div className="space-y-2">
                {availableLeads.map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedLeads.includes(lead.id)}
                        onChange={(e) => handleLeadSelection(lead.id, e.target.checked)}
                      />
                      <div>
                        <p className="font-medium">{lead.name || 'Nome não informado'}</p>
                        <p className="text-sm text-muted-foreground">{lead.phone}</p>
                      </div>
                    </div>
                    <Badge variant="outline">{lead.stage}</Badge>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="flex gap-2">
              <Button 
                onClick={handleSendCampaign}
                disabled={createCampaignMutation.isPending || selectedLeads.length === 0}
                className="flex-1"
              >
                <Send className="h-4 w-4 mr-2" />
                {campaignForm.scheduled_at ? 'Agendar Envio' : 'Enviar Agora'}
              </Button>
              <Button variant="outline" onClick={() => setShowPreview(!showPreview)}>
                Prévia
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Preview da Mensagem */}
        {showPreview && (
          <Card>
            <CardHeader>
              <CardTitle>Preview da Mensagem</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex items-start gap-2">
                  <div className="bg-green-500 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm">
                    W
                  </div>
                  <div>
                    <p className="font-medium">Sua Empresa</p>
                    <div className="bg-background dark:bg-background p-3 rounded-lg mt-2 max-w-sm">
                      <p className="text-sm">{campaignForm.message || 'Digite uma mensagem para ver a prévia...'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Sidebar - Campanhas Recentes */}
      <div className="w-80 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Campanhas Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-sm">{campaign.name}</h4>
                      <Badge 
                        variant={
                          campaign.status === 'completed' ? 'default' :
                          campaign.status === 'sending' ? 'secondary' :
                          campaign.status === 'failed' ? 'destructive' : 'outline'
                        }
                      >
                        {campaign.status === 'completed' && <CheckCircle className="h-3 w-3 mr-1" />}
                        {campaign.status === 'failed' && <XCircle className="h-3 w-3 mr-1" />}
                        {campaign.status === 'sending' && <Send className="h-3 w-3 mr-1" />}
                        {campaign.status}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                      {campaign.message}
                    </p>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span>Progresso</span>
                        <span>{campaign.sent_count}/{campaign.total_count}</span>
                      </div>
                      <Progress 
                        value={(campaign.sent_count / campaign.total_count) * 100} 
                        className="h-2"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BulkSendInterface;