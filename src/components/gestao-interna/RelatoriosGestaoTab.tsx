import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

export const RelatoriosGestaoTab = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Relatórios com IA
        </CardTitle>
        <CardDescription>
          Insights inteligentes sobre reuniões e ações
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-12 text-muted-foreground">
          Funcionalidade de relatórios em desenvolvimento.
          <br />
          Em breve você terá insights inteligentes sobre sua gestão interna.
        </div>
      </CardContent>
    </Card>
  );
};
