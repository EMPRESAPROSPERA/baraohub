import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { ArrowRight, Copy, Lightbulb, PenLine } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMarketing } from "@/modules/marketing/nicho/madereira/context/MarketingContext";
import { useAIAvailability } from "@/core/hooks/useAIAvailability";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

type RawGeneratedCopy = {
  id?: string;
  generated_text?: string;
  text?: string;
  explanation?: string;
  tags?: string[];
  triggers?: string[];
};

type GeneratedCopy = {
  id: string;
  generated_text: string;
  explanation?: string;
  tags: string[];
};

const normalizeGeneratedCopy = (copy: RawGeneratedCopy, index: number): GeneratedCopy => {
  const generatedText = copy.generated_text ?? copy.text ?? "";

  return {
    id: copy.id ?? `generated-copy-${index}-${generatedText.slice(0, 24) || "sem-texto"}`,
    generated_text: generatedText,
    explanation: copy.explanation,
    tags: Array.isArray(copy.tags) ? copy.tags : Array.isArray(copy.triggers) ? copy.triggers : [],
  };
};

const AICopywriter = () => {
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { 
    setSelectedCopy, 
    navigateToCreatives, 
    copyTitle, 
    setCopyTitle,
    plannerProductInfo,
    setPlannerProductInfo 
  } = useMarketing();
  const [isGenerating, setIsGenerating] = useState(false);
  const [copyType, setCopyType] = useState("");
  const [objective, setObjective] = useState("");
  const [productInfo, setProductInfo] = useState("");
  const [generatedCopies, setGeneratedCopies] = useState<GeneratedCopy[]>([]);

  const ai = useAIAvailability('marketing-copywriter');

  // Preencher campo combinando informações do Planejamento + Hook do Garimpo
  useEffect(() => {
    let combinedInfo = '';
    
    // Adicionar informações do produto (do Planejamento)
    if (plannerProductInfo) {
      combinedInfo += plannerProductInfo;
    }
    
    // Adicionar Hook (do Garimpo) se existir
    if (copyTitle) {
      if (combinedInfo) {
        combinedInfo += '\n\n--- Hook sugerido pelo Garimpo ---\n';
      }
      combinedInfo += copyTitle;
    }
    
    // Atualizar o campo se houver dados
    if (combinedInfo) {
      setProductInfo(combinedInfo);
      // Limpar do contexto após usar
      setCopyTitle('');
      setPlannerProductInfo('');
    }
  }, [copyTitle, plannerProductInfo, setCopyTitle, setPlannerProductInfo]);

  const handleGenerate = useCallback(async () => {
    if (!copyType || !objective || !productInfo) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos para gerar os copies",
        variant: "destructive"
      });
      return;
    }

    if (!companyId) {
      toast({
        title: "Empresa não identificada",
        description: "Selecione uma empresa antes de gerar os copies.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('copywriter-ai', {
        body: {
          copy_type: copyType,
          objective,
          product_info: productInfo,
          company_id: companyId
        }
      });

      if (error) throw error;

      const normalizedCopies = Array.isArray(data?.copies)
        ? data.copies
            .map((copy: RawGeneratedCopy, index: number) => normalizeGeneratedCopy(copy, index))
            .filter((copy) => copy.generated_text.trim().length > 0)
        : [];

      if (normalizedCopies.length === 0) {
        toast({
          title: "Nenhum copy retornado",
          description: "A IA respondeu sem texto utilizável. Tente novamente.",
          variant: "destructive"
        });
        return;
      }

      setGeneratedCopies(normalizedCopies);
      toast({
        title: "Copies gerados!",
        description: "A IA criou variações otimizadas para você.",
      });
    } catch (error) {
      console.error('Erro ao gerar copies:', error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar os copies. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }, [companyId, copyType, objective, productInfo, toast]);

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Copy copiado para a área de transferência",
    });
  }, [toast]);

  const handleUseInCreative = useCallback((text: string) => {
    setSelectedCopy(text);
    toast({
      title: "Copy selecionado!",
      description: "Abrindo o Gerador de Criativos...",
    });
    navigateToCreatives();
  }, [setSelectedCopy, navigateToCreatives, toast]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PenLine className="h-5 w-5" />
            Gerador de Copy com IA
          </CardTitle>
          <CardDescription>
            Crie textos persuasivos para anúncios, posts e WhatsApp em segundos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Copy</label>
              <Select value={copyType} onValueChange={setCopyType}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feed">Post para Feed</SelectItem>
                  <SelectItem value="stories">Stories</SelectItem>
                  <SelectItem value="ad">Anúncio Pago</SelectItem>
                  <SelectItem value="whatsapp">Mensagem WhatsApp</SelectItem>
                  <SelectItem value="email">Email Marketing</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Objetivo</label>
              <Select value={objective} onValueChange={setObjective}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Vender Agora">Vender Agora</SelectItem>
                  <SelectItem value="Capturar Lead">Capturar Lead</SelectItem>
                  <SelectItem value="Gerar Engajamento">Gerar Engajamento</SelectItem>
                  <SelectItem value="Direcionar Tráfego">Direcionar Tráfego</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Sobre seu Produto/Oferta</label>
            <Textarea 
              placeholder="Ex: Curso online de marketing digital para iniciantes, de R$ 497 por R$ 197..."
              rows={4}
              value={productInfo}
              onChange={(e) => setProductInfo(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            {!ai.isLoading && !ai.isAvailable && (
              <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg flex items-center justify-center">
                A Inteligência Artificial não está configurada para esta função. Habilite-a nas Configurações.
              </div>
            )}
            <Button 
              onClick={handleGenerate} 
              disabled={isGenerating || ai.isLoading || !ai.isAvailable}
              className="w-full"
            >
              {isGenerating || ai.isLoading ? (
                <>Gerando copies...</>
              ) : (
                <>
                  <PenLine className="h-4 w-4 mr-2" />
                  Gerar Copy com IA
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {generatedCopies.length > 0 && (
        <div className="space-y-4">
          {generatedCopies.map((copy, index) => (
            <Card key={copy.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">Variação {index + 1}</CardTitle>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleCopy(copy.generated_text)}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copiar
                    </Button>
                    <Button 
                      variant="default" 
                      size="sm"
                      onClick={() => handleUseInCreative(copy.generated_text)}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Usar no Criativo
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-muted rounded-lg whitespace-pre-line font-medium">
                  {copy.generated_text}
                </div>

                {copy.explanation && (
                  <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/20">
                    <Lightbulb className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold text-sm">Por que este copy funciona:</div>
                      <p className="text-sm text-muted-foreground">{copy.explanation}</p>
                    </div>
                  </div>
                )}

                {copy.tags && copy.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {copy.tags.map((tag: string, idx: number) => (
                      <Badge key={idx} variant="secondary">
                        Gatilho: {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AICopywriter;
