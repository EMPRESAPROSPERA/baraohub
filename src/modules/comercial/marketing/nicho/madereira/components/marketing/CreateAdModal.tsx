
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Plus, Save, X } from 'lucide-react';
import { useCreateCampaignCreative } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface CreateAdModalProps {
  campaignId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function CreateAdModal({ campaignId, isOpen, onClose }: CreateAdModalProps) {
  const [formData, setFormData] = useState({
    ad_name: '',
    copy_text: '',
    media_url: '',
    briefing_link: '',
    comentarios: '',
    referencia_images: [] as string[],
    arquivos_briefing: [] as string[],
    priority: 5
  });

  const { user } = useAuth();
  const createCreative = useCreateCampaignCreative();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) {
      toast.error('Usuário não autenticado');
      return;
    }

    try {
      await createCreative.mutateAsync({
        campaign_id: campaignId,
        user_id: user.id,
        ad_name: formData.ad_name,
        ad_number: 0, // Será calculado automaticamente
        copy_text: formData.copy_text,
        media_url: formData.media_url,
        briefing_link: formData.briefing_link,
        comentarios: formData.comentarios,
        referencia_images: formData.referencia_images,
        arquivos_briefing: formData.arquivos_briefing,
        workflow_status: 'planejamento',
        priority: formData.priority,
        is_active: false,
        performance_data: {},
        aprovado_por: null,
        data_aprovacao: null,
        // Novos campos obrigatórios
        pdf_planejamento_url: null,
        notas_estrategicas: null,
        publico_alvo: null,
        copy_status: 'rascunho',
        midia_status: 'rascunho',
        legenda_post: null,
        referencias_links: null,
        // Meta-related fields
        meta_campaign_id: null,
        meta_adset_id: null,
        meta_creative_id: null,
        publication_status: 'nao_publicado',
        published_to_meta_at: null,
        approved_at: null,
        published_at: null,
        meta_ad_id: null
      });
      
      onClose();
      setFormData({
        ad_name: '',
        copy_text: '',
        media_url: '',
        briefing_link: '',
        comentarios: '',
        referencia_images: [],
        arquivos_briefing: [],
        priority: 5
      });
    } catch (error) {
      console.error('Erro ao criar criativo:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Criar Novo Criativo</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ad_name">Nome do Anúncio</Label>
            <Input
              id="ad_name"
              value={formData.ad_name}
              onChange={(e) => setFormData(prev => ({ ...prev, ad_name: e.target.value }))}
              placeholder="Ex: Anúncio Seguros Q4"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="briefing_link">Link do Briefing (opcional)</Label>
            <Input
              id="briefing_link"
              type="url"
              value={formData.briefing_link}
              onChange={(e) => setFormData(prev => ({ ...prev, briefing_link: e.target.value }))}
              placeholder="https://exemplo.com/briefing"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="copy_text">Texto do Anúncio</Label>
            <Textarea
              id="copy_text"
              value={formData.copy_text}
              onChange={(e) => setFormData(prev => ({ ...prev, copy_text: e.target.value }))}
              placeholder="Escreva o texto do anúncio aqui..."
              className="min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="media_url">URL da Mídia (opcional)</Label>
            <Input
              id="media_url"
              type="url"
              value={formData.media_url}
              onChange={(e) => setFormData(prev => ({ ...prev, media_url: e.target.value }))}
              placeholder="https://exemplo.com/imagem.jpg"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="comentarios">Comentários Iniciais (opcional)</Label>
            <Textarea
              id="comentarios"
              value={formData.comentarios}
              onChange={(e) => setFormData(prev => ({ ...prev, comentarios: e.target.value }))}
              placeholder="Adicione comentários ou instruções..."
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Prioridade</Label>
            <Select value={formData.priority.toString()} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: parseInt(value) }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Baixa</SelectItem>
                <SelectItem value="5">Média</SelectItem>
                <SelectItem value="10">Alta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button type="submit" disabled={createCreative.isPending}>
              <Save className="h-4 w-4 mr-2" />
              {createCreative.isPending ? 'Criando...' : 'Criar Criativo'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
