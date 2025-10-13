import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckSquare } from "lucide-react";

export const PlanoAcaoTab = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckSquare className="h-5 w-5" />
          Plano de Ação 5W2H
        </CardTitle>
        <CardDescription>
          Crie e acompanhe planos de ação estruturados
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-12 text-muted-foreground">
          Funcionalidade de plano de ação em desenvolvimento.
          <br />
          Em breve você poderá criar planos com metodologia 5W2H.
        </div>
      </CardContent>
    </Card>
  );
};
