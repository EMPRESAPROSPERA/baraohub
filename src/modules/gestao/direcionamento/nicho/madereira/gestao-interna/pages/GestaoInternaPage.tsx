/**
 * Página Placeholder - Gestão Interna
 * 
 * ⚠️ PLACEHOLDER: Esta página será substituída quando você mover
 * a página real de src/pages/GestaoInterna.tsx para src/modules/gestao-interna/pages/GestaoInternaPage.tsx
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { AlertCircle } from "lucide-react";

export default function GestaoInternaPage() {
  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            Página Placeholder - Gestão Interna
          </CardTitle>
          <CardDescription>
            Esta é uma página placeholder. Mova a página real de src/pages/GestaoInterna.tsx para aqui.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Para ativar este módulo:
          </p>
          <ol className="list-decimal list-inside mt-2 space-y-1 text-sm text-muted-foreground">
            <li>Copie o conteúdo de <code className="bg-muted px-1 rounded">src/pages/GestaoInterna.tsx</code></li>
            <li>Cole neste arquivo: <code className="bg-muted px-1 rounded">src/modules/gestao-interna/pages/GestaoInternaPage.tsx</code></li>
            <li>Atualize os imports relativos</li>
            <li>Mova os componentes de <code className="bg-muted px-1 rounded">src/components/gestao-interna/*</code> para <code className="bg-muted px-1 rounded">src/modules/gestao-interna/components/*</code></li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

