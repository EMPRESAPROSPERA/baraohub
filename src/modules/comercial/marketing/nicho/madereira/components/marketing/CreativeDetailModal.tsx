
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Copy, Download, FileText, History, Image as ImageIcon, MessageCircle, Save, Upload } from 'lucide-react';
import { CampaignCreative, STATUS_COLORS, STATUS_LABELS } from "../../types/creative";
import { CreativeStatusButton } from './CreativeStatusButton';
import { CreativeComments } from './CreativeComments';
import { CreativeHistory } from './CreativeHistory';
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface CreativeDetailModalProps {
  creative: CampaignCreative;
  isOpen: boolean;
  onClose: () => void;
}

export const CreativeDetailModal = ({ creative, isOpen, onClose }: CreativeDetailModalProps) => {
  const [activeTab, setActiveTab] = useState('planejamento');
  const [formData, setFormData] = useState({
    pdf_planejamento_url: creative.pdf_planejamento_url || '',
    notas_estrategicas: creative.notas_estrategicas || '',
    publico_alvo: creative.publico_alvo || '',
    referencias_links: creative.referencias_links || '',
    copy_text: creative.copy_text || '',
    copy_status: creative.copy_status || 'rascunho',
    media_url: creative.media_url || '',
    legenda_post: creative.legenda_post || '',
    midia_status: creative.midia_status || 'rascunho'
  });
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateCreative = useMutation({
    mutationFn: async (data: Partial<CampaignCreative>) => {
      const { error } = await supabase
        .from('campaign_creatives')
        .update(data)
        .eq('id', creative.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-creatives'] });
      toast({
        title: "Criativo atualizado",
        description: "As alterações foram salvas com sucesso.",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao atualizar criativo",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileUpload = async (file: File, field: string) => {
    if (!file) return;

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${creative.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('creative-assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('creative-assets')
        .getPublicUrl(fileName);

      handleInputChange(field, urlData.publicUrl);
      
      toast({
        title: "Arquivo enviado",
        description: "O arquivo foi enviado com sucesso.",
      });
    } catch (error: unknown) {
      toast({
        title: "Erro no upload",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    await updateCreative.mutateAsync(formData);
  };

  const handleCopyCopy = () => {
    if (formData.copy_text) {
      navigator.clipboard.writeText(formData.copy_text);
      toast({
        title: "Copy copiada",
        description: "O texto foi copiado para a área de transferência.",
      });
    }
  };

  const handleExtractCopy = async () => {
    if (!formData.copy_text) {
      toast({
        title: "Erro",
        description: "É necessário ter uma copy para extrair.",
        variant: "destructive",
      });
      return;
    }

    try {
      await updateCreative.mutateAsync({
        ...formData,
        workflow_status: 'em_desenvolvimento'
      });
      
      toast({
        title: "Copy extraída",
        description: "Copy extraída com sucesso. Status alterado para Em Desenvolvimento.",
      });
    } catch (error) {
      toast({
        title: "Erro ao extrair copy",
        description: "Não foi possível extrair a copy.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {creative.ad_name}
          </DialogTitle>
          <div className="flex items-center gap-2">
            <Badge className={STATUS_COLORS[creative.workflow_status as keyof typeof STATUS_COLORS]}>
              {STATUS_LABELS[creative.workflow_status as keyof typeof STATUS_LABELS]}
            </Badge>
            <CreativeStatusButton
              currentStatus={creative.workflow_status as unknown}
              creativeId={creative.id}
              onStatusUpdate={() => queryClient.invalidateQueries({ queryKey: ['campaign-creatives'] })}
            />
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="planejamento" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Planejamento
            </TabsTrigger>
            <TabsTrigger value="copy" className="flex items-center gap-2">
              <Copy className="h-4 w-4" />
              Copy
            </TabsTrigger>
            <TabsTrigger value="midia" className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4" />
              Mídia
            </TabsTrigger>
            <TabsTrigger value="comentarios" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Comentários
            </TabsTrigger>
            <TabsTrigger value="historico" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="planejamento" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Planejamento Estratégico</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="pdf-upload">PDF do Planejamento</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Input
                      id="pdf-upload"
                      type="file"
                      accept=".pdf,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'pdf_planejamento_url');
                      }}
                      disabled={isUploading}
                    />
                    {formData.pdf_planejamento_url && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(formData.pdf_planejamento_url, '_blank')}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="notas-estrategicas">Notas Estratégicas</Label>
                  <Textarea
                    id="notas-estrategicas"
                    value={formData.notas_estrategicas}
                    onChange={(e) => handleInputChange('notas_estrategicas', e.target.value)}
                    placeholder="Descreva a estratégia da campanha..."
                    className="min-h-[100px]"
                  />
                </div>

                <div>
                  <Label htmlFor="publico-alvo">Público-alvo</Label>
                  <Input
                    id="publico-alvo"
                    value={formData.publico_alvo}
                    onChange={(e) => handleInputChange('publico_alvo', e.target.value)}
                    placeholder="Ex: Homens e mulheres, 25-45 anos, interessados em investimentos"
                  />
                </div>

                <div>
                  <Label htmlFor="referencias-links">Referências e Links</Label>
                  <Textarea
                    id="referencias-links"
                    value={formData.referencias_links}
                    onChange={(e) => handleInputChange('referencias_links', e.target.value)}
                    placeholder="Cole aqui links de referência, benchmarks, etc..."
                    className="min-h-[80px]"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="copy" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Copy do Anúncio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="copy-text">Texto da Copy</Label>
                  <Textarea
                    id="copy-text"
                    value={formData.copy_text}
                    onChange={(e) => handleInputChange('copy_text', e.target.value)}
                    placeholder="Escreva aqui o texto do anúncio..."
                    className="min-h-[200px]"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm text-muted-foreground">
                      {formData.copy_text?.length || 0} caracteres
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopyCopy}
                        disabled={!formData.copy_text}
                      >
                        <Copy className="h-4 w-4 mr-1" />
                        Copiar Copy
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleExtractCopy}
                        disabled={!formData.copy_text}
                      >
                        Extrair Copy
                      </Button>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="copy-status">Status da Copy</Label>
                  <Select 
                    value={formData.copy_status} 
                    onValueChange={(value) => handleInputChange('copy_status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rascunho">Rascunho</SelectItem>
                      <SelectItem value="em_revisao">Em Revisão</SelectItem>
                      <SelectItem value="finalizado">Finalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="midia" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Mídia do Anúncio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="media-upload">Upload de Mídia</Label>
                  <Input
                    id="media-upload"
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, 'media_url');
                    }}
                    disabled={isUploading}
                  />
                  {formData.media_url && (
                    <div className="mt-2">
                      <img 
                        src={formData.media_url} 
                        alt="Preview" 
                        className="max-w-full h-48 object-cover rounded-lg"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="legenda-post">Legenda para Post</Label>
                  <Textarea
                    id="legenda-post"
                    value={formData.legenda_post}
                    onChange={(e) => handleInputChange('legenda_post', e.target.value)}
                    placeholder="Legenda que acompanhará o post..."
                    className="min-h-[100px]"
                  />
                </div>

                <div>
                  <Label htmlFor="midia-status">Status da Mídia</Label>
                  <Select 
                    value={formData.midia_status} 
                    onValueChange={(value) => handleInputChange('midia_status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rascunho">Rascunho</SelectItem>
                      <SelectItem value="em_revisao">Em Revisão</SelectItem>
                      <SelectItem value="finalizado">Finalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="comentarios">
            <CreativeComments creativeId={creative.id} />
          </TabsContent>

          <TabsContent value="historico">
            <CreativeHistory creativeId={creative.id} />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={updateCreative.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {updateCreative.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
