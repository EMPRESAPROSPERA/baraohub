import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Compass, Sparkles, Target, Users, Calendar, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MktPlanner = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [strategy, setStrategy] = useState<any>(null);

  const handleGenerate = () => {
    setIsGenerating(true);
    // Simulação de geração de estratégia
    setTimeout(() => {
      setStrategy({
        objective: "Aumentar vendas em 30%",
        channels: ["Meta Ads", "Google Ads", "Instagram"],
        audience: "Mulheres 25-45 anos, classe B/C",
        budget: "R$ 5.000/mês",
        duration: "90 dias"
      });
      setIsGenerating(false);
      toast({
        title: "Estratégia gerada!",
        description: "A IA criou um plano personalizado para sua campanha.",
      });
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-5 w-5" />
            Planejamento Inteligente com IA
          </CardTitle>
          <CardDescription>
            Responda algumas perguntas e deixe a IA montar sua estratégia completa
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="objective">Objetivo da Campanha</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vendas">Aumentar Vendas</SelectItem>
                  <SelectItem value="leads">Gerar Leads</SelectItem>
                  <SelectItem value="branding">Fortalecer Marca</SelectItem>
                  <SelectItem value="trafego">Aumentar Tráfego</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget">Orçamento Mensal (R$)</Label>
              <Input type="number" placeholder="Ex: 5000" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product">Produto/Serviço</Label>
              <Input placeholder="Ex: Roupas fitness femininas" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Duração da Campanha</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 dias</SelectItem>
                  <SelectItem value="60">60 dias</SelectItem>
                  <SelectItem value="90">90 dias</SelectItem>
                  <SelectItem value="custom">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="audience">Público-Alvo (opcional)</Label>
            <Textarea 
              placeholder="Ex: Mulheres 25-40 anos, interessadas em fitness..."
              rows={3}
            />
          </div>

          <Button 
            onClick={handleGenerate} 
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating ? (
              <>Gerando estratégia...</>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Gerar Estratégia com IA
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {strategy && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Sua Estratégia Personalizada
            </CardTitle>
            <CardDescription>
              Gerada por IA baseada nas suas informações
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Target className="h-4 w-4" />
                  Objetivo
                </div>
                <p className="font-semibold">{strategy.objective}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <DollarSign className="h-4 w-4" />
                  Orçamento
                </div>
                <p className="font-semibold">{strategy.budget}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Users className="h-4 w-4" />
                  Público-Alvo
                </div>
                <p className="font-semibold">{strategy.audience}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  Duração
                </div>
                <p className="font-semibold">{strategy.duration}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Canais Recomendados</Label>
              <div className="flex flex-wrap gap-2">
                {strategy.channels.map((channel: string) => (
                  <Badge key={channel} variant="secondary">
                    {channel}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Próximos Passos
              </h4>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Crie seus criativos usando a IA (aba "Criativos com IA")</li>
                <li>Escreva os copies com a ferramenta de Copywriting</li>
                <li>Configure o rastreamento e pixels</li>
                <li>Agende suas publicações no calendário</li>
                <li>Lance sua campanha e monitore os resultados</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MktPlanner;
