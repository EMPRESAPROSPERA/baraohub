/**
 * CRM Settings Page - Módulo em manutenção
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Settings } from "lucide-react";

const CRMSettings = () => {
  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configurações do CRM
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Configurações do CRM em desenvolvimento.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CRMSettings;
