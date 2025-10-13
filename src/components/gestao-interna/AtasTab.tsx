import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

export const AtasTab = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Atas de Reunião
        </CardTitle>
        <CardDescription>
          Registre e acompanhe as atas das reuniões realizadas
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-12 text-muted-foreground">
          Funcionalidade de atas em desenvolvimento.
          <br />
          Em breve você poderá criar e gerenciar atas de reuniões.
        </div>
      </CardContent>
    </Card>
  );
};
