import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SearchCheck, TrendingUp, Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ContentMiningAI = () => {
  const { toast } = useToast();

  const trendingContent = [
    {
      id: 1,
      platform: "Instagram",
      type: "Reels",
      description: "Transformação fitness antes/depois",
      performance: "2.3M visualizações",
      engagement: "15.2% CTR",
      hook: "POV: Você 3 meses depois de treinar com consistência",
    },
    {
      id: 2,
      platform: "Meta Ads",
      type: "Carrossel",
      description: "Produto com depoimentos",
      performance: "ROAS 4.5x",
      engagement: "8.7% CTR",
      hook: "Isso mudou minha vida! Veja os resultados reais...",
    },
    {
      id: 3,
      platform: "TikTok",
      type: "Vídeo Curto",
      description: "Tutorial rápido do produto",
      performance: "890K visualizações",
      engagement: "12.1% CTR",
      hook: "Você está usando errado! Veja a forma certa em 15s",
    },
  ];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Texto copiado para a área de transferência",
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SearchCheck className="h-5 w-5" />
            Garimpo de Conteúdo com IA
          </CardTitle>
          <CardDescription>
            Descubra o que está funcionando no seu nicho e replique o sucesso
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input placeholder="Ex: fitness, moda feminina, alimentação saudável..." />
            <Button>
              <SearchCheck className="h-4 w-4 mr-2" />
              Buscar
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            A IA irá buscar criativos virais, copies de alta conversão e campanhas de sucesso no seu mercado.
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {trendingContent.map((content) => (
          <Card key={content.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{content.description}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline">{content.platform}</Badge>
                    <Badge variant="secondary">{content.type}</Badge>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Performance</div>
                  <div className="font-semibold flex items-center gap-1">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    {content.performance}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Engajamento</div>
                  <div className="font-semibold">{content.engagement}</div>
                </div>
              </div>

              <div className="p-3 bg-muted rounded-lg">
                <div className="text-sm font-medium mb-1">Hook usado:</div>
                <p className="text-sm italic">"{content.hook}"</p>
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleCopy(content.hook)}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Hook
                </Button>
                <Button variant="outline" size="sm">
                  Adaptar para Mim
                </Button>
              </div>

              <div className="text-xs text-muted-foreground border-l-2 border-primary pl-3">
                <strong>Por que funciona:</strong> Este formato gera curiosidade imediata e promete 
                uma transformação/solução rápida, elementos que aumentam o CTR em 40% segundo estudos.
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ContentMiningAI;
