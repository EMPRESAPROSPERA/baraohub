import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

export const ServiceCatalogManager = () => {
  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle>Catálogo de Serviços</CardTitle>
        <CardDescription>
          Serviços de manutenção e pós-venda
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
