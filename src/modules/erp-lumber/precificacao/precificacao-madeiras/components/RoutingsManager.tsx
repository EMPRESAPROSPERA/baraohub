import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

export const RoutingsManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Roteiros de Produção</CardTitle>
        <CardDescription>
          Sequência de operações por produto
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
