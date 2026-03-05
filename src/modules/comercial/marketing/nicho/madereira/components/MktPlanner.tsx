import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { ArrowRight, Calendar, Compass, DollarSign, Loader2, Save, Sparkles, Target, Users } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useMarketing } from "../context/MarketingContext";
import { useAIAvailability } from "@/core/hooks/useAIAvailability";

const MktPlanner = () => {
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const { setMiningSearchTerm, navigateToMining, setPlannerProductInfo } = useMarketing();
  const companyId = companyData?.companyId;
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [strategy, setStrategy] = useState<unknown>(null);
  const [savedStrategyId, setSavedStrategyId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    objective: '',
    budget: '',
    product: '',
    duration: '',
    audience: ''
  });

  const ai = useAIAvailability('marketing-strategy');

  // Carregar último planejamento salvo ao montar componente
  useEffect(() => {
    const loadLastStrategy = async () => {
      if (!companyId) {
        setIsLoading(false);
        return;
      }

      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from('vw_mod_marketing_strategies')
          .select('*')
          .eq('company_id', companyId)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          setSavedStrategyId(data.id);
          setStrategy(data);
          setFormData({
            objective: data.objective || '',
            budget: data.budget?.toString() || '',
            product: data.product_info || '',
            duration: data.duration?.toString() || '',
            audience: data.target_audience || ''
          });
        }
      } catch (error) {
        console.error('Erro ao carregar estratégia:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadLastStrategy();
  }, [companyId]);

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
        let errorMsg = error.message || 'Erro ao invocar função';
        
        // Extrair payload real de erro se disponível (FunctionsHttpError)
        try {
          if (error.context && typeof error.context.json === 'function') {
            const errBody = await error.context.json();
            if (errBody && errBody.error) {
              errorMsg = errBody.error;
              console.error('Detalhe interno da Função:', errBody.error);
            }
          }
        } catch (e) {
          // Ignora se não conseguir ler o json
        }
        
        throw new Error(errorMsg);
      }

      if (!data || !data.strategy) {
        console.error('Resposta inválida:', data);
        throw new Error('Resposta da IA está em formato inválido');
      }

      console.log('Estratégia gerada com sucesso:', data.strategy);
      setStrategy(data.strategy);
      setSavedStrategyId(data.strategy.id || null);
      
      toast({
        title: "Estratégia gerada!",
        description: "A IA criou um plano personalizado para sua campanha.",
      });
    } catch (error: unknown) {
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

  const handleSave = useCallback(async () => {
    if (!strategy || !companyId) {
      toast({
        title: "Nada para salvar",
        description: "Gere uma estratégia primeiro",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Se já existe um salvamento, atualiza, senão insere
      if (savedStrategyId) {
        const { error } = await supabase
          .from('vw_mod_marketing_strategies')
          .update({
            objective: formData.objective,
            budget: parseFloat(formData.budget),
            product_info: formData.product,
            duration: parseInt(formData.duration),
            target_audience: formData.audience,
            strategy_content: strategy.strategy_content || {}
          })
          .eq('id', savedStrategyId)
          .select()
          .single();

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('vw_mod_marketing_strategies')
          .insert({
            company_id: companyId,
            user_id: user.id,
            objective: formData.objective,
            budget: parseFloat(formData.budget),
            product_info: formData.product,
            duration: parseInt(formData.duration),
            target_audience: formData.audience,
            strategy_content: strategy.strategy_content || {}
          })
          .select()
          .single();

        if (error) throw error;
        setSavedStrategyId(data.id);
      }

      toast({
        title: "Planejamento salvo!",
        description: "Sua estratégia foi salva com sucesso",
      });
    } catch (error: unknown) {
      console.error('Erro ao salvar:', error);
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  }, [strategy, formData, companyId, savedStrategyId, toast]);

  const handleContinueToMining = useCallback(() => {
    if (!strategy) {
      toast({
        title: "Gere uma estratégia primeiro",
        description: "Complete o planejamento antes de continuar",
        variant: "destructive"
      });
      return;
    }

    // Gerar termo de busca baseado no produto e objetivo
    const searchTerm = `${formData.product} ${formData.objective}`.trim();
    setMiningSearchTerm(searchTerm);
    
    // Salvar informações do produto para usar no Copy depois
    setPlannerProductInfo(formData.product);
    
    navigateToMining();
    
    toast({
      title: "Navegando para Garimpo",
      description: "Termo de busca pré-preenchido com base no seu planejamento",
    });
  }, [strategy, formData, setMiningSearchTerm, setPlannerProductInfo, navigateToMining, toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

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

          <div className="flex flex-col gap-2">
            {!ai.isLoading && !ai.isAvailable && (
              <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg flex items-center justify-center">
                A Inteligência Artificial não está configurada para esta função. Habilite-a nas Configurações.
              </div>
            )}
            <div className="flex gap-2">
              <Button 
                onClick={handleGenerate} 
                disabled={isGenerating || ai.isLoading || !ai.isAvailable}
                className="flex-1"
              >
                {isGenerating || ai.isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Gerando estratégia...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Gerar Estratégia com IA
                  </>
                )}
              </Button>
              {strategy && (
                <>
                  <Button 
                    onClick={handleSave}
                    disabled={isSaving}
                    variant="outline"
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Salvar
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleContinueToMining}
                    variant="default"
                  >
                    <ArrowRight className="h-4 w-4 mr-2" />
                    Continuar para Garimpo
                  </Button>
                </>
              )}
            </div>
          </div>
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
                      {strategy.strategy_content.kpis.map((kpi: unknown, idx: number) => (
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
