
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Tag } from "lucide-react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export default function TagsPage() {
  const { data: companyData } = useCompanyScope();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Tags</h1>
          <p className="text-muted-foreground">Gerencie as etiquetas utilizadas nos produtos</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Gerenciamento de Tags
          </CardTitle>
          <CardDescription>
            As tags são criadas dinamicamente ao cadastrar produtos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            <Tag className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">Visualização de Tags</p>
            <p className="max-w-md mx-auto mt-2 text-sm">
              Esta funcionalidade permitirá visualizar todas as tags utilizadas, 
              renomeá-las em massa ou excluir tags não utilizadas.
            </p>
            <p className="mt-4 text-xs bg-muted inline-block px-3 py-1 rounded-full">
              Em Desenvolvimento
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
