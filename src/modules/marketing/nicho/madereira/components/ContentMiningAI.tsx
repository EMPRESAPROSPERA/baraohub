import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { ArrowRight, Bookmark, Copy, ExternalLink, Link, Loader2, Plus, Save, SearchCheck, TrendingUp, Wrench, X } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useMarketing } from "../context/MarketingContext";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { useAIAvailability } from "@/core/hooks/useAIAvailability";
import { FunctionsHttpError } from "@supabase/supabase-js";

interface ReferenceItem {
  id: string;
  name: string;
  url: string;
  type: 'link' | 'tool';
  description?: string;
}

const getReadableErrorMessage = async (error: unknown, fallback: string) => {
  if (error instanceof FunctionsHttpError) {
    try {
      const errorPayload = await error.context.json();
      if (
        errorPayload &&
        typeof errorPayload === 'object' &&
        'error' in errorPayload &&
        typeof errorPayload.error === 'string'
      ) {
        return errorPayload.error;
      }
    } catch {
      // mantém fallback padrão quando o corpo não puder ser lido
    }
  }

  return error instanceof Error ? error.message : fallback;
};

const ContentMiningAI = () => {
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const { miningSearchTerm, setMiningSearchTerm, setCopyTitle, navigateToCopy } = useMarketing();
  const companyId = companyData?.companyId;
  const [searchTerm, setSearchTerm] = useState("");

  // Preencher campo de busca quando vindo do Planejar
  useEffect(() => {
    if (miningSearchTerm) {
      setSearchTerm(miningSearchTerm);
      // Limpar o termo do contexto após usar
      setMiningSearchTerm('');
    }
  }, [miningSearchTerm, setMiningSearchTerm]);
  const [referenceLinks, setReferenceLinks] = useState<ReferenceItem[]>([]);
  const [tools, setTools] = useState<ReferenceItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [trendingContent, setTrendingContent] = useState<unknown[]>([]);
  const [savedReferences, setSavedReferences] = useState<ReferenceItem[]>([]);
  const [newRefName, setNewRefName] = useState("");
  const [newRefUrl, setNewRefUrl] = useState("");
  const [newRefDesc, setNewRefDesc] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState<'link' | 'tool' | null>(null);
  const [adaptedHooks, setAdaptedHooks] = useState<Map<number, string>>(new Map());
  const [adaptingIndex, setAdaptingIndex] = useState<number | null>(null);
  
  const ai = useAIAvailability('marketing-mining');
  // Carregar referências salvas
  useEffect(() => {
    const loadSavedReferences = async () => {
      if (!companyId) return;
      
      const { data, error } = await supabase
        .from('vw_core_reference_library')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setSavedReferences(data as ReferenceItem[]);
      }
    };
    
    loadSavedReferences();
  }, [companyId]);

  const handleSearch = useCallback(async () => {
    if (!searchTerm.trim()) {
      toast({
        title: "Campo vazio",
        description: "Digite um termo para buscar",
        variant: "destructive"
      });
      return;
    }

    if (!companyId) {
      toast({
        title: "Empresa não identificada",
        description: "Aguarde o contexto da empresa carregar e tente novamente.",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('content-mining-ai', {
        body: { 
          search_term: searchTerm,
          company_id: companyId,
          reference_links: referenceLinks.map(r => r.url),
          tools: tools.map(t => t.name)
        }
      });

      if (error) throw error;

      setTrendingContent(data.results || []);
      
      toast({
        title: "Sucesso!",
        description: `${data.results?.length || 0} tendências encontradas`,
      });
    } catch (error: unknown) {
      console.error('Erro ao garimpar conteúdo:', error);

      const errorMessage = await getReadableErrorMessage(error, 'Não foi possível concluir o garimpo agora.');

      toast({
        title: "Erro ao buscar",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  }, [searchTerm, companyId, referenceLinks, tools, toast]);

  const handleSaveReference = async () => {
    if (!newRefName.trim() || !newRefUrl.trim() || !companyId || !showAddDialog) return;
    
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('vw_core_reference_library')
        .insert({
          hub_company_id: companyId,
          user_id: user.id,
          type: showAddDialog,
          name: newRefName,
          url: newRefUrl,
          description: newRefDesc || null
        })
        .select()
        .single();

      if (error) throw error;

      setSavedReferences([data as ReferenceItem, ...savedReferences]);
      
      if (showAddDialog === 'link') {
        setReferenceLinks([...referenceLinks, data as ReferenceItem]);
      } else {
        setTools([...tools, data as ReferenceItem]);
      }

      toast({
        title: "Salvo!",
        description: `${showAddDialog === 'link' ? 'Link' : 'Ferramenta'} salvo na biblioteca`,
      });

      setNewRefName("");
      setNewRefUrl("");
      setNewRefDesc("");
      setShowAddDialog(null);
    } catch (error: unknown) {
      const errorMessage = await getReadableErrorMessage(error, 'Não foi possível salvar a referência.');

      toast({
        title: "Erro ao salvar",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const addFromLibrary = (item: ReferenceItem) => {
    if (item.type === 'link') {
      if (!referenceLinks.find(r => r.id === item.id)) {
        setReferenceLinks([...referenceLinks, item]);
      }
    } else {
      if (!tools.find(t => t.id === item.id)) {
        setTools([...tools, item]);
      }
    }
  };

  const removeItem = (id: string, type: 'link' | 'tool') => {
    if (type === 'link') {
      setReferenceLinks(referenceLinks.filter(r => r.id !== id));
    } else {
      setTools(tools.filter(t => t.id !== id));
    }
  };

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Texto copiado para a área de transferência",
    });
  }, [toast]);

  const handleUseTitleInCopy = useCallback((title: string) => {
    setCopyTitle(title);
    toast({
      title: "Hook enviado para Copy!",
      description: "Abrindo o Gerador de Copy...",
    });
    navigateToCopy();
  }, [setCopyTitle, navigateToCopy, toast]);

  const handleAdaptHook = useCallback(async (hook: string, index: number) => {
    setAdaptingIndex(index);
    try {
      const { data, error } = await supabase.functions.invoke('adapt-hook', {
        body: { hook }
      });

      if (error) {
        // Extrair mensagem de erro amigável do backend se disponível
        const errorMessage = data?.error || error.message || "Não foi possível adaptar o hook neste momento";
        throw new Error(errorMessage);
      }

      if (data?.adapted_hook) {
        setAdaptedHooks(prev => new Map(prev).set(index, data.adapted_hook));
        toast({
          title: "Hook adaptado!",
          description: "O hook foi personalizado para o seu negócio",
        });
      } else {
        throw new Error("Resposta inválida do servidor. Tente novamente.");
      }
    } catch (error: unknown) {
      console.error('Erro ao adaptar hook:', error);
      
      const errorMessage = await getReadableErrorMessage(
        error,
        'Não foi possível adaptar o hook agora. Tente novamente em alguns minutos.'
      );

      // Mensagem amigável para o usuário
      const userMessage = errorMessage.includes('Failed to send')
        ? 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
        : errorMessage;
      
      toast({
        title: "Erro ao adaptar",
        description: userMessage,
        variant: "destructive"
      });
    } finally {
      setAdaptingIndex(null);
    }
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
              <Button onClick={handleSearch} disabled={isSearching || ai.isLoading || !ai.isAvailable}>
                {isSearching || ai.isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <SearchCheck className="h-4 w-4 mr-2" />
                )}
                Buscar
              </Button>
            </div>
            
            {!ai.isLoading && !ai.isAvailable && (
              <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg flex items-center justify-center">
                A Inteligência Artificial não está configurada para esta função. Habilite-a nas Configurações.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Link className="h-4 w-4" />
                    Links de Referência
                  </label>
                  <Dialog open={showAddDialog === 'link'} onOpenChange={(open) => setShowAddDialog(open ? 'link' : null)}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-1" />
                        Adicionar
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Adicionar Link à Biblioteca</DialogTitle>
                        <DialogDescription>
                          Salve links para reutilizar em futuras buscas
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Nome</label>
                          <Input 
                            placeholder="Ex: Competitors Analysis"
                            value={newRefName}
                            onChange={(e) => setNewRefName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">URL</label>
                          <Input 
                            placeholder="https://..."
                            value={newRefUrl}
                            onChange={(e) => setNewRefUrl(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Descrição (opcional)</label>
                          <Textarea 
                            placeholder="Para que serve este link..."
                            value={newRefDesc}
                            onChange={(e) => setNewRefDesc(e.target.value)}
                          />
                        </div>
                        <Button onClick={handleSaveReference} disabled={isSaving} className="w-full">
                          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                          Salvar
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                
                <div className="space-y-2 p-3 border rounded-lg max-h-[200px] overflow-y-auto">
                  {referenceLinks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhum link selecionado
                    </p>
                  ) : (
                    referenceLinks.map((link) => (
                      <div key={link.id} className="flex items-center gap-2 p-2 bg-muted rounded">
                        <a 
                          href={link.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex-1 text-sm hover:underline flex items-center gap-2"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {link.name}
                        </a>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => removeItem(link.id, 'link')}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>

                {savedReferences.filter(r => r.type === 'link').length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Bookmark className="h-3 w-3" />
                      Da biblioteca:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {savedReferences
                        .filter(r => r.type === 'link' && !referenceLinks.find(rl => rl.id === r.id))
                        .map((ref) => (
                          <Button
                            key={ref.id}
                            variant="outline"
                            size="sm"
                            onClick={() => addFromLibrary(ref)}
                            className="text-xs"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            {ref.name}
                          </Button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Wrench className="h-4 w-4" />
                    Ferramentas
                  </label>
                  <Dialog open={showAddDialog === 'tool'} onOpenChange={(open) => setShowAddDialog(open ? 'tool' : null)}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-1" />
                        Adicionar
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Adicionar Ferramenta à Biblioteca</DialogTitle>
                        <DialogDescription>
                          Salve ferramentas para reutilizar em futuras buscas
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Nome</label>
                          <Input 
                            placeholder="Ex: Canva, Capcut, etc"
                            value={newRefName}
                            onChange={(e) => setNewRefName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">URL</label>
                          <Input 
                            placeholder="https://..."
                            value={newRefUrl}
                            onChange={(e) => setNewRefUrl(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Descrição (opcional)</label>
                          <Textarea 
                            placeholder="Para que serve esta ferramenta..."
                            value={newRefDesc}
                            onChange={(e) => setNewRefDesc(e.target.value)}
                          />
                        </div>
                        <Button onClick={handleSaveReference} disabled={isSaving} className="w-full">
                          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                          Salvar
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                
                <div className="space-y-2 p-3 border rounded-lg max-h-[200px] overflow-y-auto">
                  {tools.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhuma ferramenta selecionada
                    </p>
                  ) : (
                    tools.map((tool) => (
                      <div key={tool.id} className="flex items-center gap-2 p-2 bg-muted rounded">
                        <a 
                          href={tool.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex-1 text-sm hover:underline flex items-center gap-2"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {tool.name}
                        </a>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => removeItem(tool.id, 'tool')}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>

                {savedReferences.filter(r => r.type === 'tool').length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Bookmark className="h-3 w-3" />
                      Da biblioteca:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {savedReferences
                        .filter(r => r.type === 'tool' && !tools.find(t => t.id === r.id))
                        .map((ref) => (
                          <Button
                            key={ref.id}
                            variant="outline"
                            size="sm"
                            onClick={() => addFromLibrary(ref)}
                            className="text-xs"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            {ref.name}
                          </Button>
                        ))}
                    </div>
                  </div>
                )}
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
                {content.reference_url && (
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => window.open(content.reference_url, '_blank', 'noopener,noreferrer')}
                    title="Abrir referência em nova aba"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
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
                <p className="text-sm italic">
                  "{adaptedHooks.get(index) || content.hook}"
                </p>
                {adaptedHooks.has(index) && (
                  <Badge variant="secondary" className="mt-2">
                    Adaptado para você
                  </Badge>
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleCopy(adaptedHooks.get(index) || content.hook)}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Hook
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleAdaptHook(content.hook, index)}
                  disabled={adaptingIndex === index}
                >
                  {adaptingIndex === index ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adaptando...
                    </>
                  ) : (
                    'Adaptar para Mim'
                  )}
                </Button>
                <Button 
                  variant="default" 
                  size="sm"
                  onClick={() => handleUseTitleInCopy(adaptedHooks.get(index) || content.hook)}
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Usar na Copy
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
