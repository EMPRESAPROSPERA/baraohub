import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

export const WorkCentersManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Centros de Trabalho</CardTitle>
        <CardDescription>
          Gerenciamento de centros de custo produtivos
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
