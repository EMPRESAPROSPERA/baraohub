// @ts-nocheck
/**
 * ExampleComponent - Componente de Exemplo do Template
 * 
 * Demonstra uso do Page System e boas práticas
 */

import React from 'react';
import { StandardPage } from '@/core/modules/page-system';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Info, Package } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";

export interface ExampleComponentProps {
  title?: string;
  description?: string;
}

/**
 * Componente exemplo usando StandardPage do core
 * 
 * @example
 * ```tsx
 * <ExampleComponent 
 *   title="Meu Dashboard"
 *   description="Dashboard customizado"
 * />
 * ```
 */
export function ExampleComponent({ 
  title = 'Componente Exemplo',
  description = 'Este é um componente de exemplo usando o Page System'
}: ExampleComponentProps) {
  
  return (
    <StandardPage
      variant="default"
      header={{
        title,
        description,
        icon: Package
      }}
    >
      <div className="space-y-6">
        {/* Alert informativo */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Este componente demonstra o uso do <code>StandardPage</code> do core/page-system.
          </AlertDescription>
        </Alert>

        {/* Cards de exemplo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Page System</CardTitle>
              <CardDescription>
                Sistema de páginas padronizado
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                O StandardPage fornece layout consistente com header, loading states e error handling.
              </p>
              <Button variant="outline" size="sm">
                Ver Documentação
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Debug Control</CardTitle>
              <CardDescription>
                Sistema de controle de logs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Use useLogControl para logs condicionais e debug inteligente.
              </p>
              <Button variant="outline" size="sm">
                Ver Documentação
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Exemplo de uso do Kanban (comentado) */}
        {/*
        <Card>
          <CardHeader>
            <CardTitle>Kanban Board</CardTitle>
          </CardHeader>
          <CardContent>
            <KanbanBoard
              columns={columns}
              items={items}
              onItemMove={handleMove}
            />
          </CardContent>
        </Card>
        */}
      </div>
    </StandardPage>
  );
}



