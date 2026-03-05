import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { CalendarClock, Clock, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useModal } from "@/core/ui/hooks/useModal";
import { useMarketing } from "@/modules/comercial/marketing/nicho/madereira/context/MarketingContext";
import { formatDateLocal } from "@/core/utils/formatters";

const PostCalendar = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { isOpen, openModal, closeModal } = useModal();
  const { selectedCreative, setSelectedCreative } = useMarketing();

  const [formData, setFormData] = useState({
    platform: "",
    post_type: "",
    scheduled_date: "",
    scheduled_time: "",
    content: "",
  });

  // Preencher conteúdo automaticamente quando vem de Criativos
  useEffect(() => {
    if (selectedCreative) {
      const fullContent = `${selectedCreative.caption}${selectedCreative.hashtags ? '\n\n' + selectedCreative.hashtags : ''}`;
      setFormData(prev => ({
        ...prev,
        content: fullContent
      }));
      // Limpar criativo selecionado para evitar preenchimento em futuras visitas
      setSelectedCreative(null);
    }
  }, [selectedCreative, setSelectedCreative]);

  const { data: scheduledPosts = [], isLoading } = useQuery({
    queryKey: ['scheduled-posts', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      console.log('[PostCalendar] 🔍 Buscando posts agendados para company:', companyId);

      // ✅ CORRIGIDO: scheduled_posts usa company_id
      const { data, error } = await supabase
        .from('vw_mod_marketing_scheduled_posts')
        .select('*')
        .eq('company_id', companyId)
        .eq('status', 'scheduled')
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      console.log('[PostCalendar] ✅ Posts encontrados:', data?.length || 0);
      return data || [];
    },
    enabled: !!companyId,
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!companyId) throw new Error("Empresa não identificada");

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const { error } = await supabase
        .from('vw_mod_marketing_scheduled_posts')
        .insert({
          company_id: companyId,
          user_id: user.id,
          platform: data.platform,
          post_type: data.post_type,
          scheduled_date: data.scheduled_date,
          scheduled_time: data.scheduled_time,
          content: data.content,
          status: 'scheduled',
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-posts', companyId] });
      toast({
        title: "Post agendado",
        description: "Seu post foi agendado com sucesso.",
      });
      closeModal();
      setFormData({
        platform: "",
        post_type: "",
        scheduled_date: "",
        scheduled_time: "",
        content: "",
      });
    },
    onError: (error) => {
      console.error('Erro ao criar agendamento:', error);
      toast({
        title: "Erro",
        description: "Não foi possível agendar o post.",
        variant: "destructive"
      });
    }
  });

  const handleDelete = useCallback(async (postId: string) => {
    try {
      const { error } = await supabase
        .from('vw_mod_marketing_scheduled_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['scheduled-posts'] });
      toast({
        title: "Post removido",
        description: "O agendamento foi cancelado com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao deletar post:', error);
      toast({
        title: "Erro",
        description: "Não foi possível cancelar o agendamento.",
        variant: "destructive"
      });
    }
  }, [queryClient, toast]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.platform || !formData.post_type || !formData.scheduled_date || !formData.scheduled_time || !formData.content) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos para agendar o post.",
        variant: "destructive"
      });
      return;
    }

    createPostMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5" />
                Calendário & Agendamentos
              </CardTitle>
              <CardDescription>
                Planeje e agende suas publicações com recomendações da IA
              </CardDescription>
            </div>
            <Button onClick={openModal}>
              <Plus className="h-4 w-4 mr-2" />
              Agendar Post
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 mb-4">
            <h4 className="font-semibold mb-2">🤖 Recomendações da IA</h4>
            <ul className="space-y-1 text-sm">
              <li>• Melhor dia: <strong>Terça e Quinta</strong> (maior engajamento)</li>
              <li>• Melhor horário: <strong>09h-11h e 19h-21h</strong></li>
              <li>• Frequência ideal: <strong>1-2 posts por dia</strong></li>
              <li>• Formato de destaque: <strong>Reels</strong> (70% mais alcance)</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="text-center text-muted-foreground py-8">
          Carregando agendamentos...
        </div>
      ) : scheduledPosts.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            Nenhum post agendado ainda. Clique em "Agendar Post" para começar.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {scheduledPosts.map((post) => (
            <Card key={post.id}>
              <CardContent className="pt-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        {formatDateLocal(post.scheduled_date)} às {post.scheduled_time}
                      </span>
                      <Badge variant="outline">{post.platform}</Badge>
                      <Badge variant="secondary">{post.post_type}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{post.content.substring(0, 100)}...</p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-destructive"
                      onClick={() => handleDelete(post.id)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={closeModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Agendar Novo Post</DialogTitle>
            <DialogDescription>
              Preencha as informações para agendar sua publicação
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="platform">Plataforma</Label>
                <Select 
                  value={formData.platform} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, platform: value }))}
                >
                  <SelectTrigger id="platform">
                    <SelectValue placeholder="Selecione a plataforma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Instagram">Instagram</SelectItem>
                    <SelectItem value="Facebook">Facebook</SelectItem>
                    <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                    <SelectItem value="Twitter">Twitter</SelectItem>
                    <SelectItem value="TikTok">TikTok</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="post_type">Tipo de Post</Label>
                <Select 
                  value={formData.post_type} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, post_type: value }))}
                >
                  <SelectTrigger id="post_type">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Feed">Feed</SelectItem>
                    <SelectItem value="Stories">Stories</SelectItem>
                    <SelectItem value="Reels">Reels</SelectItem>
                    <SelectItem value="Carrossel">Carrossel</SelectItem>
                    <SelectItem value="Video">Vídeo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="scheduled_date">Data</Label>
                  <Input
                    id="scheduled_date"
                    type="date"
                    value={formData.scheduled_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduled_date: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="scheduled_time">Horário</Label>
                  <Input
                    id="scheduled_time"
                    type="time"
                    value={formData.scheduled_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduled_time: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="content">Conteúdo do Post</Label>
                <Textarea
                  id="content"
                  placeholder="Digite o texto do post..."
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={4}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createPostMutation.isPending}>
                {createPostMutation.isPending ? "Agendando..." : "Agendar Post"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PostCalendar;
