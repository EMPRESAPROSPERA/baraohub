import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { SearchCheck, TrendingUp, Copy, ExternalLink, Loader2, Link, Wrench } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback, useMemo } from "react";

const ContentMiningAI = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [referenceLinks, setReferenceLinks] = useState("");
  const [tools, setTools] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [trendingContent, setTrendingContent] = useState<any[]>([]);
  
  const handleSearch = useCallback(async () => {
    if (!searchTerm.trim()) {
      toast({
        title: "Campo vazio",
        description: "Digite um termo para buscar",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('content-mining-ai', {
        body: { search_term: searchTerm }
      });

      if (error) throw error;

      setTrendingContent(data.results || []);
      
      toast({
        title: "Sucesso!",
        description: `${data.results?.length || 0} tendências encontradas`,
      });
    } catch (error: any) {
      console.error('Erro ao garimpar conteúdo:', error);
      toast({
        title: "Erro ao buscar",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  }, [searchTerm, toast]);

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Texto copiado para a área de transferência",
    });
  }, [toast]);

  const hasResults = useMemo(() => trendingContent.length > 0, [trendingContent]);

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
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input 
                placeholder="Ex: fitness, moda feminina, alimentação saudável..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} disabled={isSearching}>
                {isSearching ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <SearchCheck className="h-4 w-4 mr-2" />
                )}
                Buscar
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Link className="h-4 w-4" />
                  Links de Referência (opcional)
                </label>
                <Textarea 
                  placeholder="Cole links de referência, um por linha..."
                  value={referenceLinks}
                  onChange={(e) => setReferenceLinks(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Wrench className="h-4 w-4" />
                  Ferramentas (opcional)
                </label>
                <Textarea 
                  placeholder="Liste ferramentas que deseja usar, uma por linha..."
                  value={tools}
                  onChange={(e) => setTools(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              A IA irá buscar criativos virais, copies de alta conversão e campanhas de sucesso no seu mercado.
            </div>
          </div>
        </CardContent>
      </Card>

      {!hasResults && !isSearching && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Digite um termo e clique em Buscar para descobrir tendências do seu nicho
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {trendingContent.map((content, index) => (
          <Card key={index}>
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

              {content.why_works && (
                <div className="text-xs text-muted-foreground border-l-2 border-primary pl-3">
                  <strong>Por que funciona:</strong> {content.why_works}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ContentMiningAI;
