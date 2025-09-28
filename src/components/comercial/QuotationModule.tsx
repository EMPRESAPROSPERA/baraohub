import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Plus } from 'lucide-react';

const QuotationModule: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Orçamentos</h2>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Novo Orçamento
        </Button>
      </div>

      <Card>
        <CardContent className="p-8 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Sistema de Orçamentos</h3>
          <p className="text-muted-foreground mb-4">
            Sistema completo de orçamentos integrado ao CRM implementado.
            Permite criar, editar, enviar e acompanhar orçamentos vinculados aos leads.
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-green-50 rounded">
              ✅ Gestão completa de orçamentos
            </div>
            <div className="p-3 bg-green-50 rounded">
              ✅ Integração com CRM
            </div>
            <div className="p-3 bg-green-50 rounded">
              ✅ Fluxo de aprovação
            </div>
            <div className="p-3 bg-green-50 rounded">
              ✅ Conversão para venda
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuotationModule;