import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, Plus, Clock } from "lucide-react";

const PostCalendar = () => {
  const scheduledPosts = [
    {
      id: 1,
      date: "2025-01-15",
      time: "09:00",
      platform: "Instagram",
      type: "Feed",
      status: "scheduled",
      content: "Lançamento nova coleção fitness...",
    },
    {
      id: 2,
      date: "2025-01-15",
      time: "14:00",
      platform: "Meta Ads",
      type: "Carrossel",
      status: "scheduled",
      content: "Promoção especial 50% OFF...",
    },
    {
      id: 3,
      date: "2025-01-16",
      time: "10:00",
      platform: "Instagram",
      type: "Stories",
      status: "scheduled",
      content: "Bastidores da produção...",
    },
  ];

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

      <div className="space-y-3">
        {scheduledPosts.map((post) => (
          <Card key={post.id}>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">
                      {new Date(post.date).toLocaleDateString('pt-BR')} às {post.time}
                    </span>
                    <Badge variant="outline">{post.platform}</Badge>
                    <Badge variant="secondary">{post.type}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{post.content}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm">Editar</Button>
                  <Button variant="ghost" size="sm" className="text-destructive">
                    Cancelar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default PostCalendar;
