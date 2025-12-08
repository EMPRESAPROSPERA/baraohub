import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

export const ProposalsManager = () => {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Contratos e Propostas</CardTitle>
          <CardDescription>
            Gerencie contratos e propostas comerciais
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Componente em desenvolvimento
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

