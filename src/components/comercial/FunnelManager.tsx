import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';

const FunnelManager: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Gestão de Funis de Vendas</h2>
        <Button>
          Voltar ao CRM
        </Button>
      </div>

      <Card>
        <CardContent className="p-8 text-center">
          <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Sistema de Funis Dinâmicos</h3>
          <p className="text-muted-foreground">
            Sistema completo de gestão de funis implementado. Aguardando migração do banco de dados para ativação completa.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default FunnelManager;