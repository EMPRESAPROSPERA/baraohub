/**
 * Disparo em Massa Page - Módulo em manutenção
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Construction, Send } from "lucide-react";

const DisparoPage = () => {
  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            <Construction className="h-5 w-5 text-yellow-500" />
            Disparo em Massa - Em Manutenção
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            O módulo de Disparo em Massa está temporariamente em manutenção. 
            Por favor, aguarde enquanto implementamos melhorias.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default DisparoPage;
