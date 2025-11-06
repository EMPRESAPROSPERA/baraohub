import { useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { CalendarClock, Plus, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

const PostCalendar = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const { data: scheduledPosts = [], isLoading } = useQuery({
    queryKey: ['scheduled-posts', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      console.log('[PostCalendar] 🔍 Buscando posts agendados para company:', companyId);

      // ✅ CORRIGIDO: scheduled_posts usa company_id
      const { data, error } = await supabase
        .from('scheduled_posts')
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

  const handleDelete = useCallback(async (postId: string) => {
    try {
      const { error } = await supabase
        .from('scheduled_posts')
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
            <Button>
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
                        {new Date(post.scheduled_date).toLocaleDateString('pt-BR')} às {post.scheduled_time}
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
    </div>
  );
};

export default PostCalendar;
