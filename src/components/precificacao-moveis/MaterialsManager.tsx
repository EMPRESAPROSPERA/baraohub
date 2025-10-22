import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const MaterialsManager = () => {
  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle>Materiais</CardTitle>
        <CardDescription>
          Cadastro de materiais (madeira, ferragens, acabamento, embalagem)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Em desenvolvimento...</p>
      </CardContent>
    </Card>
  );
};
