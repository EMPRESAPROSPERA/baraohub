import { useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Compass, Sparkles, Target, Users, Calendar, DollarSign } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";

const MktPlanner = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [strategy, setStrategy] = useState<any>(null);
  const [formData, setFormData] = useState({
    objective: '',
    budget: '',
    product: '',
    duration: '',
    audience: ''
  });

  const handleGenerate = useCallback(async () => {
    if (!formData.objective || !formData.budget || !formData.product || !formData.duration) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setStrategy(null); // Limpa estratégia anterior
    
    try {
      const { data, error } = await supabase.functions.invoke('marketing-strategy-generator', {
        body: {
          objective: formData.objective,
          budget: parseFloat(formData.budget),
          product_info: formData.product,
          duration: formData.duration,
          target_audience: formData.audience
        }
      });

      if (error) {
        console.error('Erro da edge function:', error);
        throw new Error(error.message || 'Erro ao invocar função');
      }

      if (!data || !data.strategy) {
        console.error('Resposta inválida:', data);
        throw new Error('Resposta da IA está em formato inválido');
      }

      console.log('Estratégia gerada com sucesso:', data.strategy);
      setStrategy(data.strategy);
      
      toast({
        title: "Estratégia gerada!",
        description: "A IA criou um plano personalizado para sua campanha.",
      });
    } catch (error: any) {
      console.error('Erro ao gerar estratégia:', error);
      toast({
        title: "Erro ao gerar estratégia",
        description: error?.message || "Não foi possível gerar a estratégia. Tente novamente.",
        variant: "destructive"
      });
      setStrategy(null);
    } finally {
      setIsGenerating(false);
    }
  }, [formData, toast]);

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
              <Select value={formData.objective} onValueChange={(value) => setFormData({...formData, objective: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Aumentar Vendas">Aumentar Vendas</SelectItem>
                  <SelectItem value="Gerar Leads">Gerar Leads</SelectItem>
                  <SelectItem value="Fortalecer Marca">Fortalecer Marca</SelectItem>
                  <SelectItem value="Aumentar Tráfego">Aumentar Tráfego</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget">Orçamento Mensal (R$)</Label>
              <Input 
                type="number" 
                placeholder="Ex: 5000"
                value={formData.budget}
                onChange={(e) => setFormData({...formData, budget: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product">Produto/Serviço</Label>
              <Input 
                placeholder="Ex: Roupas fitness femininas"
                value={formData.product}
                onChange={(e) => setFormData({...formData, product: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Duração da Campanha</Label>
              <Select value={formData.duration} onValueChange={(value) => setFormData({...formData, duration: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 dias</SelectItem>
                  <SelectItem value="60">60 dias</SelectItem>
                  <SelectItem value="90">90 dias</SelectItem>
                  <SelectItem value="120">120 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="audience">Público-Alvo (opcional)</Label>
            <Textarea 
              placeholder="Ex: Mulheres 25-40 anos, interessadas em fitness..."
              rows={3}
              value={formData.audience}
              onChange={(e) => setFormData({...formData, audience: e.target.value})}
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
                  <p className="font-semibold">{strategy.objective || 'Não informado'}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <DollarSign className="h-4 w-4" />
                    Orçamento
                  </div>
                  <p className="font-semibold">
                    {strategy.budget ? `R$ ${Number(strategy.budget).toLocaleString('pt-BR')}` : 'Não informado'}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Users className="h-4 w-4" />
                    Público-Alvo
                  </div>
                  <p className="font-semibold">{strategy.target_audience || 'Não especificado'}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    Duração
                  </div>
                  <p className="font-semibold">{strategy.duration ? `${strategy.duration} dias` : 'Não informado'}</p>
                </div>
              </div>

              {strategy.strategy_content?.recommended_channels && Array.isArray(strategy.strategy_content.recommended_channels) && (
                <div className="space-y-2">
                  <Label>Canais Recomendados</Label>
                  <div className="flex flex-wrap gap-2">
                    {strategy.strategy_content.recommended_channels.map((channel: string, idx: number) => (
                      <Badge key={`${channel}-${idx}`} variant="secondary">
                        {channel}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {strategy.strategy_content?.audience_insights && (
                <div className="p-4 bg-muted rounded-lg">
                  <Label className="mb-2 block">Insights do Público</Label>
                  {typeof strategy.strategy_content.audience_insights === 'string' ? (
                    <p className="text-sm whitespace-pre-wrap">{strategy.strategy_content.audience_insights}</p>
                  ) : typeof strategy.strategy_content.audience_insights === 'object' ? (
                    <div className="space-y-2 text-sm">
                      {Object.entries(strategy.strategy_content.audience_insights).map(([key, value]) => (
                        <div key={key} className="border-l-2 border-primary/20 pl-3 py-1">
                          <strong className="text-foreground capitalize">{key.replace(/_/g, ' ')}: </strong>
                          {typeof value === 'object' && value !== null ? (
                            <pre className="mt-1 p-2 bg-muted-foreground/5 rounded text-xs overflow-x-auto">
                              {JSON.stringify(value, null, 2)}
                            </pre>
                          ) : (
                            <span className="text-muted-foreground">{String(value)}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <pre className="text-xs overflow-x-auto p-2 bg-muted-foreground/5 rounded">
                      {JSON.stringify(strategy.strategy_content.audience_insights, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              {strategy.strategy_content?.budget_allocation && (
                <div className="p-4 bg-muted rounded-lg">
                  <Label className="mb-2 block">Distribuição de Orçamento</Label>
                  {typeof strategy.strategy_content.budget_allocation === 'string' ? (
                    <p className="text-sm">{strategy.strategy_content.budget_allocation}</p>
                  ) : typeof strategy.strategy_content.budget_allocation === 'object' ? (
                    <div className="space-y-2 text-sm">
                      {Object.entries(strategy.strategy_content.budget_allocation).map(([key, value]) => (
                        <div key={key} className="flex justify-between">
                          <span className="font-medium capitalize">{key.replace(/_/g, ' ')}:</span>
                          <span>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}

              {strategy.strategy_content?.content_strategy && (
                <div className="p-4 bg-muted rounded-lg">
                  <Label className="mb-2 block">Estratégia de Conteúdo</Label>
                  {typeof strategy.strategy_content.content_strategy === 'string' ? (
                    <p className="text-sm">{strategy.strategy_content.content_strategy}</p>
                  ) : typeof strategy.strategy_content.content_strategy === 'object' ? (
                    <div className="space-y-2 text-sm">
                      {Object.entries(strategy.strategy_content.content_strategy).map(([key, value]) => (
                        <div key={key}>
                          <span className="font-medium capitalize">{key.replace(/_/g, ' ')}: </span>
                          <span>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}

              {strategy.strategy_content?.kpis && (
                <div className="p-4 bg-muted rounded-lg">
                  <Label className="mb-2 block">KPIs Principais</Label>
                  {typeof strategy.strategy_content.kpis === 'string' ? (
                    <p className="text-sm">{strategy.strategy_content.kpis}</p>
                  ) : Array.isArray(strategy.strategy_content.kpis) ? (
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      {strategy.strategy_content.kpis.map((kpi: any, idx: number) => (
                        <li key={idx}>{typeof kpi === 'object' ? JSON.stringify(kpi) : String(kpi)}</li>
                      ))}
                    </ul>
                  ) : typeof strategy.strategy_content.kpis === 'object' ? (
                    <div className="space-y-1 text-sm">
                      {Object.entries(strategy.strategy_content.kpis).map(([key, value]) => (
                        <div key={key}>
                          <span className="font-medium capitalize">{key.replace(/_/g, ' ')}: </span>
                          <span>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}

              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Próximos Passos
                </h4>
                {strategy.strategy_content?.next_steps && Array.isArray(strategy.strategy_content.next_steps) ? (
                  <ol className="list-decimal list-inside space-y-1 text-sm">
                    {strategy.strategy_content.next_steps.map((step: string, idx: number) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-sm">
                    <li>Crie seus criativos usando a IA (aba "Criativos com IA")</li>
                    <li>Escreva os copies com a ferramenta de Copywriting</li>
                    <li>Configure o rastreamento e pixels</li>
                    <li>Agende suas publicações no calendário</li>
                    <li>Lance sua campanha e monitore os resultados</li>
                  </ol>
                )}
              </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MktPlanner;
