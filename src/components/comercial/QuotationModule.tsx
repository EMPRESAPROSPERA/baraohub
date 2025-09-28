import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';

const QuotationModule: React.FC = () => {
  const navigate = useNavigate();
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Orçamentos</h2>
        <div className="flex items-center gap-2">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Novo Orçamento
          </Button>
          <Button variant="outline" onClick={() => navigate('/comercial/configuracoes')}>
            Configurações
          </Button>
        </div>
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
            <div className="p-3 bg-blue-50 rounded cursor-pointer" onClick={() => navigate('/comercial/configuracoes?tab=funis')}>
              ⚙️ Configurar Funis
            </div>
            <div className="p-3 bg-blue-50 rounded cursor-pointer" onClick={() => navigate('/comercial/configuracoes?tab=webhooks')}>
              🔗 Configurar Webhooks
            </div>
            <div className="p-3 bg-blue-50 rounded cursor-pointer" onClick={() => navigate('/comercial/configuracoes?tab=crm')}>
              📊 Configurar CRM
            </div>
            <div className="p-3 bg-blue-50 rounded cursor-pointer" onClick={() => navigate('/comercial/configuracoes?tab=integracao')}>
              🔌 Configurar Integrações
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuotationModule;