import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const CostProfilesManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Perfis de Custo</CardTitle>
        <CardDescription>
          Gerenciamento de custos por produto
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
