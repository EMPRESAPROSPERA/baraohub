
import { CategoryManager } from "../components/CategoryManager";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Card } from "@/core/ui/library/card";

export default function CategoriesPage() {
  const { data: companyData } = useCompanyScope();

  if (!companyData.companyId) {
    return (
      <div className="container mx-auto p-6">
        <Card className="p-6">
          <p className="text-muted-foreground">Selecione uma empresa para gerenciar categorias.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Categorias</h1>
          <p className="text-muted-foreground">Gerencie a hierarquia de categorias de produtos</p>
        </div>
      </div>
      
      {/* Reusing the CategoryManager component */}
      <CategoryManager 
        companyId={companyData.companyId} 
        asTab={true} 
      />
    </div>
  );
}
