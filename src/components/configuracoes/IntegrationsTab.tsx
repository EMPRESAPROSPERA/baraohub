import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Zap } from "lucide-react";
import MetaAdsIntegration from "@/components/integrations/MetaAdsIntegration";
import GoogleAdsIntegration from "@/components/integrations/GoogleAdsIntegration";

export const IntegrationsTab = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Integrações de Marketing
          </CardTitle>
          <CardDescription>
            Configure suas integrações com plataformas de publicidade
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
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
        </CardContent>
      </Card>
    </div>
  );
};