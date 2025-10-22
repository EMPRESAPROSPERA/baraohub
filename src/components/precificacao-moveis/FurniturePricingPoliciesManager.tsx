import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const FurniturePricingPoliciesManager = () => {
  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle>Políticas de Preço</CardTitle>
        <CardDescription>
          Margens e taxas por modelo
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
