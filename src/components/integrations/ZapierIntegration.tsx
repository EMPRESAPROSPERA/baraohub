import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { IntegrationManager } from "@/lib/integrations/integration-manager";
import { Zap, Send } from "lucide-react";

export const ZapierIntegration = () => {
  const { toast } = useToast();
  const [webhookUrl, setWebhookUrl] = useState("");
  const [testData, setTestData] = useState(JSON.stringify({
    customer: "João Silva",
    event: "order_placed",
    value: 1500.00
  }, null, 2));
  const [isLoading, setIsLoading] = useState(false);

  const handleTriggerZapier = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!webhookUrl) {
      toast({
        title: "Erro",
        description: "Por favor, insira a URL do webhook do Zapier",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const manager = IntegrationManager.getInstance();
      const data = JSON.parse(testData);
      
      await manager.triggerZapierWebhook(webhookUrl, data);

      toast({
        title: "Zapier Disparado",
        description: "O webhook foi enviado com sucesso. Verifique o histórico do seu Zap para confirmar.",
      });
    } catch (error) {
      console.error("Erro ao disparar Zapier:", error);
      toast({
        title: "Erro",
        description: "Falha ao disparar o webhook do Zapier. Verifique a URL e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Integração Zapier
        </CardTitle>
        <CardDescription>
          Configure webhooks do Zapier para automatizar seus workflows
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleTriggerZapier} className="space-y-4">
          <div>
            <Label htmlFor="webhook-url">URL do Webhook Zapier</Label>
            <Input
              id="webhook-url"
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hooks.zapier.com/hooks/catch/..."
            />
          </div>
          
          <div>
            <Label htmlFor="test-data">Dados de Teste (JSON)</Label>
            <Textarea
              id="test-data"
              value={testData}
              onChange={(e) => setTestData(e.target.value)}
              rows={6}
              className="font-mono text-sm"
            />
          </div>

          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full"
          >
            <Send className="h-4 w-4 mr-2" />
            {isLoading ? "Enviando..." : "Disparar Zapier"}
          </Button>
        </form>

        <div className="p-4 bg-muted rounded-lg">
          <h4 className="font-semibold mb-2">Como configurar:</h4>
          <ol className="text-sm space-y-1">
            <li>1. Crie um novo Zap no Zapier</li>
            <li>2. Use "Webhooks by Zapier" como trigger</li>
            <li>3. Escolha "Catch Hook" como evento</li>
            <li>4. Copie a URL do webhook gerada</li>
            <li>5. Cole a URL acima e teste</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
};