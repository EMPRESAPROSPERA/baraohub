import { Separator } from "@/core/ui/library/separator";
import { Bot, MessageCircle, Share2, Zap } from "lucide-react";
import MetaAdsIntegration from "./integrations/MetaAdsIntegration";
import GoogleAdsIntegration from "./integrations/GoogleAdsIntegration";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";

export const IntegrationsTab = () => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Loja de Integrações</h3>
        <p className="text-sm text-muted-foreground">
          Conecte sua plataforma a ferramentas externas para potencializar seus resultados.
        </p>
      </div>
      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Ad Platforms Category */}
        <div className="col-span-full">
           <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Tráfego Pago</h4>
        </div>
        
        <MetaAdsIntegration 
          isConnected={false}
          onConnect={() => {}}
          onDisconnect={() => {}}
        />
        <GoogleAdsIntegration 
          isConnected={false}
          onConnect={() => {}}
          onDisconnect={() => {}}
        />

        {/* Messaging & Automation Category */}
        <div className="col-span-full mt-4">
           <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Automação & Mensagens</h4>
        </div>

        {/* Evolution API Placeholder */}
        <Card className="flex flex-col opacity-60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-green-500" />
              Evolution API
            </CardTitle>
            <CardDescription>Gateway de WhatsApp Oficial.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
             <p className="text-sm text-muted-foreground">
               Automatize o envio e recebimento de mensagens no WhatsApp através da Evolution API v2.
             </p>
          </CardContent>
          <CardFooter>
             <Button variant="outline" className="w-full" disabled>
               <span className="mr-2">●</span> Em Breve
             </Button>
          </CardFooter>
        </Card>

        {/* N8N Placeholder */}
        <Card className="flex flex-col opacity-60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="h-5 w-5 text-pink-500" />
              N8N Workflow
            </CardTitle>
            <CardDescription>Automação de fluxos complexos.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
             <p className="text-sm text-muted-foreground">
               Integre seus processos de negócio com workflows visuais poderosos via N8N.
             </p>
          </CardContent>
          <CardFooter>
             <Button variant="outline" className="w-full" disabled>
               <span className="mr-2">●</span> Em Breve
             </Button>
          </CardFooter>
        </Card>

        {/* Chatbot Placeholder */}
         <Card className="flex flex-col opacity-60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-blue-500" />
              Assistente IA
            </CardTitle>
            <CardDescription>Atendimento automático com LLMs.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
             <p className="text-sm text-muted-foreground">
               Configure assistentes virtuais inteligentes para pré-atendimento e qualificação.
             </p>
          </CardContent>
          <CardFooter>
             <Button variant="outline" className="w-full" disabled>
               <span className="mr-2">●</span> Em Breve
             </Button>
          </CardFooter>
        </Card>

      </div>
    </div>
  );
};