import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { useToast } from "@/core/ui/hooks/useToast";
import { useUpdateCampaignCreative } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { CampaignCreative } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { 
  ExternalLink, 
  CheckCircle, 
  AlertCircle, 
  Copy,
  Loader2,
  Play
} from 'lucide-react';

interface MetaPublishingInterfaceProps {
  creative: CampaignCreative;
  onClose: () => void;
}

export function MetaPublishingInterface({ creative, onClose }: MetaPublishingInterfaceProps) {
  const [metaCampaignId, setMetaCampaignId] = useState(creative.meta_campaign_id || '');
  const [metaAdsetId, setMetaAdsetId] = useState(creative.meta_adset_id || '');
  const [metaCreativeId, setMetaCreativeId] = useState(creative.meta_creative_id || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { toast } = useToast();
  const updateCreative = useUpdateCampaignCreative();

  const handlePublish = async () => {
    if (!metaCampaignId || !metaAdsetId || !metaCreativeId) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os IDs do Meta para continuar.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await updateCreative.mutateAsync({
        id: creative.id,
        meta_campaign_id: metaCampaignId,
        meta_adset_id: metaAdsetId,
        meta_creative_id: metaCreativeId,
        publication_status: 'publicado_meta',
        published_to_meta_at: new Date().toISOString(),
        workflow_status: 'publicado'
      });

      toast({
        title: "Criativo publicado!",
        description: "Os dados do Meta foram vinculados com sucesso.",
      });

      onClose();
    } catch (error) {
      toast({
        title: "Erro ao publicar",
        description: "Não foi possível vincular os dados do Meta.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Texto copiado para área de transferência.",
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            Publicar no Meta Business
          </DialogTitle>
          <DialogDescription>
            Vincule este criativo com o anúncio publicado no Meta Business Manager
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações do Criativo */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">{creative.ad_name}</CardTitle>
              <CardDescription>
                Conjunto #{creative.ad_number} • Campanha: {creative.campaign_id}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {creative.copy_text && (
                <div>
                  <Label className="text-sm font-medium">Copy do Anúncio</Label>
                  <div className="bg-muted/50 p-3 rounded-lg mt-1 relative group">
                    <p className="text-sm pr-8">{creative.copy_text}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                      onClick={() => copyToClipboard(creative.copy_text!)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}
              
              {creative.media_url && (
                <div>
                  <Label className="text-sm font-medium">Mídia</Label>
                  <div className="bg-muted/50 rounded-lg p-2 mt-1">
                    <img 
                      src={creative.media_url} 
                      alt="Preview"
                      className="w-full max-h-32 object-cover rounded"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Instruções */}
          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ExternalLink className="h-4 w-4" />
                Como obter os IDs do Meta
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="text-xs">1</Badge>
                <p>Publique o anúncio manualmente no Meta Business Manager</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="text-xs">2</Badge>
                <p>Copie os IDs da campanha, conjunto de anúncios e criativo</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="text-xs">3</Badge>
                <p>Cole os IDs abaixo para iniciar o monitoramento automático</p>
              </div>
            </CardContent>
          </Card>

          {/* Formulário de IDs */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="campaign-id">ID da Campanha no Meta *</Label>
                <Input
                  id="campaign-id"
                  placeholder="Ex: 120210000000000"
                  value={metaCampaignId}
                  onChange={(e) => setMetaCampaignId(e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="adset-id">ID do Conjunto de Anúncios *</Label>
                <Input
                  id="adset-id"
                  placeholder="Ex: 120210000000001"
                  value={metaAdsetId}
                  onChange={(e) => setMetaAdsetId(e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="creative-id">ID do Criativo/Anúncio *</Label>
                <Input
                  id="creative-id"
                  placeholder="Ex: 120210000000002"
                  value={metaCreativeId}
                  onChange={(e) => setMetaCreativeId(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          {/* Status Atual */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {creative.publication_status === 'publicado_meta' ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Publicado no Meta</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-orange-600" />
                      <span className="text-sm font-medium">Aguardando Publicação</span>
                    </>
                  )}
                </div>
                
                {creative.published_to_meta_at && (
                  <span className="text-xs text-muted-foreground">
                    Publicado em {new Date(creative.published_to_meta_at).toLocaleDateString('pt-BR')}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Botões de Ação */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handlePublish}
              disabled={isSubmitting || !metaCampaignId || !metaAdsetId || !metaCreativeId}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Publicando...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Publicar e Monitorar
                </>
              )}
            </Button>
            
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
