import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const OperationsManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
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
