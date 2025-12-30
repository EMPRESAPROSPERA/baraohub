import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Wrench } from "lucide-react";

export const MaintenanceCalculator = () => {
  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-blue-600" />
          Simulador de Manutenção
        </CardTitle>
        <CardDescription>
          Precifique serviços de manutenção e pós-venda
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
