import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const FurnitureOperationsManager = () => {
  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle>Operações</CardTitle>
        <CardDescription>
          Cadastro de operações produtivas
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
