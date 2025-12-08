import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

export const PricingProductsManager = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle>Produtos</CardTitle>
        <CardDescription>
          Gerenciamento de produtos para precificação
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
