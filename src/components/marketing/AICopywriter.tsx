import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PenLine, Copy, RefreshCw, Lightbulb } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AICopywriter = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [copyType, setCopyType] = useState("");
  const [generatedCopies, setGeneratedCopies] = useState<any[]>([]);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setGeneratedCopies([
        {
          id: 1,
          text: "🔥 Última chance! Só hoje: -50% OFF\n\nVocê pediu, a gente trouxe de volta!\nMas ATENÇÃO: apenas nas próximas 6 horas.\n\n✅ Frete GRÁTIS\n✅ Parcele em até 12x\n✅ Garantia de 30 dias\n\nClique e garanta o seu agora! 👇",
          explanation: "Este copy usa urgência ('só hoje', '6 horas') e benefícios claros. O uso de emojis aumenta a taxa de clique em até 25%.",
        },
        {
          id: 2,
          text: "Cansada de [problema]?\n\nDescubra como [produto] pode transformar sua rotina em apenas 7 dias.\n\n💜 Mais de 10.000 clientes satisfeitas\n💜 Resultado garantido ou seu dinheiro de volta\n\nTeste sem risco agora!",
          explanation: "Foca na dor do cliente e apresenta a solução. Prova social (10.000 clientes) aumenta a confiança e reduz objeções.",
        },
      ]);
      setIsGenerating(false);
      toast({
        title: "Copies gerados!",
        description: "A IA criou variações otimizadas para você.",
      });
    }, 2000);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Copy copiado para a área de transferência",
    });
  };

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
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="venda">Vender Agora</SelectItem>
                  <SelectItem value="lead">Capturar Lead</SelectItem>
                  <SelectItem value="engajamento">Gerar Engajamento</SelectItem>
                  <SelectItem value="trafego">Direcionar Tráfego</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Sobre seu Produto/Oferta</label>
            <Textarea 
              placeholder="Ex: Curso online de marketing digital para iniciantes, de R$ 497 por R$ 197..."
              rows={4}
            />
          </div>

          <Button 
            onClick={handleGenerate} 
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating ? (
              <>Gerando copies...</>
            ) : (
              <>
                <PenLine className="h-4 w-4 mr-2" />
                Gerar Copy com IA
              </>
            )}
          </Button>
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
                      onClick={() => handleCopy(copy.text)}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copiar
                    </Button>
                    <Button variant="outline" size="sm">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Regenerar
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-muted rounded-lg whitespace-pre-line font-medium">
                  {copy.text}
                </div>

                <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/20">
                  <Lightbulb className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold text-sm">Por que este copy funciona:</div>
                    <p className="text-sm text-muted-foreground">{copy.explanation}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">Gatilho: Urgência</Badge>
                  <Badge variant="secondary">Gatilho: Prova Social</Badge>
                  <Badge variant="secondary">CTA Direto</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AICopywriter;
