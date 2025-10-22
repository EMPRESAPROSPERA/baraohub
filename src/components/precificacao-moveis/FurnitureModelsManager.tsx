import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const FurnitureModelsManager = () => {
  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle>Modelos de Móveis</CardTitle>
        <CardDescription>
          Cadastro de modelos de móveis para precificação
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
