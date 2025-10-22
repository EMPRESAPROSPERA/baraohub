import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const PriceListsManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Listas de Preços</CardTitle>
        <CardDescription>
          Gerenciamento de listas de preço por canal
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
